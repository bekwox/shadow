const ROOM_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const ROOM_ID_LENGTH = 6;
export const ROOM_ID_REGEX = /^[A-HJ-NP-Z2-9]{6}$/;

export function generateRoomId(): string {
  const bytes = new Uint8Array(ROOM_ID_LENGTH);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = '';
  for (let i = 0; i < ROOM_ID_LENGTH; i++) {
    out += ROOM_ALPHABET[bytes[i] % ROOM_ALPHABET.length];
  }
  return out;
}

export function sanitizeRoomId(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, ROOM_ID_LENGTH);
}

export function isValidRoomId(raw: string): boolean {
  return ROOM_ID_REGEX.test(sanitizeRoomId(raw));
}

export function sanitizePlayerName(raw: string, fallback: string): string {
  const cleaned = raw.replace(/[^\p{L}\p{N}\s._-]/gu, '').trim().slice(0, 18);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function generatePeerId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `peer_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function buildInviteUrl(roomId: string): string {
  const clean = sanitizeRoomId(roomId);
  if (typeof window === 'undefined') return `?room=${clean}`;
  const url = new URL(window.location.href);
  url.search = '';
  url.hash = '';
  url.searchParams.set('room', clean);
  return url.toString();
}

export function getRoomIdFromUrl(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('room');
    if (!raw) return null;
    const clean = sanitizeRoomId(raw);
    return isValidRoomId(clean) ? clean : null;
  } catch {
    return null;
  }
}

export function clearRoomIdFromUrl(): void {
  if (typeof window === 'undefined') return;
  try {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('room')) return;
    url.searchParams.delete('room');
    window.history.replaceState({}, '', url.pathname + url.search + url.hash);
  } catch {
    // Ignore history API errors inside restricted frames
  }
}

export async function copyTextSafely(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function isFiniteNumber(v: unknown, min: number, max: number): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;
}

/**
 * Validates untrusted incoming WebRTC input packets from a peer before
 * feeding them into the host-authoritative combat simulation.
 */
export function isValidNetInputPacket(raw: unknown): boolean {
  if (!raw || typeof raw !== 'object') return false;
  const p = raw as Record<string, unknown>;
  if (p.type !== 'input') return false;
  if (!isFiniteNumber(p.seq, 0, 1_000_000_000)) return false;
  if (!isFiniteNumber(p.t, 0, 1_000_000_000)) return false;
  if (p.runDir !== -1 && p.runDir !== 0 && p.runDir !== 1) return false;
  return true;
}

function isValidFighterSnapshot(raw: unknown): boolean {
  if (!raw || typeof raw !== 'object') return false;
  const f = raw as Record<string, unknown>;
  return (
    isFiniteNumber(f.x, -2500, 2500) &&
    isFiniteNumber(f.y, -500, 2000) &&
    isFiniteNumber(f.vx, -5000, 5000) &&
    isFiniteNumber(f.vy, -5000, 5000) &&
    (f.facing === 1 || f.facing === -1) &&
    isFiniteNumber(f.hp, 0, 10_000) &&
    isFiniteNumber(f.maxHp, 1, 10_000) &&
    isFiniteNumber(f.energy, 0, 10_000) &&
    isFiniteNumber(f.maxEnergy, 1, 10_000) &&
    typeof f.action === 'string' &&
    f.action.length > 0 &&
    f.action.length <= 32
  );
}

/**
 * Validates incoming host-authoritative snapshots before applying them on the guest client.
 */
export function isValidNetMatchSnapshot(raw: unknown): boolean {
  if (!raw || typeof raw !== 'object') return false;
  const s = raw as Record<string, unknown>;
  if (s.type !== 'snapshot') return false;
  if (!isFiniteNumber(s.seq, 0, 1_000_000_000)) return false;
  if (!isFiniteNumber(s.round, 1, 99)) return false;
  if (!isFiniteNumber(s.timer, 0, 999)) return false;
  if (!isFiniteNumber(s.playerRounds, 0, 10)) return false;
  if (!isFiniteNumber(s.enemyRounds, 0, 10)) return false;
  if (
    s.phase !== 'intro' &&
    s.phase !== 'fight' &&
    s.phase !== 'round_end' &&
    s.phase !== 'match_end' &&
    s.phase !== 'paused'
  ) {
    return false;
  }
  if (!isValidFighterSnapshot(s.player) || !isValidFighterSnapshot(s.enemy)) {
    return false;
  }
  if (!Array.isArray(s.projectiles) || s.projectiles.length > 64) return false;
  return true;
}
