import {
  Database,
  get,
  off,
  onChildAdded,
  onDisconnect,
  OnDisconnect,
  onValue,
  push,
  ref,
  remove,
  serverTimestamp,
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
  ensureAnonymousAuth,
  FirebaseConfigStatus,
  formatFirebaseError,
  getFirebaseConfigStatus,
  getMissingFirebaseEnvKeys,
  getSignalingDatabase,
  getWebRtcIceServers,
  isFirebaseRtdbConfigured,
  isTurnRelayConfigured,
} from './firebaseConfig';
import {
  buildInviteUrl,
  generatePeerId,
  generateRoomId,
  isValidNetInputPacket,
  isValidNetMatchSnapshot,
  isValidRoomId,
  sanitizePlayerName,
  sanitizeRoomId,
} from './validation';

export interface OnlineSessionSnapshot {
  phase: ConnectionPhase;
  role: MultiplayerRole | null;
  roomId: string | null;
  inviteUrl: string;
  room: RoomState | null;
  pingMs: number | null;
  error: string | null;
  statusMessage: string | null;
  authUid: string | null;
  dataChannelOpen: boolean;
  turnConfigured: boolean;
  missingEnvKeys: string[];
  configStatus: FirebaseConfigStatus;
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
 * Extracts the SDP origin session ID and DTLS fingerprint so the guest can
 * tell a true ICE restart (same host RTCPeerConnection) from a brand-new
 * host RTCPeerConnection that requires rebuilding the guest peer.
 */
function extractSdpSessionFingerprint(sdp: string): string {
  const originMatch = sdp.match(/^o=\S+\s+(\S+)/m);
  const fpMatch = sdp.match(/^a=fingerprint:([^\r\n]+)/m);
  return `${originMatch?.[1] ?? ''}|${fpMatch?.[1]?.trim() ?? ''}`;
}

/**
 * Serializes only the 4 standard RTCIceCandidate fields allowed by
 * database.rules.json ($other: false) and skips empty/end-of-candidates entries.
 */
function buildIceCandidatePayload(cand: RTCIceCandidate): Record<string, string | number> | null {
  const json = cand.toJSON();
  if (typeof json.candidate !== 'string' || !json.candidate || json.candidate.length >= 2000) {
    return null;
  }
  const payload: Record<string, string | number> = { candidate: json.candidate };
  if (typeof json.sdpMid === 'string' && json.sdpMid.length <= 64) {
    payload.sdpMid = json.sdpMid;
  }
  if (
    typeof json.sdpMLineIndex === 'number' &&
    Number.isInteger(json.sdpMLineIndex) &&
    json.sdpMLineIndex >= 0 &&
    json.sdpMLineIndex <= 64
  ) {
    payload.sdpMLineIndex = json.sdpMLineIndex;
  }
  if (typeof json.usernameFragment === 'string' && json.usernameFragment.length <= 64) {
    payload.usernameFragment = json.usernameFragment;
  }
  return payload;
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
  private authUid: string | null = null;
  private db: Database | null = null;
  private role: MultiplayerRole | null = null;
  private roomId: string | null = null;
  private room: RoomState | null = null;
  private phase: ConnectionPhase = 'idle';
  private error: string | null = null;
  private statusMessage: string | null = null;
  private pingMs: number | null = null;

  private pc: RTCPeerConnection | null = null;
  private fastChannel: RTCDataChannel | null = null;
  private ctrlChannel: RTCDataChannel | null = null;
  private pendingIceCandidates: RTCIceCandidateInit[] = [];
  private dataChannelOpen = false;
  private makingOffer = false;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 4;
  private disconnectDebounceTimer: number | null = null;
  private pingTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private unsubs: Array<() => void> = [];
  private signalingUnsubs: Array<() => void> = [];
  private offerUnsub: (() => void) | null = null;
  private presenceUnsub: (() => void) | null = null;
  private disconnectRef: OnDisconnect | null = null;
  private peerGen = 0;
  private offerGen = 0;
  private lastProcessedOfferSdp: string | null = null;
  private lastOfferFingerprint: string | null = null;
  private ignoreOfferSdp: string | null = null;
  private lastAppliedAnswerSdp: string | null = null;
  private ignoreAnswerSdp: string | null = null;
  private processingOffer = false;
  private queuedOffer: RTCSessionDescriptionInit | null = null;
  private lastGuestReconnectAt = 0;
  private lastHandledMatchSeq = 0;
  private lastRoomStatus: RoomState['status'] | null = null;
  private lastGuestConnected: boolean | null = null;
  private lastGuestId: string | null = null;
  private callbacks: OnlineSessionCallbacks;

  constructor(callbacks: OnlineSessionCallbacks) {
    this.callbacks = callbacks;
    if (!isFirebaseRtdbConfigured()) {
      this.phase = 'unconfigured';
      this.statusMessage = getFirebaseConfigStatus().summary;
    }
    this.emitState();
  }

  public setCallbacks(partial: Partial<OnlineSessionCallbacks>): void {
    this.callbacks = { ...this.callbacks, ...partial };
  }

  public getSnapshot(): OnlineSessionSnapshot {
    const configStatus = getFirebaseConfigStatus();
    return {
      phase: this.phase,
      role: this.role,
      roomId: this.roomId,
      inviteUrl: this.roomId ? buildInviteUrl(this.roomId) : '',
      room: this.room,
      pingMs: this.pingMs,
      error: this.error,
      statusMessage: this.statusMessage,
      authUid: this.authUid,
      dataChannelOpen: this.dataChannelOpen,
      turnConfigured: isTurnRelayConfigured(),
      missingEnvKeys: getMissingFirebaseEnvKeys(),
      configStatus,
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

  private setPhase(
    phase: ConnectionPhase,
    error: string | null = null,
    statusMessage: string | null = null
  ): void {
    this.phase = phase;
    this.error = error;
    this.statusMessage = statusMessage;
    this.emitState();
  }

  private async ensureAuthenticatedDb(
    pendingPhase: 'creating' | 'joining'
  ): Promise<Database | null> {
    const status = getFirebaseConfigStatus();
    if (!status.configured) {
      const detailParts: string[] = [];
      if (status.missingKeys.length > 0) {
        detailParts.push(`Missing: ${status.missingKeys.join(', ')}`);
      }
      if (status.invalidKeys.length > 0) {
        detailParts.push(
          `Invalid: ${status.invalidKeys.map((i) => `${i.key} (${i.reason})`).join(', ')}`
        );
      }
      this.setPhase('unconfigured', detailParts.join(' · ') || status.summary);
      return null;
    }

    this.setPhase(pendingPhase, null, 'Authenticating securely with Firebase...');
    const authResult = await ensureAnonymousAuth();
    if (!authResult.uid) {
      this.setPhase(
        'error',
        authResult.error ?? 'Firebase Anonymous Authentication failed.'
      );
      return null;
    }

    this.authUid = authResult.uid;
    this.peerId = authResult.uid;

    const db = getSignalingDatabase();
    if (!db) {
      this.setPhase(
        'error',
        'Failed to initialize Firebase Realtime Database. Verify VITE_FIREBASE_DATABASE_URL.'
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
    await this.leaveRoom(false);
    const db = await this.ensureAuthenticatedDb('creating');
    if (!db) return false;

    this.role = 'host';
    this.setPhase('creating', null, 'Creating private room in Firebase...');

    try {
      // Write directly without pre-reading so outsiders never need read access to private rooms.
      // Rules atomically reject overwriting an existing room (`!data.exists()`).
      let roomId = '';
      let roomPath = '';
      let createdRoom: RoomState | null = null;
      let lastErr: unknown = null;

      for (let attempt = 0; attempt < 3; attempt++) {
        roomId = generateRoomId();
        roomPath = `rooms/${roomId}`;
        const now = Date.now();
        const candidate: RoomState = {
          roomId,
          status: 'lobby',
          matchType: options.matchType,
          arenaId: options.arenaId,
          matchSeq: 0,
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
        try {
          await set(ref(db, roomPath), {
            ...candidate,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            host: {
              ...candidate.host,
              lastSeen: serverTimestamp(),
            },
          });
          createdRoom = candidate;
          break;
        } catch (err) {
          lastErr = err;
          const code = String((err as { code?: unknown })?.code ?? '').toLowerCase();
          const msg = String((err as { message?: unknown })?.message ?? '').toLowerCase();
          if (!code.includes('permission') && !msg.includes('permission')) {
            throw err;
          }
          // Retry once on rare random room-ID collision; fail if rules persistently deny
          if (attempt >= 1) break;
        }
      }

      if (!createdRoom) {
        throw lastErr ?? new Error('Unable to create room.');
      }

      this.roomId = roomId;
      this.room = createdRoom;
      this.lastHandledMatchSeq = 0;
      this.lastRoomStatus = 'lobby';
      this.lastGuestConnected = null;
      this.lastGuestId = null;
      // Single presence listener arms onDisconnect and refreshes it across RTDB reconnects
      this.subscribePresence(db, roomId, 'host');
      this.subscribeToRoom(db, roomId);
      this.startHeartbeat(db, roomId);
      this.setPhase('waiting_peer', null, 'Share the invitation link so Player 2 can join.');
      return true;
    } catch (err) {
      const msg = formatFirebaseError(err);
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
    const cleanId = sanitizeRoomId(options.roomId);
    if (!isValidRoomId(cleanId)) {
      this.setPhase('error', 'Invalid room ID. Use the 6-character code from your invite link.');
      return false;
    }

    await this.leaveRoom(false);
    const db = await this.ensureAuthenticatedDb('joining');
    if (!db) return false;

    this.role = 'guest';
    this.setPhase('joining', null, `Joining room ${cleanId}...`);

    try {
      const guestRef = ref(db, `rooms/${cleanId}/guest`);
      const guestPayload = {
        id: this.peerId,
        name: sanitizePlayerName(options.playerName, 'Player 2'),
        fighterId: options.fighterId,
        ready: false,
        connected: true,
        lastSeen: Date.now(),
      };

      // Claim the guest slot directly without pre-reading private room data.
      // Rules atomically verify: room exists, not closed, caller is not host,
      // and slot is empty, owned by caller, or stale/disconnected.
      try {
        await set(guestRef, {
          ...guestPayload,
          lastSeen: serverTimestamp(),
        });
      } catch (err) {
        const code = String((err as { code?: unknown })?.code ?? '').toLowerCase();
        const msg = String((err as { message?: unknown })?.message ?? '').toLowerCase();
        if (code.includes('permission') || msg.includes('permission')) {
          this.role = null;
          this.roomId = null;
          this.setPhase(
            'error',
            `Unable to join room ${cleanId} (permission denied). The room may not exist, be closed, already have 2/2 active players, or database.rules.json may not be published yet in Firebase Console.`
          );
          return false;
        }
        throw err;
      }

      // Now that auth.uid is stored in guest/id, member-only read rules grant access to the room.
      const roomRef = ref(db, `rooms/${cleanId}`);
      const snap = await get(roomRef);
      if (!snap.exists()) {
        await remove(guestRef).catch(() => {});
        this.role = null;
        this.roomId = null;
        this.setPhase('error', `Room ${cleanId} was not found or has already been closed.`);
        return false;
      }

      const current = snap.val() as RoomState;
      this.roomId = cleanId;
      this.room = { ...current, guest: guestPayload };
      this.lastHandledMatchSeq = current.matchSeq ?? 0;
      this.lastRoomStatus = current.status;
      this.lastGuestConnected = true;
      this.lastGuestId = this.peerId;
      // Single presence listener arms onDisconnect and refreshes it across RTDB reconnects
      this.subscribePresence(db, cleanId, 'guest');
      this.subscribeToRoom(db, cleanId);
      this.startHeartbeat(db, cleanId);
      this.setPhase('signaling', null, 'Establishing direct peer-to-peer WebRTC link...');
      await this.setupWebRtcPeer(db, cleanId, 'guest');
      return true;
    } catch (err) {
      const msg = formatFirebaseError(err);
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
      updatedAt: serverTimestamp(),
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
    try {
      await update(ref(this.db, `rooms/${this.roomId}`), updates);
    } catch (err) {
      this.error = formatFirebaseError(err);
      this.emitState();
    }
  }

  public async updateRoomSettings(patch: {
    arenaId?: ArenaId;
    matchType?: OnlineMatchType;
  }): Promise<void> {
    if (!this.db || !this.roomId || this.role !== 'host') return;
    const updates: Record<string, unknown> = { updatedAt: serverTimestamp() };
    if (patch.arenaId) updates.arenaId = patch.arenaId;
    if (patch.matchType) updates.matchType = patch.matchType;
    try {
      await update(ref(this.db, `rooms/${this.roomId}`), updates);
    } catch (err) {
      this.error = formatFirebaseError(err);
      this.emitState();
    }
  }

  public async startMatch(): Promise<boolean> {
    if (!this.db || !this.roomId || this.role !== 'host' || !this.room?.guest) return false;
    if (!this.room.guest.connected) return false;
    if (!this.room.host.ready || !this.room.guest.ready) return false;
    if (!this.dataChannelOpen) return false;

    try {
      const nextSeq = (this.room.matchSeq ?? 0) + 1;
      await update(ref(this.db, `rooms/${this.roomId}`), {
        status: 'playing',
        matchSeq: nextSeq,
        rematchHost: false,
        updatedAt: serverTimestamp(),
      });
      this.lastHandledMatchSeq = nextSeq;
      return true;
    } catch (err) {
      this.error = formatFirebaseError(err);
      this.emitState();
      return false;
    }
  }

  public async retryConnection(): Promise<void> {
    if (!this.db || !this.roomId || !this.role) return;
    this.reconnectAttempts = 0;
    this.setPhase('reconnecting', null, 'Reconnecting peer-to-peer link...');
    if (this.role === 'host' && this.room?.guest) {
      try {
        await update(ref(this.db, `rooms/${this.roomId}/host`), {
          connected: true,
          lastSeen: serverTimestamp(),
        });
      } catch {
        // Proceed to WebRTC retry anyway
      }
      await this.setupWebRtcPeer(this.db, this.roomId, 'host');
    } else if (this.role === 'guest') {
      // Remember the stale offer SDP so the guest ignores it until the host writes a fresh offer
      this.ignoreOfferSdp = this.lastProcessedOfferSdp;
      this.lastGuestReconnectAt = Date.now();
      await this.setupWebRtcPeer(this.db, this.roomId, 'guest');
      await this.pulseGuestPresence(this.db, this.roomId);
    }
  }

  private isGuestActive(roomId: string): boolean {
    return this.role === 'guest' && this.roomId === roomId && this.phase !== 'closed';
  }

  private async pulseGuestPresence(db: Database, roomId: string): Promise<void> {
    if (!this.isGuestActive(roomId)) return;
    try {
      await update(ref(db, `rooms/${roomId}/guest`), {
        connected: false,
        lastSeen: serverTimestamp(),
      });
    } catch {
      // Continue and attempt marking connected=true anyway
    }
    if (!this.isGuestActive(roomId)) return;
    try {
      await update(ref(db, `rooms/${roomId}/guest`), {
        connected: true,
        lastSeen: serverTimestamp(),
      });
    } catch {
      // Ignore transient failure; heartbeat/presence will retry
    }
  }

  public async requestRematch(): Promise<void> {
    if (!this.db || !this.roomId || !this.role) return;
    const field = this.role === 'host' ? 'rematchHost' : 'rematchGuest';
    try {
      // Host rematch transition executes once inside subscribeToRoom when both flags are true
      // so matchSeq cannot be double-incremented by concurrent local and remote updates.
      await update(ref(this.db, `rooms/${this.roomId}`), {
        [field]: true,
        updatedAt: serverTimestamp(),
      });
      this.sendControl({ type: 'rematch_request', from: this.role });
    } catch (err) {
      this.error = formatFirebaseError(err);
      this.emitState();
    }
  }

  public async returnToLobby(): Promise<void> {
    if (!this.db || !this.roomId) {
      this.callbacks.onReturnLobby?.();
      return;
    }
    // If the guest's DataChannel is closed, the host cannot receive `return_lobby`,
    // so leave the room cleanly instead of looping back into a stuck `playing` room.
    if (this.role === 'guest' && !this.dataChannelOpen) {
      await this.leaveRoom(true);
      this.callbacks.onReturnLobby?.();
      return;
    }
    try {
      if (this.role === 'host') {
        await update(ref(this.db, `rooms/${this.roomId}`), {
          status: 'lobby',
          'host/ready': false,
          rematchHost: false,
          updatedAt: serverTimestamp(),
        });
      } else if (this.role === 'guest') {
        await update(ref(this.db, `rooms/${this.roomId}`), {
          'guest/ready': false,
          rematchGuest: false,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (err) {
      this.error = formatFirebaseError(err);
      this.emitState();
    }
    this.sendControl({ type: 'return_lobby' });
    this.callbacks.onReturnLobby?.();
  }

  public async closeRoom(): Promise<void> {
    if (this.db && this.roomId && this.role === 'host') {
      try {
        await this.disconnectRef?.cancel().catch(() => {});
        this.disconnectRef = null;
        await update(ref(this.db, `rooms/${this.roomId}`), {
          status: 'closed',
          updatedAt: serverTimestamp(),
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
    if (this.disconnectRef) {
      await this.disconnectRef.cancel().catch(() => {});
      this.disconnectRef = null;
    }
    if (this.db && this.roomId && this.role === 'guest') {
      // Remove guest WebRTC signaling BEFORE removing guest record so UID ownership rules pass
      try {
        await remove(ref(this.db, `rooms/${this.roomId}/webrtc/answer`));
        await remove(ref(this.db, `rooms/${this.roomId}/webrtc/candidates/guest`));
      } catch {
        // Ignore disconnect cleanup error
      }
      try {
        await remove(ref(this.db, `rooms/${this.roomId}/guest`));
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
    this.cleanupPresence();
    this.cleanupPeer();
    this.unsubs.forEach((u) => u());
    this.unsubs = [];

    this.roomId = null;
    this.room = null;
    this.role = null;
    this.pingMs = null;
    this.dataChannelOpen = false;
    this.reconnectAttempts = 0;
    this.lastGuestReconnectAt = 0;
    this.lastHandledMatchSeq = 0;
    this.lastRoomStatus = null;
    this.lastGuestConnected = null;
    this.lastGuestId = null;
    this.lastProcessedOfferSdp = null;
    this.lastOfferFingerprint = null;
    this.ignoreOfferSdp = null;
    this.lastAppliedAnswerSdp = null;
    this.ignoreAnswerSdp = null;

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
          this.cleanupPresence();
          this.cleanupPeer();
          this.room = null;
          this.roomId = null;
          this.role = null;
          this.lastGuestConnected = null;
          this.lastGuestId = null;
          this.setPhase('closed', 'The host closed the room.');
          this.callbacks.onPeerLeft?.();
        }
        return;
      }

      const next = snap.val() as RoomState;
      const prevStatus = this.lastRoomStatus;
      const prevGuestConnected = this.lastGuestConnected;
      const prevGuestId = this.lastGuestId;
      const currentSeq = next.matchSeq ?? 0;
      this.room = next;
      this.lastRoomStatus = next.status;
      this.lastGuestConnected = next.guest ? Boolean(next.guest.connected) : null;
      this.lastGuestId = next.guest?.id ?? null;

      if (next.status === 'closed') {
        this.cleanupTimers();
        this.cleanupPresence();
        this.cleanupPeer();
        this.setPhase('closed', 'Room was closed by host.');
        this.callbacks.onPeerLeft?.();
        return;
      }

      // Guest resets only its own flags when the host returns to lobby or starts a new matchSeq
      if (this.role === 'guest') {
        if (prevStatus === 'playing' && next.status === 'lobby') {
          if (next.guest?.ready || next.rematchGuest) {
            void update(ref(db, `rooms/${roomId}`), {
              'guest/ready': false,
              rematchGuest: false,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
        } else if (currentSeq > this.lastHandledMatchSeq) {
          this.lastHandledMatchSeq = currentSeq;
          if (next.rematchGuest) {
            void update(ref(db, `rooms/${roomId}`), {
              rematchGuest: false,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
        }
      } else if (this.role === 'host' && currentSeq > this.lastHandledMatchSeq) {
        this.lastHandledMatchSeq = currentSeq;
      }

      // Host starts (or re-establishes) WebRTC offer when a guest connects, reconnects, or replaces a stale slot
      const pcNeedsSetup =
        !this.pc ||
        this.pc.connectionState === 'closed' ||
        this.pc.connectionState === 'failed';
      const guestJustReconnected =
        Boolean(next.guest?.connected) &&
        (prevGuestConnected === false ||
          (prevGuestId !== null && prevGuestId !== next.guest?.id));
      if (this.role === 'host' && next.guest?.connected && (pcNeedsSetup || guestJustReconnected)) {
        this.setPhase('signaling', null, 'Establishing direct peer-to-peer WebRTC link...');
        void this.setupWebRtcPeer(db, roomId, 'host');
      }

      // Inform active match immediately if the opponent's RTDB presence flips offline,
      // and restore `connected` if presence recovers while the WebRTC DataChannel is already open.
      if (next.status === 'playing') {
        const peerOnline =
          this.role === 'host' ? Boolean(next.guest?.connected) : Boolean(next.host?.connected);
        if (!peerOnline && this.phase === 'connected') {
          this.setPhase('reconnecting', 'Opponent connection lost — waiting to reconnect...');
        } else if (
          peerOnline &&
          this.phase === 'reconnecting' &&
          this.dataChannelOpen &&
          this.pc?.connectionState === 'connected'
        ) {
          this.setPhase('connected', null, 'Direct peer-to-peer WebRTC link active.');
        }
      }

      // Host auto-triggers rematch once both players accept (guest resets its own rematchGuest on matchSeq increment)
      if (
        this.role === 'host' &&
        next.status === 'playing' &&
        next.rematchHost &&
        next.rematchGuest &&
        next.guest &&
        currentSeq === this.lastHandledMatchSeq
      ) {
        const nextSeq = currentSeq + 1;
        this.lastHandledMatchSeq = nextSeq;
        void update(ref(db, `rooms/${roomId}`), {
          rematchHost: false,
          status: 'playing',
          matchSeq: nextSeq,
          updatedAt: serverTimestamp(),
        }).catch(() => {
          this.lastHandledMatchSeq = currentSeq;
        });
        this.sendControl({
          type: 'rematch_start',
          arenaId: next.arenaId,
          hostFighter: next.host.fighterId,
          guestFighter: next.guest.fighterId,
        });
      }

      if (this.role === 'host' && !next.guest && this.phase !== 'waiting_peer') {
        this.cleanupPeer();
        this.setPhase('waiting_peer', null, 'Waiting for Player 2 to open your invite link.');
        this.callbacks.onPeerLeft?.();
      } else {
        this.emitState();
      }
    };

    const onRoomError = (err: Error) => {
      this.setPhase('error', formatFirebaseError(err));
    };

    onValue(roomRef, onRoom, onRoomError);
    this.unsubs.push(() => off(roomRef, 'value', onRoom));
  }

  private async setupWebRtcPeer(
    db: Database,
    roomId: string,
    role: MultiplayerRole
  ): Promise<void> {
    this.cleanupPeer();
    this.makingOffer = false;

    if (role === 'host') {
      const { pc, gen } = this.createPeerConnection(db, roomId, 'host');
      this.ignoreAnswerSdp = this.lastAppliedAnswerSdp;
      this.lastAppliedAnswerSdp = null;

      // Clear only host-owned stale signaling data before creating new offer
      await Promise.all([
        remove(ref(db, `rooms/${roomId}/webrtc/offer`)).catch(() => {}),
        remove(ref(db, `rooms/${roomId}/webrtc/candidates/host`)).catch(() => {}),
      ]);
      if (this.peerGen !== gen || this.pc !== pc) return;

      const fast = pc.createDataChannel('sl-state', {
        ordered: false,
        maxRetransmits: 0,
      });
      const ctrl = pc.createDataChannel('sl-ctrl', {
        ordered: true,
      });
      this.attachChannel(fast, 'fast', gen);
      this.attachChannel(ctrl, 'ctrl', gen);

      try {
        this.makingOffer = true;
        const offer = await pc.createOffer();
        if (this.peerGen !== gen || this.pc !== pc) return;
        await pc.setLocalDescription(offer);
        if (this.peerGen !== gen || this.pc !== pc) return;
        await set(ref(db, `rooms/${roomId}/webrtc/offer`), {
          type: offer.type,
          sdp: offer.sdp ?? '',
        });
      } catch (err) {
        if (this.peerGen === gen && this.pc === pc) {
          this.setPhase('error', formatFirebaseError(err));
        }
        return;
      } finally {
        if (this.peerGen === gen) {
          this.makingOffer = false;
        }
      }

      if (this.peerGen !== gen || this.pc !== pc) return;
      const answerRef = ref(db, `rooms/${roomId}/webrtc/answer`);
      const onAnswer = async (snap: import('firebase/database').DataSnapshot) => {
        if (!snap.exists() || this.peerGen !== gen || this.pc !== pc) return;
        if (pc.signalingState !== 'have-local-offer') return;
        const answer = snap.val() as RTCSessionDescriptionInit;
        if (!answer?.sdp || answer.type !== 'answer') return;
        // Skip stale answer left over from a previous host offer
        if (this.ignoreAnswerSdp && answer.sdp === this.ignoreAnswerSdp) return;
        if (this.lastAppliedAnswerSdp === answer.sdp) return;
        try {
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
          if (this.peerGen !== gen || this.pc !== pc) return;
          this.lastAppliedAnswerSdp = answer.sdp;
          this.ignoreAnswerSdp = null;
          await this.flushPendingIceCandidates(pc, gen);
        } catch {
          // Ignore duplicate or stale remote answer
        }
      };
      onValue(answerRef, onAnswer);
      this.signalingUnsubs.push(() => off(answerRef, 'value', onAnswer));
    } else {
      // Guest keeps a room-level offer listener separate from each RTCPeerConnection so
      // a brand-new host offer can safely replace a stale or closed guest peer connection.
      const offerGen = this.offerGen;
      this.lastProcessedOfferSdp = null;
      this.lastOfferFingerprint = null;
      this.processingOffer = false;
      this.queuedOffer = null;

      await Promise.all([
        remove(ref(db, `rooms/${roomId}/webrtc/answer`)).catch(() => {}),
        remove(ref(db, `rooms/${roomId}/webrtc/candidates/guest`)).catch(() => {}),
      ]);
      if (this.offerGen !== offerGen) return;

      const offerRef = ref(db, `rooms/${roomId}/webrtc/offer`);
      const onOffer = (snap: import('firebase/database').DataSnapshot) => {
        if (!snap.exists() || this.offerGen !== offerGen) return;
        const offer = snap.val() as RTCSessionDescriptionInit;
        if (!offer?.sdp || offer.type !== 'offer') return;
        if (this.ignoreOfferSdp && offer.sdp === this.ignoreOfferSdp) return;
        void this.handleGuestOffer(db, roomId, offer, offerGen);
      };
      onValue(offerRef, onOffer);
      this.offerUnsub = () => off(offerRef, 'value', onOffer);
    }
  }

  private createPeerConnection(
    db: Database,
    roomId: string,
    role: MultiplayerRole
  ): { pc: RTCPeerConnection; gen: number } {
    const gen = ++this.peerGen;
    const pc = new RTCPeerConnection({ iceServers: getWebRtcIceServers() });
    this.pc = pc;

    const myCandPath = `rooms/${roomId}/webrtc/candidates/${role}`;
    const peerRole: MultiplayerRole = role === 'host' ? 'guest' : 'host';
    const peerCandPath = `rooms/${roomId}/webrtc/candidates/${peerRole}`;

    pc.onicecandidate = (ev) => {
      if (!ev.candidate || this.peerGen !== gen || this.pc !== pc) return;
      const payload = buildIceCandidatePayload(ev.candidate);
      if (!payload) return;
      void push(ref(db, myCandPath), payload).catch(() => {});
    };

    const handleDisconnect = () => {
      if (this.peerGen !== gen || this.pc !== pc) return;
      this.setPhase('reconnecting', null, 'Reconnecting...');
      if (this.disconnectDebounceTimer !== null) {
        window.clearTimeout(this.disconnectDebounceTimer);
      }
      this.disconnectDebounceTimer = window.setTimeout(() => {
        this.disconnectDebounceTimer = null;
        if (this.peerGen !== gen || this.pc !== pc) return;
        if (
          pc.connectionState === 'disconnected' ||
          pc.connectionState === 'failed' ||
          pc.iceConnectionState === 'disconnected' ||
          pc.iceConnectionState === 'failed'
        ) {
          void this.attemptReconnect(db, roomId, gen);
        }
      }, 1800);
    };

    pc.onconnectionstatechange = () => {
      if (this.peerGen !== gen || this.pc !== pc) return;
      const state = pc.connectionState;
      if (state === 'connected') {
        if (this.disconnectDebounceTimer !== null) {
          window.clearTimeout(this.disconnectDebounceTimer);
          this.disconnectDebounceTimer = null;
        }
        this.reconnectAttempts = 0;
        if (this.dataChannelOpen) {
          this.setPhase('connected', null, 'Direct peer-to-peer WebRTC link active.');
        } else {
          this.setPhase('connecting', null, 'Finalizing peer-to-peer data channel...');
        }
      } else if (state === 'connecting') {
        this.setPhase('connecting', null, 'Establishing peer-to-peer WebRTC connection...');
      } else if (state === 'disconnected') {
        handleDisconnect();
      } else if (state === 'failed') {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
          this.setPhase('reconnecting', null, 'Reconnecting...');
          void this.attemptReconnect(db, roomId, gen);
        } else {
          this.setPhase('disconnected', 'Connection lost. Retry or return to lobby.');
        }
      }
    };

    pc.oniceconnectionstatechange = () => {
      if (this.peerGen !== gen || this.pc !== pc) return;
      const iceState = pc.iceConnectionState;
      if (iceState === 'disconnected' && (this.phase === 'connected' || this.phase === 'connecting')) {
        handleDisconnect();
      } else if (iceState === 'failed') {
        if (this.reconnectAttempts < this.maxReconnectAttempts) {
          this.setPhase('reconnecting', null, 'Reconnecting...');
          void this.attemptReconnect(db, roomId, gen);
        } else {
          this.setPhase('disconnected', 'Connection lost. Retry or return to lobby.');
        }
      }
    };

    if (role === 'guest') {
      pc.ondatachannel = (ev) => {
        if (this.peerGen !== gen || this.pc !== pc) return;
        if (ev.channel.label === 'sl-state') this.attachChannel(ev.channel, 'fast', gen);
        else this.attachChannel(ev.channel, 'ctrl', gen);
      };
    }

    const peerCandRef = ref(db, peerCandPath);
    const onPeerCand = (snap: import('firebase/database').DataSnapshot) => {
      if (!snap.exists() || this.peerGen !== gen || this.pc !== pc) return;
      const cand = snap.val() as RTCIceCandidateInit;
      if (!cand?.candidate) return;
      if (pc.remoteDescription) {
        void pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
      } else {
        // Buffer early ICE candidates until remoteDescription is applied
        this.pendingIceCandidates.push(cand);
        if (this.pendingIceCandidates.length > 64) this.pendingIceCandidates.shift();
      }
    };
    onChildAdded(peerCandRef, onPeerCand);
    this.signalingUnsubs.push(() => off(peerCandRef, 'child_added', onPeerCand));

    return { pc, gen };
  }

  private async handleGuestOffer(
    db: Database,
    roomId: string,
    offer: RTCSessionDescriptionInit,
    offerGen: number
  ): Promise<void> {
    if (!offer.sdp || this.offerGen !== offerGen) return;

    // Serialize overlapping offer deliveries so only the newest offer is processed next
    if (this.processingOffer) {
      this.queuedOffer = offer;
      return;
    }

    this.processingOffer = true;
    let currentOffer: RTCSessionDescriptionInit | null = offer;

    try {
      while (currentOffer && this.offerGen === offerGen) {
        const nextOffer = currentOffer;
        currentOffer = null;
        if (!nextOffer.sdp) continue;
        if (this.ignoreOfferSdp && nextOffer.sdp === this.ignoreOfferSdp) continue;

        const fp = extractSdpSessionFingerprint(nextOffer.sdp);
        const pcDead =
          !this.pc ||
          this.pc.signalingState === 'closed' ||
          this.pc.connectionState === 'closed' ||
          this.pc.connectionState === 'failed' ||
          this.pc.iceConnectionState === 'closed' ||
          this.pc.iceConnectionState === 'failed';
        const hostRebuiltPc =
          Boolean(this.lastOfferFingerprint) && this.lastOfferFingerprint !== fp;

        // Skip exact duplicate offer if our current RTCPeerConnection is still healthy
        if (!pcDead && !hostRebuiltPc && this.lastProcessedOfferSdp === nextOffer.sdp) {
          continue;
        }

        // Clear ignore gate once a genuinely new offer arrives from the host
        if (this.ignoreOfferSdp && nextOffer.sdp !== this.ignoreOfferSdp) {
          this.ignoreOfferSdp = null;
        }

        if (pcDead || hostRebuiltPc) {
          // Safely dispose only the old RTCPeerConnection and keep this room's offer listener active
          this.resetPeerOnly();
          await Promise.all([
            remove(ref(db, `rooms/${roomId}/webrtc/answer`)).catch(() => {}),
            remove(ref(db, `rooms/${roomId}/webrtc/candidates/guest`)).catch(() => {}),
          ]);
          if (this.offerGen !== offerGen) return;
          this.createPeerConnection(db, roomId, 'guest');
        }

        const pc = this.pc;
        const gen = this.peerGen;
        if (!pc) continue;

        try {
          if (pc.signalingState === 'have-local-offer') {
            await pc.setLocalDescription({ type: 'rollback' });
            if (this.offerGen !== offerGen || this.peerGen !== gen || this.pc !== pc) return;
          }
          await pc.setRemoteDescription(new RTCSessionDescription(nextOffer));
          if (this.offerGen !== offerGen || this.peerGen !== gen || this.pc !== pc) return;
          this.lastProcessedOfferSdp = nextOffer.sdp;
          this.lastOfferFingerprint = fp;
          await this.flushPendingIceCandidates(pc, gen);
          if (this.offerGen !== offerGen || this.peerGen !== gen || this.pc !== pc) return;
          const answer = await pc.createAnswer();
          if (this.offerGen !== offerGen || this.peerGen !== gen || this.pc !== pc) return;
          await pc.setLocalDescription(answer);
          if (this.offerGen !== offerGen || this.peerGen !== gen || this.pc !== pc) return;
          await set(ref(db, `rooms/${roomId}/webrtc/answer`), {
            type: answer.type,
            sdp: answer.sdp ?? '',
          });
        } catch {
          // Reset fingerprint so the next offer triggers a clean peer rebuild if needed
          if (this.peerGen === gen) {
            this.lastProcessedOfferSdp = null;
            this.lastOfferFingerprint = null;
          }
        }

        if (this.queuedOffer) {
          currentOffer = this.queuedOffer;
          this.queuedOffer = null;
        }
      }
    } finally {
      this.processingOffer = false;
      this.queuedOffer = null;
    }
  }

  private async flushPendingIceCandidates(pc: RTCPeerConnection, gen: number): Promise<void> {
    if (this.peerGen !== gen || this.pc !== pc || !pc.remoteDescription || this.pendingIceCandidates.length === 0) {
      return;
    }
    const queued = this.pendingIceCandidates.splice(0, this.pendingIceCandidates.length);
    for (const cand of queued) {
      if (this.peerGen !== gen || this.pc !== pc) return;
      try {
        await pc.addIceCandidate(new RTCIceCandidate(cand));
      } catch {
        // Ignore stale candidate during ICE restart
      }
    }
  }

  private async attemptReconnect(db: Database, roomId: string, gen: number): Promise<void> {
    const pc = this.pc;
    if (
      !pc ||
      this.peerGen !== gen ||
      this.reconnectAttempts >= this.maxReconnectAttempts ||
      this.makingOffer ||
      this.phase === 'closed'
    ) {
      return;
    }
    this.reconnectAttempts += 1;
    this.setPhase('reconnecting', null, 'Reconnecting...');
    if (this.role === 'host') {
      try {
        this.makingOffer = true;
        const offer = await pc.createOffer({ iceRestart: true });
        if (this.peerGen !== gen || this.pc !== pc) return;
        await pc.setLocalDescription(offer);
        if (this.peerGen !== gen || this.pc !== pc) return;
        await set(ref(db, `rooms/${roomId}/webrtc/offer`), {
          type: offer.type,
          sdp: offer.sdp ?? '',
        });
      } catch {
        // Retry next state change if still disconnected
      } finally {
        if (this.peerGen === gen) {
          this.makingOffer = false;
        }
      }
    } else if (this.role === 'guest') {
      // Rate-limit automatic guest presence pulses so the host sends one fresh offer at a time
      const now = Date.now();
      if (now - this.lastGuestReconnectAt < 4000) return;
      this.lastGuestReconnectAt = now;
      this.ignoreOfferSdp = this.lastProcessedOfferSdp;
      await this.pulseGuestPresence(db, roomId);
    }
  }

  private attachChannel(channel: RTCDataChannel, kind: 'fast' | 'ctrl', gen: number): void {
    if (kind === 'fast') this.fastChannel = channel;
    else this.ctrlChannel = channel;

    channel.onopen = () => {
      if (this.peerGen !== gen) return;
      if (kind === 'fast' && this.fastChannel === channel) {
        this.dataChannelOpen = true;
        this.reconnectAttempts = 0;
        this.startPingLoop();
        this.setPhase('connected', null, 'Direct peer-to-peer WebRTC link active.');
      }
    };

    channel.onclose = () => {
      if (this.peerGen !== gen) return;
      if (kind === 'fast' && this.fastChannel === channel) {
        this.dataChannelOpen = false;
        if (this.room?.status === 'playing' && this.phase === 'connected') {
          this.setPhase('reconnecting', null, 'Reconnecting...');
        } else {
          this.emitState();
        }
      }
    };

    channel.onerror = () => {
      if (this.peerGen !== gen) return;
      if (kind === 'fast' && this.fastChannel === channel && this.dataChannelOpen) {
        this.dataChannelOpen = false;
        this.setPhase('reconnecting', null, 'Reconnecting...');
      }
    };

    channel.onmessage = (ev) => {
      if (this.peerGen !== gen) return;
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
          if (isValidNetInputPacket(msg)) {
            this.callbacks.onRemoteInput?.(msg);
          }
          break;
        case 'snapshot':
          if (isValidNetMatchSnapshot(msg)) {
            this.callbacks.onRemoteSnapshot?.(msg);
          }
          break;
        case 'ping':
          if (typeof msg.ts === 'number' && Number.isFinite(msg.ts)) {
            this.sendControl({ type: 'pong', ts: msg.ts });
          }
          break;
        case 'pong':
          if (typeof msg.ts === 'number' && Number.isFinite(msg.ts)) {
            this.pingMs = Math.max(0, Math.round(performance.now() - msg.ts));
            this.emitState();
          }
          break;
        case 'rematch_request':
          // Authoritative rematch start and matchSeq increment are driven by RTDB state in subscribeToRoom
          break;
        case 'rematch_start':
          this.callbacks.onRematchStart?.(msg.arenaId, msg.hostFighter, msg.guestFighter);
          break;
        case 'return_lobby':
          if (this.role === 'host' && this.db && this.roomId) {
            void update(ref(this.db, `rooms/${this.roomId}`), {
              status: 'lobby',
              'host/ready': false,
              rematchHost: false,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          } else if (this.role === 'guest' && this.db && this.roomId) {
            void update(ref(this.db, `rooms/${this.roomId}`), {
              'guest/ready': false,
              rematchGuest: false,
              updatedAt: serverTimestamp(),
            }).catch(() => {});
          }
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

  private subscribePresence(db: Database, roomId: string, role: MultiplayerRole): void {
    this.cleanupPresence();
    const infoConnectedRef = ref(db, '.info/connected');
    const onInfoConnected = (snap: import('firebase/database').DataSnapshot) => {
      if (snap.val() !== true || this.roomId !== roomId || this.role !== role) return;
      const connectedRef = ref(db, `rooms/${roomId}/${role}/connected`);
      this.disconnectRef = onDisconnect(connectedRef);
      void this.disconnectRef.set(false).catch(() => {});
      void update(ref(db, `rooms/${roomId}/${role}`), {
        connected: true,
        lastSeen: serverTimestamp(),
      }).catch(() => {});
    };
    onValue(infoConnectedRef, onInfoConnected);
    this.presenceUnsub = () => off(infoConnectedRef, 'value', onInfoConnected);
  }

  private cleanupPresence(): void {
    if (this.presenceUnsub) {
      this.presenceUnsub();
      this.presenceUnsub = null;
    }
  }

  private startHeartbeat(db: Database, roomId: string): void {
    if (this.heartbeatTimer !== null) window.clearInterval(this.heartbeatTimer);
    this.heartbeatTimer = window.setInterval(() => {
      if (!this.role || this.phase === 'closed' || (typeof document !== 'undefined' && document.hidden)) return;
      void update(ref(db, `rooms/${roomId}/${this.role}`), {
        connected: true,
        lastSeen: serverTimestamp(),
      }).catch(() => {});
    }, 12000);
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
    if (this.disconnectDebounceTimer !== null) {
      window.clearTimeout(this.disconnectDebounceTimer);
      this.disconnectDebounceTimer = null;
    }
  }

  private resetPeerOnly(): void {
    this.peerGen += 1;
    if (this.disconnectDebounceTimer !== null) {
      window.clearTimeout(this.disconnectDebounceTimer);
      this.disconnectDebounceTimer = null;
    }
    this.signalingUnsubs.forEach((u) => u());
    this.signalingUnsubs = [];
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
    this.makingOffer = false;
    this.pendingIceCandidates = [];
    this.dataChannelOpen = false;
  }

  private cleanupPeer(): void {
    this.offerGen += 1;
    this.queuedOffer = null;
    this.processingOffer = false;
    if (this.offerUnsub) {
      this.offerUnsub();
      this.offerUnsub = null;
    }
    this.resetPeerOnly();
  }

  public destroy(): void {
    void this.leaveRoom(false);
  }
}
