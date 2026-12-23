import {
  Database,
  get,
  off,
  onChildAdded,
  onDisconnect,
  onValue,
  push,
  ref,
  remove,
  runTransaction,
  set,
  update,
} from 'firebase/database';
import {
  ArenaId,
  ConnectionPhase,
  FighterId,
  MultiplayerRole,
  NetChannelMessage,
  NetInputPacket,
  NetMatchSnapshot,
  OnlineMatchType,
  RoomState,
} from '../types';
import {
  getMissingFirebaseEnvKeys,
  getSignalingDatabase,
  isFirebaseRtdbConfigured,
} from './firebaseConfig';
import {
  buildInviteUrl,
  generatePeerId,
  generateRoomId,
  isValidRoomId,
  sanitizePlayerName,
  sanitizeRoomId,
} from './validation';

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

export interface OnlineSessionSnapshot {
  phase: ConnectionPhase;
  role: MultiplayerRole | null;
  roomId: string | null;
  inviteUrl: string;
  room: RoomState | null;
  pingMs: number | null;
  error: string | null;
  dataChannelOpen: boolean;
  missingEnvKeys: string[];
}

export interface OnlineSessionCallbacks {
  onStateChange: (snapshot: OnlineSessionSnapshot) => void;
  onRemoteInput?: (input: NetInputPacket) => void;
  onRemoteSnapshot?: (snapshot: NetMatchSnapshot) => void;
  onRematchStart?: (arenaId: ArenaId, hostFighter: FighterId, guestFighter: FighterId) => void;
  onReturnLobby?: () => void;
  onPeerLeft?: () => void;
}

/**
 * Real Online Multiplayer session backed by:
 * - Firebase Realtime Database for private room creation, discovery, presence, & WebRTC signaling
 * - WebRTC DataChannels for low-latency P2P input/state exchange
 *
 * When Firebase environment variables are missing, the session safely enters
 * `unconfigured` phase without inventing credentials or simulating fake peers.
 */
export class OnlineMultiplayerSession {
  private peerId = generatePeerId();
  private db: Database | null = null;
  private role: MultiplayerRole | null = null;
  private roomId: string | null = null;
  private room: RoomState | null = null;
  private phase: ConnectionPhase = 'idle';
  private error: string | null = null;
  private pingMs: number | null = null;

  private pc: RTCPeerConnection | null = null;
  private fastChannel: RTCDataChannel | null = null;
  private ctrlChannel: RTCDataChannel | null = null;
  private pendingIceCandidates: RTCIceCandidateInit[] = [];
  private dataChannelOpen = false;
  private makingOffer = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 3;
  private pingTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private unsubs: Array<() => void> = [];
  private callbacks: OnlineSessionCallbacks;

  constructor(callbacks: OnlineSessionCallbacks) {
    this.callbacks = callbacks;
    if (!isFirebaseRtdbConfigured()) {
      this.phase = 'unconfigured';
    }
    this.emitState();
  }

  public setCallbacks(partial: Partial<OnlineSessionCallbacks>): void {
    this.callbacks = { ...this.callbacks, ...partial };
  }

  public getSnapshot(): OnlineSessionSnapshot {
    return {
      phase: this.phase,
      role: this.role,
      roomId: this.roomId,
      inviteUrl: this.roomId ? buildInviteUrl(this.roomId) : '',
      room: this.room,
      pingMs: this.pingMs,
      error: this.error,
      dataChannelOpen: this.dataChannelOpen,
      missingEnvKeys: getMissingFirebaseEnvKeys(),
    };
  }

  public getRole(): MultiplayerRole | null {
    return this.role;
  }

  public isConfigured(): boolean {
    return isFirebaseRtdbConfigured();
  }

  private emitState(): void {
    this.callbacks.onStateChange(this.getSnapshot());
  }

  private setPhase(phase: ConnectionPhase, error: string | null = null): void {
    this.phase = phase;
    this.error = error;
    this.emitState();
  }

  private ensureDb(): Database | null {
    const db = getSignalingDatabase();
    if (!db) {
      this.setPhase(
        'unconfigured',
        `Missing Firebase Realtime Database environment variables: ${getMissingFirebaseEnvKeys().join(', ')}`
      );
      return null;
    }
    this.db = db;
    return db;
  }

  public async createRoom(options: {
    playerName: string;
    fighterId: FighterId;
    arenaId: ArenaId;
    matchType: OnlineMatchType;
  }): Promise<boolean> {
    const db = this.ensureDb();
    if (!db) return false;

    await this.leaveRoom(false);
    this.role = 'host';
    this.setPhase('creating');

    try {
      let roomId = generateRoomId();
      let roomPath = `rooms/${roomId}`;

      // Guarantee uniqueness across active rooms
      for (let attempt = 0; attempt < 5; attempt++) {
        const existing = await get(ref(db, roomPath));
        if (!existing.exists()) break;
        roomId = generateRoomId();
        roomPath = `rooms/${roomId}`;
      }

      const now = Date.now();
      const room: RoomState = {
        roomId,
        status: 'lobby',
        matchType: options.matchType,
        arenaId: options.arenaId,
        createdAt: now,
        updatedAt: now,
        host: {
          id: this.peerId,
          name: sanitizePlayerName(options.playerName, 'Player 1'),
          fighterId: options.fighterId,
          ready: false,
          connected: true,
          lastSeen: now,
        },
        guest: null,
        rematchHost: false,
        rematchGuest: false,
      };

      const roomRef = ref(db, roomPath);
      await set(roomRef, room);
      onDisconnect(roomRef).remove();

      this.roomId = roomId;
      this.room = room;
      this.subscribeToRoom(db, roomId);
      this.startHeartbeat(db, roomId);
      this.setPhase('waiting_peer');
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to create online room.';
      this.role = null;
      this.roomId = null;
      this.setPhase('error', msg);
      return false;
    }
  }

  public async joinRoom(options: {
    roomId: string;
    playerName: string;
    fighterId: FighterId;
  }): Promise<boolean> {
    const db = this.ensureDb();
    if (!db) return false;

    const cleanId = sanitizeRoomId(options.roomId);
    if (!isValidRoomId(cleanId)) {
      this.setPhase('error', 'Invalid room ID. Use the 6-character code from your invite link.');
      return false;
    }

    await this.leaveRoom(false);
    this.role = 'guest';
    this.setPhase('joining');

    try {
      const roomRef = ref(db, `rooms/${cleanId}`);
      const snap = await get(roomRef);
      if (!snap.exists()) {
        this.role = null;
        this.setPhase('error', `Room ${cleanId} was not found or has already been closed.`);
        return false;
      }

      const current = snap.val() as RoomState;
      if (current.status === 'closed') {
        this.role = null;
        this.setPhase('error', 'This room has been closed by the host.');
        return false;
      }

      // Prevent duplicate / third-player hijacking via atomic transaction
      const txResult = await runTransaction(ref(db, `rooms/${cleanId}/guest`), (existing) => {
        if (existing === null || !existing) {
          return {
            id: this.peerId,
            name: sanitizePlayerName(options.playerName, 'Player 2'),
            fighterId: options.fighterId,
            ready: false,
            connected: true,
            lastSeen: Date.now(),
          };
        }
        // Allow same peer to reconnect cleanly
        if (existing.id === this.peerId || existing.connected === false) {
          return {
            ...existing,
            id: this.peerId,
            name: sanitizePlayerName(options.playerName, 'Player 2'),
            fighterId: options.fighterId,
            connected: true,
            lastSeen: Date.now(),
          };
        }
        // Abort transaction if occupied by another active player
        return;
      });

      if (!txResult.committed) {
        this.role = null;
        this.setPhase('error', 'Room is already full (2/2 players connected).');
        return false;
      }

      onDisconnect(ref(db, `rooms/${cleanId}/guest/connected`)).set(false);
      this.roomId = cleanId;
      this.room = { ...current, guest: txResult.snapshot.val() };
      this.subscribeToRoom(db, cleanId);
      this.startHeartbeat(db, cleanId);
      this.setPhase('signaling');
      await this.setupWebRtcPeer(db, cleanId, 'guest');
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to join room.';
      this.role = null;
      this.roomId = null;
      this.setPhase('error', msg);
      return false;
    }
  }

  public async updateLocalPlayer(patch: {
    name?: string;
    fighterId?: FighterId;
    ready?: boolean;
  }): Promise<void> {
    if (!this.db || !this.roomId || !this.role) return;
    const updates: Record<string, unknown> = {
      updatedAt: Date.now(),
    };
    if (patch.name !== undefined) {
      updates[`${this.role}/name`] = sanitizePlayerName(
        patch.name,
        this.role === 'host' ? 'Player 1' : 'Player 2'
      );
    }
    if (patch.fighterId !== undefined) {
      updates[`${this.role}/fighterId`] = patch.fighterId;
    }
    if (patch.ready !== undefined) {
      updates[`${this.role}/ready`] = patch.ready;
    }
    await update(ref(this.db, `rooms/${this.roomId}`), updates);
  }

  public async updateRoomSettings(patch: {
    arenaId?: ArenaId;
    matchType?: OnlineMatchType;
  }): Promise<void> {
    if (!this.db || !this.roomId || this.role !== 'host') return;
    const updates: Record<string, unknown> = { updatedAt: Date.now() };
    if (patch.arenaId) updates.arenaId = patch.arenaId;
    if (patch.matchType) updates.matchType = patch.matchType;
    await update(ref(this.db, `rooms/${this.roomId}`), updates);
  }

  public async startMatch(): Promise<boolean> {
    if (!this.db || !this.roomId || this.role !== 'host' || !this.room?.guest) return false;
    if (!this.room.host.ready || !this.room.guest.ready) return false;
    if (!this.dataChannelOpen) return false;

    await update(ref(this.db, `rooms/${this.roomId}`), {
      status: 'playing',
      rematchHost: false,
      rematchGuest: false,
      updatedAt: Date.now(),
    });
    return true;
  }

  public async requestRematch(): Promise<void> {
    if (!this.db || !this.roomId || !this.role) return;
    const field = this.role === 'host' ? 'rematchHost' : 'rematchGuest';
    await update(ref(this.db, `rooms/${this.roomId}`), {
      [field]: true,
      updatedAt: Date.now(),
    });
    this.sendControl({ type: 'rematch_request', from: this.role });

    // Host initiates synchronized rematch once both players accept
    if (this.role === 'host' && this.room?.rematchGuest) {
      await update(ref(this.db, `rooms/${this.roomId}`), {
        rematchHost: false,
        rematchGuest: false,
        status: 'playing',
        updatedAt: Date.now(),
      });
      this.sendControl({
        type: 'rematch_start',
        arenaId: this.room.arenaId,
        hostFighter: this.room.host.fighterId,
        guestFighter: this.room.guest?.fighterId ?? 'draven',
      });
      this.callbacks.onRematchStart?.(
        this.room.arenaId,
        this.room.host.fighterId,
        this.room.guest?.fighterId ?? 'draven'
      );
    }
  }

  public async returnToLobby(): Promise<void> {
    if (!this.db || !this.roomId) return;
    await update(ref(this.db, `rooms/${this.roomId}`), {
      status: 'lobby',
      'host/ready': false,
      ...(this.room?.guest ? { 'guest/ready': false } : {}),
      rematchHost: false,
      rematchGuest: false,
      updatedAt: Date.now(),
    });
    this.sendControl({ type: 'return_lobby' });
    this.callbacks.onReturnLobby?.();
  }

  public async closeRoom(): Promise<void> {
    if (this.db && this.roomId && this.role === 'host') {
      try {
        await update(ref(this.db, `rooms/${this.roomId}`), {
          status: 'closed',
          updatedAt: Date.now(),
        });
        await remove(ref(this.db, `rooms/${this.roomId}`));
      } catch {
        // Ignore cleanup errors on already-closed rooms
      }
    }
    await this.leaveRoom(false);
    this.setPhase(isFirebaseRtdbConfigured() ? 'closed' : 'unconfigured');
  }

  public async leaveRoom(notifyPeer = true): Promise<void> {
    if (notifyPeer && this.role) {
      this.sendControl({ type: 'leave_match', from: this.role });
    }
    if (this.db && this.roomId && this.role === 'guest') {
      try {
        await remove(ref(this.db, `rooms/${this.roomId}/guest`));
        await remove(ref(this.db, `rooms/${this.roomId}/webrtc/answer`));
        await remove(ref(this.db, `rooms/${this.roomId}/webrtc/candidates/guest`));
      } catch {
        // Ignore disconnect cleanup error
      }
    }
    if (this.db && this.roomId && this.role === 'host' && notifyPeer) {
      try {
        await remove(ref(this.db, `rooms/${this.roomId}`));
      } catch {
        // Ignore
      }
    }

    this.cleanupTimers();
    this.cleanupPeer();
    this.unsubs.forEach((u) => u());
    this.unsubs = [];

    this.roomId = null;
    this.room = null;
    this.role = null;
    this.pingMs = null;
    this.dataChannelOpen = false;
    this.reconnectAttempts = 0;

    if (notifyPeer) {
      this.setPhase(isFirebaseRtdbConfigured() ? 'idle' : 'unconfigured');
    }
  }

  public sendInput(packet: NetInputPacket): void {
    if (!this.fastChannel || this.fastChannel.readyState !== 'open') return;
    try {
      this.fastChannel.send(JSON.stringify(packet));
    } catch {
      // Drop packet gracefully on transient congestion
    }
  }

  public sendSnapshot(snapshot: NetMatchSnapshot): void {
    if (!this.fastChannel || this.fastChannel.readyState !== 'open') return;
    try {
      this.fastChannel.send(JSON.stringify(snapshot));
    } catch {
      // Drop snapshot gracefully on transient congestion
    }
  }

  private sendControl(message: NetChannelMessage): void {
    const ch = this.ctrlChannel?.readyState === 'open' ? this.ctrlChannel : this.fastChannel;
    if (!ch || ch.readyState !== 'open') return;
    try {
      ch.send(JSON.stringify(message));
    } catch {
      // Ignore send failure during teardown
    }
  }

  private subscribeToRoom(db: Database, roomId: string): void {
    const roomRef = ref(db, `rooms/${roomId}`);
    const onRoom = (snap: import('firebase/database').DataSnapshot) => {
      if (!snap.exists()) {
        // Host closed or disconnected room
        if (this.role === 'guest') {
          this.cleanupTimers();
          this.cleanupPeer();
          this.room = null;
          this.roomId = null;
          this.role = null;
          this.setPhase('closed', 'The host closed the room.');
          this.callbacks.onPeerLeft?.();
        }
        return;
      }

      const next = snap.val() as RoomState;
      this.room = next;

      if (next.status === 'closed') {
        this.cleanupPeer();
        this.setPhase('closed', 'Room was closed by host.');
        this.callbacks.onPeerLeft?.();
        return;
      }

      // Host starts (or re-establishes) WebRTC offer when a guest is connected and peer is not active
      const pcNeedsSetup =
        !this.pc ||
        this.pc.connectionState === 'closed' ||
        this.pc.connectionState === 'failed';
      if (this.role === 'host' && next.guest?.connected && pcNeedsSetup) {
        this.setPhase('signaling');
        void this.setupWebRtcPeer(db, roomId, 'host');
      }

      // Host auto-triggers rematch if guest accepted while host already clicked rematch
      if (
        this.role === 'host' &&
        next.rematchHost &&
        next.rematchGuest &&
        next.guest
      ) {
        void update(ref(db, `rooms/${roomId}`), {
          rematchHost: false,
          rematchGuest: false,
          status: 'playing',
          updatedAt: Date.now(),
        });
        this.sendControl({
          type: 'rematch_start',
          arenaId: next.arenaId,
          hostFighter: next.host.fighterId,
          guestFighter: next.guest.fighterId,
        });
        this.callbacks.onRematchStart?.(
          next.arenaId,
          next.host.fighterId,
          next.guest.fighterId
        );
      }

      if (this.role === 'host' && !next.guest && this.phase !== 'waiting_peer') {
        this.cleanupPeer();
        this.setPhase('waiting_peer');
        this.callbacks.onPeerLeft?.();
      } else {
        this.emitState();
      }
    };

    onValue(roomRef, onRoom);
    this.unsubs.push(() => off(roomRef, 'value', onRoom));
  }

  private async setupWebRtcPeer(
    db: Database,
    roomId: string,
    role: MultiplayerRole
  ): Promise<void> {
    this.cleanupPeer();
    this.makingOffer = false;

    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    this.pc = pc;

    const myCandPath = `rooms/${roomId}/webrtc/candidates/${role}`;
    const peerRole: MultiplayerRole = role === 'host' ? 'guest' : 'host';
    const peerCandPath = `rooms/${roomId}/webrtc/candidates/${peerRole}`;

    pc.onicecandidate = (ev) => {
      if (!ev.candidate) return;
      void push(ref(db, myCandPath), ev.candidate.toJSON());
    };

    pc.onconnectionstatechange = () => {
      const state = pc.connectionState;
      if (state === 'connected') {
        this.reconnectAttempts = 0;
        this.setPhase('connected');
      } else if (state === 'connecting') {
        this.setPhase('connecting');
      } else if (state === 'disconnected') {
        this.setPhase('reconnecting', 'Connection unstable — attempting to reconnect...');
        void this.attemptReconnect(db, roomId);
      } else if (state === 'failed') {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
          void this.attemptReconnect(db, roomId);
        } else {
          this.setPhase('disconnected', 'Peer connection lost. Return to lobby to retry.');
          this.callbacks.onPeerLeft?.();
        }
      }
    };

    if (role === 'host') {
      // Clear stale signaling data before creating new offer
      await remove(ref(db, `rooms/${roomId}/webrtc`));

      const fast = pc.createDataChannel('sl-state', {
        ordered: false,
        maxRetransmits: 0,
      });
      const ctrl = pc.createDataChannel('sl-ctrl', {
        ordered: true,
      });
      this.attachChannel(fast, 'fast');
      this.attachChannel(ctrl, 'ctrl');

      try {
        this.makingOffer = true;
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        await set(ref(db, `rooms/${roomId}/webrtc/offer`), {
          type: offer.type,
          sdp: offer.sdp ?? '',
        });
      } finally {
        this.makingOffer = false;
      }

      const answerRef = ref(db, `rooms/${roomId}/webrtc/answer`);
      const onAnswer = async (snap: import('firebase/database').DataSnapshot) => {
        if (!snap.exists() || !this.pc || this.pc.signalingState !== 'have-local-offer') return;
        const answer = snap.val() as RTCSessionDescriptionInit;
        if (!answer?.sdp) return;
        try {
          await this.pc.setRemoteDescription(new RTCSessionDescription(answer));
          await this.flushPendingIceCandidates();
        } catch {
          // Ignore duplicate remote answer
        }
      };
      onValue(answerRef, onAnswer);
      this.unsubs.push(() => off(answerRef, 'value', onAnswer));
    } else {
      pc.ondatachannel = (ev) => {
        if (ev.channel.label === 'sl-state') this.attachChannel(ev.channel, 'fast');
        else this.attachChannel(ev.channel, 'ctrl');
      };

      const offerRef = ref(db, `rooms/${roomId}/webrtc/offer`);
      const onOffer = async (snap: import('firebase/database').DataSnapshot) => {
        if (!snap.exists() || !this.pc || this.makingOffer) return;
        const offer = snap.val() as RTCSessionDescriptionInit;
        if (!offer?.sdp) return;
        try {
          if (this.pc.signalingState === 'have-local-offer') {
            await this.pc.setLocalDescription({ type: 'rollback' });
          }
          await this.pc.setRemoteDescription(new RTCSessionDescription(offer));
          await this.flushPendingIceCandidates();
          const answer = await this.pc.createAnswer();
          await this.pc.setLocalDescription(answer);
          await set(ref(db, `rooms/${roomId}/webrtc/answer`), {
            type: answer.type,
            sdp: answer.sdp ?? '',
          });
        } catch {
          // Wait for updated offer on transient race
        }
      };
      onValue(offerRef, onOffer);
      this.unsubs.push(() => off(offerRef, 'value', onOffer));
    }

    const peerCandRef = ref(db, peerCandPath);
    const onPeerCand = (snap: import('firebase/database').DataSnapshot) => {
      if (!snap.exists() || !this.pc) return;
      const cand = snap.val() as RTCIceCandidateInit;
      if (!cand?.candidate) return;
      if (this.pc.remoteDescription) {
        void this.pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
      } else {
        // Buffer early ICE candidates until remoteDescription is applied
        this.pendingIceCandidates.push(cand);
        if (this.pendingIceCandidates.length > 64) this.pendingIceCandidates.shift();
      }
    };
    onChildAdded(peerCandRef, onPeerCand);
    this.unsubs.push(() => off(peerCandRef, 'child_added', onPeerCand));
  }

  private async flushPendingIceCandidates(): Promise<void> {
    if (!this.pc || !this.pc.remoteDescription || this.pendingIceCandidates.length === 0) return;
    const queued = this.pendingIceCandidates.splice(0, this.pendingIceCandidates.length);
    for (const cand of queued) {
      try {
        await this.pc.addIceCandidate(new RTCIceCandidate(cand));
      } catch {
        // Ignore stale candidate during ICE restart
      }
    }
  }

  private async attemptReconnect(db: Database, roomId: string): Promise<void> {
    if (!this.pc || this.reconnectAttempts >= this.maxReconnectAttempts) return;
    this.reconnectAttempts += 1;
    if (this.role === 'host') {
      try {
        const offer = await this.pc.createOffer({ iceRestart: true });
        await this.pc.setLocalDescription(offer);
        await set(ref(db, `rooms/${roomId}/webrtc/offer`), {
          type: offer.type,
          sdp: offer.sdp ?? '',
        });
      } catch {
        // Retry next state change if still disconnected
      }
    }
  }

  private attachChannel(channel: RTCDataChannel, kind: 'fast' | 'ctrl'): void {
    if (kind === 'fast') this.fastChannel = channel;
    else this.ctrlChannel = channel;

    channel.onopen = () => {
      if (kind === 'fast') {
        this.dataChannelOpen = true;
        this.startPingLoop();
        this.setPhase('connected');
      }
    };

    channel.onclose = () => {
      if (kind === 'fast') {
        this.dataChannelOpen = false;
        this.emitState();
      }
    };

    channel.onmessage = (ev) => {
      if (typeof ev.data !== 'string') return;
      let msg: NetChannelMessage;
      try {
        msg = JSON.parse(ev.data) as NetChannelMessage;
      } catch {
        return;
      }
      if (!msg || typeof msg !== 'object') return;

      switch (msg.type) {
        case 'input':
          this.callbacks.onRemoteInput?.(msg);
          break;
        case 'snapshot':
          this.callbacks.onRemoteSnapshot?.(msg);
          break;
        case 'ping':
          this.sendControl({ type: 'pong', ts: msg.ts });
          break;
        case 'pong':
          this.pingMs = Math.max(0, Math.round(performance.now() - msg.ts));
          this.emitState();
          break;
        case 'rematch_request':
          if (this.role === 'host' && this.room?.rematchHost && this.room.guest) {
            this.sendControl({
              type: 'rematch_start',
              arenaId: this.room.arenaId,
              hostFighter: this.room.host.fighterId,
              guestFighter: this.room.guest.fighterId,
            });
            this.callbacks.onRematchStart?.(
              this.room.arenaId,
              this.room.host.fighterId,
              this.room.guest.fighterId
            );
          }
          break;
        case 'rematch_start':
          this.callbacks.onRematchStart?.(msg.arenaId, msg.hostFighter, msg.guestFighter);
          break;
        case 'return_lobby':
          this.callbacks.onReturnLobby?.();
          break;
        case 'leave_match':
          this.callbacks.onPeerLeft?.();
          break;
      }
    };
  }

  private startPingLoop(): void {
    if (this.pingTimer !== null) window.clearInterval(this.pingTimer);
    this.pingTimer = window.setInterval(() => {
      if (this.dataChannelOpen) {
        this.sendControl({ type: 'ping', ts: performance.now() });
      }
    }, 1500);
  }

  private startHeartbeat(db: Database, roomId: string): void {
    if (this.heartbeatTimer !== null) window.clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = window.setInterval(() => {
      if (!this.role) return;
      void update(ref(db, `rooms/${roomId}/${this.role}`), {
        connected: true,
        lastSeen: Date.now(),
      }).catch(() => {});
    }, 8000);
  }

  private cleanupTimers(): void {
    if (this.pingTimer !== null) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
  }

  private cleanupPeer(): void {
    try {
      this.fastChannel?.close();
    } catch {
      // Ignore
    }
    try {
      this.ctrlChannel?.close();
    } catch {
      // Ignore
    }
    try {
      this.pc?.close();
    } catch {
      // Ignore
    }
    this.fastChannel = null;
    this.ctrlChannel = null;
    this.pc = null;
    this.pendingIceCandidates = [];
    this.dataChannelOpen = false;
  }

  public destroy(): void {
    void this.leaveRoom(false);
  }
}
