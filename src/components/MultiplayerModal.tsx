import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  Globe,
  Keyboard,
  Link2,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Shield,
  Swords,
  Users,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { ARENA_LIST, ARENAS, FIGHTER_LIST, FIGHTERS } from '../game/data';
import { OnlineSessionSnapshot } from '../game/multiplayer/onlineSession';
import {
  copyTextSafely,
  isValidRoomId,
  sanitizePlayerName,
  sanitizeRoomId,
} from '../game/multiplayer/validation';
import { ArenaId, FighterId, OnlineMatchType } from '../game/types';
import { WarriorPortrait } from './WarriorPortrait';

export type MultiplayerView = 'hub' | 'online_menu' | 'local_setup' | 'create' | 'join' | 'lobby';

interface MultiplayerModalProps {
  initialView?: MultiplayerView;
  initialRoomCode?: string;
  defaultPlayerName: string;
  defaultFighter: FighterId;
  defaultArena: ArenaId;
  online: OnlineSessionSnapshot;
  isConfigured: boolean;
  onBack: () => void;
  onStartLocalMatch: (options: {
    p1Name: string;
    p2Name: string;
    p1Fighter: FighterId;
    p2Fighter: FighterId;
    arenaId: ArenaId;
    friendlyMatch: boolean;
  }) => void;
  onCreateRoom: (options: {
    playerName: string;
    fighterId: FighterId;
    arenaId: ArenaId;
    matchType: OnlineMatchType;
  }) => Promise<boolean>;
  onJoinRoom: (options: {
    roomId: string;
    playerName: string;
    fighterId: FighterId;
  }) => Promise<boolean>;
  onUpdateLocalPlayer: (patch: {
    name?: string;
    fighterId?: FighterId;
    ready?: boolean;
  }) => Promise<void>;
  onUpdateRoomSettings: (patch: {
    arenaId?: ArenaId;
    matchType?: OnlineMatchType;
  }) => Promise<void>;
  onStartOnlineMatch: () => Promise<void>;
  onCloseRoom: () => Promise<void>;
  onLeaveRoom: () => Promise<void>;
}

const PHASE_LABEL: Record<string, string> = {
  idle: 'Ready',
  unconfigured: 'Firebase Setup Required',
  creating: 'Creating Room...',
  joining: 'Joining Room...',
  waiting_peer: 'Waiting for Player 2...',
  signaling: 'Exchanging WebRTC Signals...',
  connecting: 'Connecting Peer-to-Peer...',
  connected: 'Connected (WebRTC P2P)',
  reconnecting: 'Reconnecting...',
  disconnected: 'Disconnected',
  closed: 'Room Closed',
  error: 'Connection Error',
};

export function MultiplayerModal({
  initialView = 'hub',
  initialRoomCode = '',
  defaultPlayerName,
  defaultFighter,
  defaultArena,
  online,
  isConfigured,
  onBack,
  onStartLocalMatch,
  onCreateRoom,
  onJoinRoom,
  onUpdateLocalPlayer,
  onUpdateRoomSettings,
  onStartOnlineMatch,
  onCloseRoom,
  onLeaveRoom,
}: MultiplayerModalProps) {
  const [view, setView] = useState<MultiplayerView>(
    online.room ? 'lobby' : initialRoomCode ? 'join' : initialView
  );

  // Local 2P state
  const [p1Name, setP1Name] = useState(defaultPlayerName || 'Player 1');
  const [p2Name, setP2Name] = useState('Player 2');
  const [p1Fighter, setP1Fighter] = useState<FighterId>(defaultFighter);
  const [p2Fighter, setP2Fighter] = useState<FighterId>(
    defaultFighter === 'draven' ? 'kaelen' : 'draven'
  );
  const [localArena, setLocalArena] = useState<ArenaId>(defaultArena);
  const [localFriendly, setLocalFriendly] = useState(false);

  // Online state
  const [onlineName, setOnlineName] = useState(defaultPlayerName || 'Shadow Warrior');
  const [onlineFighter, setOnlineFighter] = useState<FighterId>(defaultFighter);
  const [onlineArena, setOnlineArena] = useState<ArenaId>(defaultArena);
  const [onlineMatchType, setOnlineMatchType] = useState<OnlineMatchType>('online_1v1');
  const [joinCode, setJoinCode] = useState(sanitizeRoomId(initialRoomCode));
  const [copied, setCopied] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (online.room && view !== 'lobby') {
      setView('lobby');
    }
  }, [online.room, view]);

  const handleCopyInvite = async () => {
    if (!online.inviteUrl) return;
    const ok = await copyTextSafely(online.inviteUrl);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCopyRoomCode = async () => {
    if (!online.room?.roomId) return;
    const ok = await copyTextSafely(online.room.roomId);
    if (ok) {
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleCreate = async () => {
    setLocalError(null);
    setBusy(true);
    const ok = await onCreateRoom({
      playerName: sanitizePlayerName(onlineName, 'Player 1'),
      fighterId: onlineFighter,
      arenaId: onlineArena,
      matchType: onlineMatchType,
    });
    setBusy(false);
    if (ok) setView('lobby');
  };

  const handleJoin = async () => {
    setLocalError(null);
    const clean = sanitizeRoomId(joinCode);
    if (!isValidRoomId(clean)) {
      setLocalError('Enter a valid 6-character room ID (letters A-Z except I/O, digits 2-9).');
      return;
    }
    setBusy(true);
    const ok = await onJoinRoom({
      roomId: clean,
      playerName: sanitizePlayerName(onlineName, 'Player 2'),
      fighterId: onlineFighter,
    });
    setBusy(false);
    if (ok) setView('lobby');
  };

  const room = online.room;
  const isHost = online.role === 'host';
  const myPlayer = room ? (isHost ? room.host : room.guest) : null;
  const bothReady = Boolean(room?.host?.ready && room?.guest?.ready);
  const canHostStart = Boolean(
    isHost && room?.guest && room.guest.connected && bothReady && online.dataChannelOpen
  );

  const cfg = online.configStatus;
  const setupBadgeText =
    cfg.status === 'ready'
      ? online.authUid
        ? 'Configured · Auth Ready'
        : 'Configured · Ready'
      : cfg.status === 'invalid'
      ? `Invalid Config (${cfg.invalidKeys.length})`
      : `Setup Needed (${cfg.missingKeys.length}/5)`;

  const renderStatusIndicator = () => {
    const isReady = cfg.status === 'ready';
    const hasInvalid = cfg.status === 'invalid';
    return (
      <div
        className={`rounded-sm border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs ${
          isReady
            ? 'border-[#3e9c85]/45 bg-[#0e201b]/75 text-[#aef0de]'
            : hasInvalid
            ? 'border-[#ff6e5e]/45 bg-[#2a1111]/80 text-[#ffc0b8]'
            : 'border-[#e07a3f]/45 bg-[#1d100a]/85 text-[#ffd8a8]'
        }`}
      >
        <div className="flex items-center gap-2 font-semibold">
          {isReady ? (
            <CheckCircle2 className="w-4 h-4 text-[#7ae6cb] shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-[#f2a65a] shrink-0" />
          )}
          <span>Firebase Status: {setupBadgeText}</span>
        </div>
        <span className="text-[11px] opacity-80">
          {isReady
            ? online.authUid
              ? 'Anonymous Auth session active · RTDB + WebRTC ready'
              : 'All 5 keys validated · Auth connects on Create/Join'
            : cfg.summary}
        </span>
      </div>
    );
  };

  const renderSetupNotice = () => (
    <div className="rounded-sm border border-[#e07a3f]/45 bg-[#1d100a]/85 p-4 text-left space-y-3">
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="w-5 h-5 text-[#f2a65a] shrink-0 mt-0.5" />
        <div>
          <h3 className="font-display text-sm font-bold tracking-wider text-[#ffd8a8] uppercase">
            {cfg.status === 'invalid'
              ? 'Firebase Configuration Invalid'
              : 'Firebase Realtime Database Setup Required'}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#e8e1d5]/85">
            Online room creation and WebRTC signaling require a real Firebase project with{' '}
            <strong className="text-[#ffd8a8]">Anonymous Authentication</strong> and{' '}
            <strong className="text-[#ffd8a8]">Realtime Database</strong> enabled. No fake rooms
            or simulated opponents are used. Local 2-Player mode works right now with no setup.
          </p>
        </div>
      </div>

      {/* Exact 5-key validation checklist */}
      <div className="rounded border border-white/10 bg-black/55 divide-y divide-white/5 overflow-hidden">
        {cfg.fields.map((field) => {
          const ok = field.state === 'ok';
          const invalid = field.state === 'invalid';
          return (
            <div
              key={field.key}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 px-3 py-2 text-[11px]"
            >
              <div className="flex items-center gap-2 min-w-0">
                {ok ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#7ae6cb] shrink-0" />
                ) : invalid ? (
                  <XCircle className="w-3.5 h-3.5 text-[#ff7b6b] shrink-0" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-[#f2a65a] shrink-0" />
                )}
                <code className="font-mono text-[#f2cf84] truncate">{field.key}</code>
              </div>
              <span
                className={`font-semibold sm:text-right shrink-0 ${
                  ok ? 'text-[#7ae6cb]' : invalid ? 'text-[#ff9c90]' : 'text-[#ffd092]'
                }`}
              >
                {ok ? 'Set' : invalid ? `Invalid: ${field.reason}` : 'Missing'}
              </span>
            </div>
          );
        })}
      </div>

      <ol className="text-[11px] leading-relaxed text-[#e6dfd2]/80 space-y-1 list-decimal list-inside">
        <li>Create a Firebase project and register a Web App to get the five values above.</li>
        <li>Enable <strong className="text-[#f2cf84]">Authentication → Sign-in method → Anonymous</strong>.</li>
        <li>Create a <strong className="text-[#f2cf84]">Realtime Database</strong> and publish the included <code className="text-[#f2cf84]">database.rules.json</code> rules.</li>
        <li>Add the five <code className="text-[#f2cf84]">VITE_FIREBASE_*</code> variables to <code className="text-[#f2cf84]">.env</code> or Vercel Environment Variables and redeploy.</li>
      </ol>
      <p className="text-[11px] text-[#e6dfd2]/70">
        See <code className="text-[#f2cf84]">FIREBASE_SETUP.md</code> in the project root for the complete step-by-step guide.
      </p>
    </div>
  );

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/82 backdrop-blur-md p-3 sm:p-5 overflow-y-auto">
      <div className="game-panel relative my-auto w-full max-w-4xl rounded-sm border border-[#d4a24c]/45 bg-[#09080c]/95 shadow-[0_24px_80px_rgba(0,0,0,0.92)] overflow-hidden">
        {/* Top ornamental bar */}
        <div className="flex items-center justify-between border-b border-[#d4a24c]/25 bg-gradient-to-r from-[#181114] via-[#0e0c12] to-[#181114] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[#f2cf84]" />
            <div>
              <h2 className="font-display text-lg sm:text-xl font-extrabold uppercase tracking-[0.14em] text-[#faf4e8]">
                {view === 'hub' && 'Multiplayer'}
                {view === 'online_menu' && 'Online Multiplayer'}
                {view === 'local_setup' && 'Local 2 Player'}
                {view === 'create' && 'Create Private Room'}
                {view === 'join' && 'Join Room'}
                {view === 'lobby' && `Room ${room?.roomId ?? ''}`}
              </h2>
              <p className="text-[11px] tracking-[0.12em] text-[#f2cf84]/75 uppercase">
                Shadow Legends · Best of 3 Duel
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (view === 'lobby') {
                void onLeaveRoom();
                setView('hub');
              } else if (view !== 'hub') {
                setLocalError(null);
                setView('hub');
              } else {
                onBack();
              }
            }}
            className="inline-flex items-center gap-1.5 rounded border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#f3eee3]/85 hover:border-[#f2cf84]/60 hover:text-[#f2cf84] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            {view === 'hub' ? 'Back to Menu' : 'Back'}
          </button>
        </div>

        <div className="p-5 sm:p-6 max-h-[82vh] overflow-y-auto">
          {/* 1. MULTIPLAYER HUB */}
          {view === 'hub' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setLocalError(null);
                    setView('online_menu');
                  }}
                  className="group rounded-sm border border-[#48beff]/40 bg-gradient-to-br from-[#0e1b26] to-[#09080c] p-5 text-left hover:border-[#7ce6ff] transition-all"
                >
                  <div className="flex items-center justify-between">
                    <Globe className="w-6 h-6 text-[#7ce6ff]" />
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm border ${
                        isConfigured
                          ? 'border-[#3e9c85]/60 text-[#7ae6cb] bg-[#3e9c85]/15'
                          : cfg.status === 'invalid'
                          ? 'border-[#ff6e5e]/60 text-[#ffaea4] bg-[#ff6e5e]/15'
                          : 'border-[#e07a3f]/60 text-[#ffd092] bg-[#e07a3f]/15'
                      }`}
                    >
                      {isConfigured
                        ? 'RTDB + WebRTC'
                        : cfg.status === 'invalid'
                        ? 'Invalid Config'
                        : `Setup (${cfg.missingKeys.length}/5)`}
                    </span>
                  </div>
                  <div className="mt-3 font-display text-lg font-extrabold tracking-wider text-[#faf4e8] uppercase">
                    Online Multiplayer
                  </div>
                  <p className="mt-1 text-xs text-[#e6dfd2]/72">
                    Play 1v1 with a friend across devices using a private room code and WebRTC DataChannels.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setLocalError(null);
                    setView('local_setup');
                  }}
                  className="group rounded-sm border border-[#d4a24c]/50 bg-gradient-to-br from-[#23190f] to-[#09080c] p-5 text-left hover:border-[#f2cf84] transition-all"
                >
                  <div className="flex items-center justify-between">
                    <Keyboard className="w-6 h-6 text-[#f2cf84]" />
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-sm border border-[#3e9c85]/60 text-[#7ae6cb] bg-[#3e9c85]/15">
                      Ready Now
                    </span>
                  </div>
                  <div className="mt-3 font-display text-lg font-extrabold tracking-wider text-[#faf4e8] uppercase">
                    Local 2 Player
                  </div>
                  <p className="mt-1 text-xs text-[#e6dfd2]/72">
                    Duel side-by-side on one computer keyboard or split touch controls on mobile/tablet.
                  </p>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setLocalError(null);
                    setView('create');
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-sm border border-[#d4a24c]/45 bg-[#d4a24c]/12 px-4 py-3 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#f2cf84] hover:bg-[#d4a24c]/22 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Create Room
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLocalError(null);
                    setView('join');
                  }}
                  className="inline-flex items-center justify-center gap-2 rounded-sm border border-[#7ce6ff]/40 bg-[#102430]/70 px-4 py-3 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#9deaff] hover:bg-[#163344] transition-colors"
                >
                  <Link2 className="w-4 h-4" />
                  Join Room
                </button>
                <button
                  type="button"
                  onClick={onBack}
                  className="inline-flex items-center justify-center gap-2 rounded-sm border border-white/15 bg-white/5 px-4 py-3 font-display text-xs font-bold uppercase tracking-[0.14em] text-[#e6dfd2]/85 hover:bg-white/10 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back to Menu
                </button>
              </div>
            </div>
          )}

          {/* 2. ONLINE MENU */}
          {view === 'online_menu' && (
            <div className="space-y-4">
              {isConfigured ? renderStatusIndicator() : renderSetupNotice()}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setLocalError(null);
                    setView('create');
                  }}
                  className="rounded-sm border border-[#d4a24c]/45 bg-[#17120e] p-5 text-left hover:border-[#f2cf84] transition-colors"
                >
                  <Plus className="w-5 h-5 text-[#f2cf84]" />
                  <div className="mt-2 font-display text-base font-extrabold uppercase tracking-wider text-[#faf4e8]">
                    Create Room
                  </div>
                  <p className="mt-1 text-xs text-[#e6dfd2]/70">
                    Generate a unique 6-character room code and shareable invitation link.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLocalError(null);
                    setView('join');
                  }}
                  className="rounded-sm border border-[#48beff]/40 bg-[#0d1922] p-5 text-left hover:border-[#7ce6ff] transition-colors"
                >
                  <Link2 className="w-5 h-5 text-[#7ce6ff]" />
                  <div className="mt-2 font-display text-base font-extrabold uppercase tracking-wider text-[#faf4e8]">
                    Join Room
                  </div>
                  <p className="mt-1 text-xs text-[#e6dfd2]/70">
                    Enter your friend&apos;s room code or open their invitation link to connect directly.
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* 3. LOCAL 2-PLAYER CHARACTER & ARENA SELECT */}
          {view === 'local_setup' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Player 1 Selection */}
                <div className="rounded-sm border border-[#48beff]/40 bg-[#0b131b]/80 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs font-extrabold uppercase tracking-[0.2em] text-[#7ce6ff]">
                      Player 1
                    </span>
                    <input
                      type="text"
                      maxLength={18}
                      value={p1Name}
                      onChange={(e) => setP1Name(e.target.value)}
                      placeholder="Player 1"
                      className="w-40 rounded border border-white/15 bg-black/60 px-2.5 py-1 text-xs text-[#faf4e8] focus:border-[#7ce6ff] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {FIGHTER_LIST.map((f) => {
                      const active = p1Fighter === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setP1Fighter(f.id)}
                          className={`rounded-sm border p-1.5 text-center transition-all ${
                            active
                              ? 'border-[#7ce6ff] bg-[#133246]/80 shadow-[0_0_16px_rgba(72,190,255,0.3)]'
                              : 'border-white/10 bg-black/45 hover:border-white/30'
                          }`}
                        >
                          <WarriorPortrait fighterId={f.id} size={44} className="mx-auto" />
                          <div className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#faf4e8] truncate">
                            {f.name}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <div className="rounded border border-white/10 bg-black/45 px-2.5 py-2 text-[10px] text-[#cfefff]/85 leading-relaxed">
                    <strong className="text-[#7ce6ff]">Controls:</strong> A/D Move · W Jump · S Crouch · J Light · K Heavy · L Special · Space Block
                  </div>
                </div>

                {/* Player 2 Selection */}
                <div className="rounded-sm border border-[#e05a4a]/40 bg-[#1a0d0e]/80 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xs font-extrabold uppercase tracking-[0.2em] text-[#ff8b78]">
                      Player 2
                    </span>
                    <input
                      type="text"
                      maxLength={18}
                      value={p2Name}
                      onChange={(e) => setP2Name(e.target.value)}
                      placeholder="Player 2"
                      className="w-40 rounded border border-white/15 bg-black/60 px-2.5 py-1 text-xs text-[#faf4e8] focus:border-[#ff8b78] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {FIGHTER_LIST.map((f) => {
                      const active = p2Fighter === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setP2Fighter(f.id)}
                          className={`rounded-sm border p-1.5 text-center transition-all ${
                            active
                              ? 'border-[#ff8b78] bg-[#461616]/80 shadow-[0_0_16px_rgba(224,90,74,0.3)]'
                              : 'border-white/10 bg-black/45 hover:border-white/30'
                          }`}
                        >
                          <WarriorPortrait fighterId={f.id} size={44} className="mx-auto -scale-x-100" />
                          <div className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#faf4e8] truncate">
                            {f.name}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <div className="rounded border border-white/10 bg-black/45 px-2.5 py-2 text-[10px] text-[#ffd7cf]/85 leading-relaxed">
                    <strong className="text-[#ff8b78]">Controls:</strong> Arrows Move/Jump/Crouch · Num 1 Light · Num 2 Heavy · Num 3 Special · Num 0 Block
                  </div>
                </div>
              </div>

              {/* Arena + Mode */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#f2cf84] mb-1.5">
                    Battle Arena
                  </label>
                  <select
                    value={localArena}
                    onChange={(e) => setLocalArena(e.target.value as ArenaId)}
                    className="w-full rounded border border-[#d4a24c]/35 bg-black/75 px-3 py-2 text-xs text-[#faf4e8] focus:border-[#f2cf84] focus:outline-none"
                  >
                    {ARENA_LIST.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#f2cf84] mb-1.5">
                    Match Style
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setLocalFriendly(false)}
                      className={`rounded border px-2 py-2 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                        !localFriendly
                          ? 'border-[#f2cf84] bg-[#d4a24c] text-[#0a090c]'
                          : 'border-white/15 bg-black/50 text-[#e6dfd2]/80'
                      }`}
                    >
                      Local 1v1
                    </button>
                    <button
                      type="button"
                      onClick={() => setLocalFriendly(true)}
                      className={`rounded border px-2 py-2 text-[11px] font-bold uppercase tracking-wider transition-colors ${
                        localFriendly
                          ? 'border-[#7ae6cb] bg-[#3e9c85] text-[#0a090c]'
                          : 'border-white/15 bg-black/50 text-[#e6dfd2]/80'
                      }`}
                    >
                      Friendly
                    </button>
                  </div>
                </div>
              </div>

              <p className="text-[11px] text-[#e6dfd2]/65">
                Balanced PvP rules: both warriors fight at fair base stats (Best of 3 rounds). Single-player progress is never modified.
              </p>

              <button
                type="button"
                onClick={() =>
                  onStartLocalMatch({
                    p1Name: sanitizePlayerName(p1Name, 'Player 1'),
                    p2Name: sanitizePlayerName(p2Name, 'Player 2'),
                    p1Fighter,
                    p2Fighter,
                    arenaId: localArena,
                    friendlyMatch: localFriendly,
                  })
                }
                className="btn-gold-sheen w-full inline-flex items-center justify-center gap-2 rounded-sm bg-[#d4a24c] px-6 py-3.5 font-display text-sm font-extrabold uppercase tracking-[0.18em] text-[#0a090c] hover:bg-[#f2cf84] transition-colors"
              >
                <Swords className="w-4 h-4" />
                Start {localFriendly ? 'Friendly' : 'Local 1v1'} Match
              </button>
            </div>
          )}

          {/* 4. CREATE ROOM */}
          {view === 'create' && (
            <div className="space-y-4">
              {isConfigured ? renderStatusIndicator() : renderSetupNotice()}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#f2cf84] mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    maxLength={18}
                    value={onlineName}
                    onChange={(e) => setOnlineName(e.target.value)}
                    className="w-full rounded border border-white/15 bg-black/65 px-3 py-2 text-sm text-[#faf4e8] focus:border-[#f2cf84] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#f2cf84] mb-1">
                    Arena
                  </label>
                  <select
                    value={onlineArena}
                    onChange={(e) => setOnlineArena(e.target.value as ArenaId)}
                    className="w-full rounded border border-white/15 bg-black/65 px-3 py-2 text-sm text-[#faf4e8] focus:border-[#f2cf84] focus:outline-none"
                  >
                    {ARENA_LIST.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#f2cf84] mb-1.5">
                  Match Type
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setOnlineMatchType('online_1v1')}
                    className={`rounded border px-3 py-2 text-xs font-bold uppercase tracking-wider ${
                      onlineMatchType === 'online_1v1'
                        ? 'border-[#f2cf84] bg-[#d4a24c] text-[#0a090c]'
                        : 'border-white/15 bg-black/50 text-[#e6dfd2]/80'
                    }`}
                  >
                    Online 1v1 (Best of 3)
                  </button>
                  <button
                    type="button"
                    onClick={() => setOnlineMatchType('friendly')}
                    className={`rounded border px-3 py-2 text-xs font-bold uppercase tracking-wider ${
                      onlineMatchType === 'friendly'
                        ? 'border-[#7ae6cb] bg-[#3e9c85] text-[#0a090c]'
                        : 'border-white/15 bg-black/50 text-[#e6dfd2]/80'
                    }`}
                  >
                    Friendly Match
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#f2cf84] mb-1.5">
                  Choose Your Warrior
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {FIGHTER_LIST.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setOnlineFighter(f.id)}
                      className={`rounded-sm border p-1.5 text-center transition-all ${
                        onlineFighter === f.id
                          ? 'border-[#f2cf84] bg-[#2a1f12]'
                          : 'border-white/10 bg-black/45 hover:border-white/30'
                      }`}
                    >
                      <WarriorPortrait fighterId={f.id} size={42} className="mx-auto" />
                      <div className="mt-1 text-[10px] font-bold text-[#faf4e8] truncate">
                        {f.name}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {busy && online.statusMessage && (
                <p className="rounded border border-[#48beff]/40 bg-[#0d1f2b]/85 px-3 py-2 text-xs text-[#b5ebff] flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  <span>{online.statusMessage}</span>
                </p>
              )}

              {(localError || online.error) && (
                <p className="rounded border border-[#ff6e5e]/45 bg-[#2a1111]/85 px-3 py-2 text-xs text-[#ffb4ab]">
                  {localError ?? online.error}
                </p>
              )}

              <button
                type="button"
                disabled={!isConfigured || busy}
                onClick={handleCreate}
                className="btn-gold-sheen w-full inline-flex items-center justify-center gap-2 rounded-sm bg-[#d4a24c] px-5 py-3 font-display text-sm font-extrabold uppercase tracking-[0.16em] text-[#0a090c] disabled:opacity-45 disabled:cursor-not-allowed"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                {busy ? 'Creating Room...' : 'Create Private Room'}
              </button>
            </div>
          )}

          {/* 5. JOIN ROOM */}
          {view === 'join' && (
            <div className="space-y-4">
              {isConfigured ? renderStatusIndicator() : renderSetupNotice()}
              {initialRoomCode && (
                <div className="rounded-sm border border-[#7ce6ff]/45 bg-[#0e2230]/80 px-3.5 py-2.5 text-xs text-[#c8f3ff] flex items-center gap-2">
                  <Link2 className="w-4 h-4 text-[#7ce6ff] shrink-0" />
                  <span>
                    Invitation link detected for room <strong className="font-mono tracking-widest text-[#f2cf84]">{sanitizeRoomId(initialRoomCode)}</strong>. Choose your warrior and click Join Room.
                  </span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#7ce6ff] mb-1">
                    Room ID (6 characters)
                  </label>
                  <input
                    type="text"
                    maxLength={6}
                    value={joinCode}
                    onChange={(e) => setJoinCode(sanitizeRoomId(e.target.value))}
                    placeholder="e.g. K7M4P9"
                    className="w-full rounded border border-[#7ce6ff]/45 bg-black/70 px-3 py-2 font-mono text-base font-bold tracking-[0.28em] uppercase text-[#faf4e8] focus:border-[#7ce6ff] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#f2cf84] mb-1">
                    Your Name
                  </label>
                  <input
                    type="text"
                    maxLength={18}
                    value={onlineName}
                    onChange={(e) => setOnlineName(e.target.value)}
                    className="w-full rounded border border-white/15 bg-black/65 px-3 py-2 text-sm text-[#faf4e8] focus:border-[#f2cf84] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#f2cf84] mb-1.5">
                  Choose Your Warrior
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {FIGHTER_LIST.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setOnlineFighter(f.id)}
                      className={`rounded-sm border p-1.5 text-center transition-all ${
                        onlineFighter === f.id
                          ? 'border-[#7ce6ff] bg-[#122938]'
                          : 'border-white/10 bg-black/45 hover:border-white/30'
                      }`}
                    >
                      <WarriorPortrait fighterId={f.id} size={42} className="mx-auto" />
                      <div className="mt-1 text-[10px] font-bold text-[#faf4e8] truncate">
                        {f.name}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {busy && online.statusMessage && (
                <p className="rounded border border-[#48beff]/40 bg-[#0d1f2b]/85 px-3 py-2 text-xs text-[#b5ebff] flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  <span>{online.statusMessage}</span>
                </p>
              )}

              {(localError || online.error) && (
                <p className="rounded border border-[#ff6e5e]/45 bg-[#2a1111]/85 px-3 py-2 text-xs text-[#ffb4ab]">
                  {localError ?? online.error}
                </p>
              )}

              <button
                type="button"
                disabled={!isConfigured || busy}
                onClick={handleJoin}
                className="w-full inline-flex items-center justify-center gap-2 rounded-sm border border-[#7ce6ff]/70 bg-[#1a506e] px-5 py-3 font-display text-sm font-extrabold uppercase tracking-[0.16em] text-[#faf4e8] hover:bg-[#22678d] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
              >
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Link2 className="w-4 h-4" />}
                {busy ? 'Joining Room...' : 'Join Room'}
              </button>
            </div>
          )}

          {/* 6. LIVE ONLINE LOBBY */}
          {view === 'lobby' && !room && (
            <div className="space-y-4 py-6 text-center">
              <WifiOff className="mx-auto w-9 h-9 text-[#ff8b78]" />
              <div className="font-display text-lg font-extrabold uppercase tracking-wider text-[#faf4e8]">
                {PHASE_LABEL[online.phase] ?? 'Room Closed'}
              </div>
              <p className="text-xs text-[#e6dfd2]/75 max-w-md mx-auto">
                {online.error ?? 'This room is no longer active. Create a new room or join another code.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setLocalError(null);
                  setView('online_menu');
                }}
                className="inline-flex items-center gap-2 rounded-sm border border-[#d4a24c]/50 bg-[#d4a24c]/15 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#f2cf84] hover:bg-[#d4a24c]/25 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Online Menu
              </button>
            </div>
          )}

          {view === 'lobby' && room && (
            <div className="space-y-4">
              {/* Status + Room Code + Copy Invite */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-sm border border-[#d4a24c]/35 bg-black/55 p-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
                    {online.dataChannelOpen ? (
                      <Wifi className="w-4 h-4 text-[#7ae6cb]" />
                    ) : online.phase === 'reconnecting' ? (
                      <RefreshCw className="w-4 h-4 text-[#f2cf84] animate-spin" />
                    ) : (
                      <WifiOff className="w-4 h-4 text-[#ffd092]" />
                    )}
                    <span className="text-[#f3eee3]">
                      {PHASE_LABEL[online.phase] ?? online.phase}
                    </span>
                    {online.pingMs !== null && (
                      <span className="text-[#7ae6cb] tabular-nums">({online.pingMs} ms)</span>
                    )}
                    <span className="text-[10px] font-semibold text-[#e6dfd2]/55 uppercase tracking-wider">
                      · {online.turnConfigured ? 'STUN + TURN' : 'STUN'}
                    </span>
                  </div>
                  <div className="mt-1 font-mono text-xl font-extrabold tracking-[0.28em] text-[#f2cf84]">
                    {room.roomId}
                  </div>
                  {online.statusMessage && (
                    <div className="mt-0.5 text-[11px] text-[#e6dfd2]/75">
                      {online.statusMessage}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyRoomCode}
                    className="inline-flex items-center gap-1.5 rounded border border-[#d4a24c]/50 bg-[#1f180e] px-3 py-2 text-xs font-bold uppercase tracking-wider text-[#f2cf84] hover:bg-[#2d2213] transition-colors whitespace-nowrap"
                  >
                    {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedCode ? 'Code Copied' : 'Copy Room Code'}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyInvite}
                    className="inline-flex items-center gap-1.5 rounded border border-[#7ce6ff]/50 bg-[#102838] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-[#9deaff] hover:bg-[#17394f] transition-colors whitespace-nowrap"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                    {copied ? 'Link Copied' : 'Copy Invitation Link'}
                  </button>
                  {isHost ? (
                    <button
                      type="button"
                      onClick={() => void onCloseRoom().then(() => setView('hub'))}
                      className="inline-flex items-center gap-1.5 rounded border border-[#ff6e5e]/50 bg-[#2d1212] px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-[#ff9f94] hover:bg-[#411a1a] transition-colors"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Close Room
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void onLeaveRoom().then(() => setView('hub'))}
                      className="inline-flex items-center gap-1.5 rounded border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-[#e6dfd2] hover:bg-white/10 transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Leave Room
                    </button>
                  )}
                </div>
              </div>

              {/* Players Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Host Card */}
                <div className="rounded-sm border border-[#48beff]/40 bg-[#0b131b]/85 p-4 flex items-center gap-3">
                  <WarriorPortrait fighterId={room.host.fighterId} size={62} />
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#7ce6ff]">
                      Player 1 (Host)
                    </div>
                    <div className="font-display text-base font-extrabold text-[#faf4e8] truncate">
                      {room.host.name}
                    </div>
                    <div className="text-xs text-[#e6dfd2]/70">
                      {FIGHTERS[room.host.fighterId]?.name ?? room.host.fighterId}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[11px] font-bold uppercase">
                      <span className={room.host.connected ? 'text-[#7ae6cb]' : 'text-[#ff8b78]'}>
                        {room.host.connected ? 'Online' : 'Offline'}
                      </span>
                      <span>·</span>
                      <span className={room.host.ready ? 'text-[#f2cf84]' : 'text-white/45'}>
                        {room.host.ready ? 'Ready' : 'Not Ready'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Guest Card */}
                <div className="rounded-sm border border-[#e05a4a]/40 bg-[#1a0d0e]/85 p-4 flex items-center gap-3">
                  {room.guest ? (
                    <>
                      <WarriorPortrait
                        fighterId={room.guest.fighterId}
                        size={62}
                        className="-scale-x-100"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#ff8b78]">
                          Player 2 (Guest)
                        </div>
                        <div className="font-display text-base font-extrabold text-[#faf4e8] truncate">
                          {room.guest.name}
                        </div>
                        <div className="text-xs text-[#e6dfd2]/70">
                          {FIGHTERS[room.guest.fighterId]?.name ?? room.guest.fighterId}
                        </div>
                        <div className="mt-1 flex items-center gap-2 text-[11px] font-bold uppercase">
                          <span className={room.guest.connected ? 'text-[#7ae6cb]' : 'text-[#ff8b78]'}>
                            {room.guest.connected ? 'Online' : 'Reconnecting'}
                          </span>
                          <span>·</span>
                          <span className={room.guest.ready ? 'text-[#f2cf84]' : 'text-white/45'}>
                            {room.guest.ready ? 'Ready' : 'Not Ready'}
                          </span>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex w-full flex-col items-center justify-center py-3 text-center">
                      <Loader2 className="w-5 h-5 text-[#f2cf84] animate-spin" />
                      <p className="mt-2 text-xs font-semibold text-[#e6dfd2]/80">
                        Waiting for Player 2 to open the invitation link...
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Fighter switcher + Host arena/mode controls */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#f2cf84] mb-1">
                    Switch Your Warrior
                  </label>
                  <div className="grid grid-cols-6 gap-1.5">
                    {FIGHTER_LIST.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => void onUpdateLocalPlayer({ fighterId: f.id, ready: false })}
                        className={`rounded border p-1 ${
                          myPlayer?.fighterId === f.id
                            ? 'border-[#f2cf84] bg-[#2a1f12]'
                            : 'border-white/10 bg-black/45'
                        }`}
                        title={f.name}
                      >
                        <WarriorPortrait fighterId={f.id} size={32} className="mx-auto" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#f2cf84] mb-1">
                      Arena
                    </label>
                    {isHost ? (
                      <select
                        value={room.arenaId}
                        onChange={(e) =>
                          void onUpdateRoomSettings({ arenaId: e.target.value as ArenaId })
                        }
                        className="w-full rounded border border-white/15 bg-black/70 px-2 py-2 text-xs text-[#faf4e8]"
                      >
                        {ARENA_LIST.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <div className="rounded border border-white/10 bg-black/50 px-2.5 py-2 text-xs text-[#e6dfd2]">
                        {ARENAS[room.arenaId]?.name ?? room.arenaId}
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-[0.18em] text-[#f2cf84] mb-1">
                      Mode
                    </label>
                    {isHost ? (
                      <select
                        value={room.matchType}
                        onChange={(e) =>
                          void onUpdateRoomSettings({
                            matchType: e.target.value as OnlineMatchType,
                          })
                        }
                        className="w-full rounded border border-white/15 bg-black/70 px-2 py-2 text-xs text-[#faf4e8]"
                      >
                        <option value="online_1v1">Online 1v1</option>
                        <option value="friendly">Friendly Match</option>
                      </select>
                    ) : (
                      <div className="rounded border border-white/10 bg-black/50 px-2.5 py-2 text-xs text-[#e6dfd2]">
                        {room.matchType === 'friendly' ? 'Friendly Match' : 'Online 1v1'}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {online.error && (
                <p className="rounded border border-[#ff6e5e]/45 bg-[#2a1111]/85 px-3 py-2 text-xs text-[#ffb4ab]">
                  {online.error}
                </p>
              )}

              {/* Ready + Host Start Actions */}
              <div className="space-y-2">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={() => void onUpdateLocalPlayer({ ready: !myPlayer?.ready })}
                    className={`flex-1 inline-flex items-center justify-center gap-2 rounded-sm border px-5 py-3 font-display text-sm font-extrabold uppercase tracking-[0.16em] transition-colors ${
                      myPlayer?.ready
                        ? 'border-[#7ae6cb] bg-[#3e9c85] text-[#0a090c]'
                        : 'border-[#f2cf84]/70 bg-[#2b2012] text-[#f2cf84] hover:bg-[#3a2b17]'
                    }`}
                  >
                    <Shield className="w-4 h-4" />
                    {myPlayer?.ready ? 'Ready!' : 'Mark Ready'}
                  </button>

                  {isHost && (
                    <button
                      type="button"
                      disabled={!canHostStart}
                      onClick={() => void onStartOnlineMatch()}
                      className="btn-gold-sheen flex-1 inline-flex items-center justify-center gap-2 rounded-sm bg-[#d4a24c] px-5 py-3 font-display text-sm font-extrabold uppercase tracking-[0.16em] text-[#0a090c] disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Swords className="w-4 h-4" />
                      Start Match
                    </button>
                  )}
                </div>
                {isHost && !canHostStart && (
                  <p className="text-center text-[11px] text-[#e6dfd2]/65">
                    {!room.guest
                      ? 'Waiting for Player 2 to join the room.'
                      : !room.guest.connected
                      ? 'Waiting for Player 2 to reconnect...'
                      : !online.dataChannelOpen
                      ? 'Waiting for direct peer-to-peer WebRTC link to open...'
                      : 'Both players must mark Ready before starting the match.'}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
