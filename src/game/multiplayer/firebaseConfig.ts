import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getAuth, signInAnonymously, Auth } from 'firebase/auth';
import { getDatabase, Database } from 'firebase/database';

export const REQUIRED_FIREBASE_ENV_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_DATABASE_URL',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
] as const;

export type RequiredFirebaseEnvKey = (typeof REQUIRED_FIREBASE_ENV_KEYS)[number];

export type FirebaseFieldState = 'ok' | 'missing' | 'invalid';

export interface FirebaseConfigFieldStatus {
  key: RequiredFirebaseEnvKey;
  label: string;
  state: FirebaseFieldState;
  reason?: string;
  hint: string;
}

export interface FirebaseConfigStatus {
  configured: boolean;
  status: 'ready' | 'invalid' | 'missing';
  fields: FirebaseConfigFieldStatus[];
  missingKeys: RequiredFirebaseEnvKey[];
  invalidKeys: Array<{ key: RequiredFirebaseEnvKey; reason: string }>;
  summary: string;
}

interface FirebaseEnvValues {
  apiKey: string;
  authDomain: string;
  databaseURL: string;
  projectId: string;
  appId: string;
}

const KEY_META: Record<RequiredFirebaseEnvKey, { label: string; hint: string }> = {
  VITE_FIREBASE_API_KEY: {
    label: 'API Key',
    hint: 'Web app apiKey from Firebase Project Settings',
  },
  VITE_FIREBASE_AUTH_DOMAIN: {
    label: 'Auth Domain',
    hint: 'e.g. your-project.firebaseapp.com',
  },
  VITE_FIREBASE_DATABASE_URL: {
    label: 'Realtime Database URL',
    hint: 'e.g. https://your-project-default-rtdb.firebaseio.com',
  },
  VITE_FIREBASE_PROJECT_ID: {
    label: 'Project ID',
    hint: 'e.g. your-project-id (lowercase letters, digits, hyphens)',
  },
  VITE_FIREBASE_APP_ID: {
    label: 'App ID',
    hint: 'e.g. 1:1234567890:web:abcdef123456',
  },
};

function isPlaceholderValue(value: string): boolean {
  const v = value.trim();
  if (!v) return false;
  return (
    /^<.*>$/.test(v) ||
    /your[_-]/i.test(v) ||
    /^example/i.test(v) ||
    /replace[_-]?me/i.test(v) ||
    /^todo/i.test(v) ||
    /^\.\.\.$/.test(v) ||
    /^changeme/i.test(v)
  );
}

function validateField(key: RequiredFirebaseEnvKey, rawValue: string): { state: FirebaseFieldState; reason?: string } {
  const v = rawValue.trim();
  if (!v) {
    return { state: 'missing', reason: 'Not set' };
  }
  if (isPlaceholderValue(v)) {
    return { state: 'invalid', reason: 'Still contains a placeholder value' };
  }
  if (/\s/.test(v)) {
    return { state: 'invalid', reason: 'Must not contain whitespace' };
  }

  switch (key) {
    case 'VITE_FIREBASE_API_KEY':
      if (v.length < 15) {
        return { state: 'invalid', reason: 'Too short to be a valid Firebase Web API key' };
      }
      return { state: 'ok' };

    case 'VITE_FIREBASE_AUTH_DOMAIN':
      if (/^https?:\/\//i.test(v) || v.includes('/')) {
        return { state: 'invalid', reason: 'Use domain only without https:// or path' };
      }
      if (!v.includes('.')) {
        return { state: 'invalid', reason: 'Expected a domain such as project.firebaseapp.com' };
      }
      return { state: 'ok' };

    case 'VITE_FIREBASE_DATABASE_URL': {
      let parsed: URL;
      try {
        parsed = new URL(v);
      } catch {
        return { state: 'invalid', reason: 'Must be a valid https:// URL' };
      }
      if (parsed.protocol !== 'https:') {
        return { state: 'invalid', reason: 'Must start with https://' };
      }
      const host = parsed.hostname.toLowerCase();
      const isFirebaseRtdbHost =
        host.endsWith('.firebaseio.com') || host.endsWith('.firebasedatabase.app');
      if (!isFirebaseRtdbHost) {
        return {
          state: 'invalid',
          reason: 'Host must end with .firebaseio.com or .firebasedatabase.app',
        };
      }
      return { state: 'ok' };
    }

    case 'VITE_FIREBASE_PROJECT_ID':
      if (!/^[a-z][a-z0-9-]{4,62}$/.test(v)) {
        return {
          state: 'invalid',
          reason: 'Use lowercase letters, numbers, and hyphens only (5–63 chars)',
        };
      }
      return { state: 'ok' };

    case 'VITE_FIREBASE_APP_ID':
      if (!/^1:\d+:web:[a-f0-9]+$/i.test(v)) {
        return {
          state: 'invalid',
          reason: 'Expected format 1:<number>:web:<hex>',
        };
      }
      return { state: 'ok' };
  }
}

/**
 * Pure validator for the 5 required Firebase environment variables.
 * Never invents credentials or accepts placeholders.
 */
export function validateFirebaseEnv(raw: Record<string, string | undefined>): FirebaseConfigStatus {
  const fields: FirebaseConfigFieldStatus[] = REQUIRED_FIREBASE_ENV_KEYS.map((key) => {
    const { state, reason } = validateField(key, raw[key] ?? '');
    return {
      key,
      label: KEY_META[key].label,
      hint: KEY_META[key].hint,
      state,
      reason,
    };
  });

  const missingKeys = fields.filter((f) => f.state === 'missing').map((f) => f.key);
  const invalidKeys = fields
    .filter((f) => f.state === 'invalid')
    .map((f) => ({ key: f.key, reason: f.reason ?? 'Invalid format' }));

  const configured = missingKeys.length === 0 && invalidKeys.length === 0;
  let status: FirebaseConfigStatus['status'] = 'ready';
  let summary = 'All 5 Firebase configuration variables are present and valid.';

  if (!configured) {
    status = invalidKeys.length > 0 ? 'invalid' : 'missing';
    const parts: string[] = [];
    if (missingKeys.length > 0) parts.push(`${missingKeys.length} missing`);
    if (invalidKeys.length > 0) parts.push(`${invalidKeys.length} invalid`);
    summary = `Firebase setup incomplete (${parts.join(', ')}).`;
  }

  return {
    configured,
    status,
    fields,
    missingKeys,
    invalidKeys,
    summary,
  };
}

function readRawEnv(): Record<string, string | undefined> {
  const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
  return {
    VITE_FIREBASE_API_KEY: env.vite_firebase_api_key || env.VITE_FIREBASE_API_KEY,
    VITE_FIREBASE_AUTH_DOMAIN: env.vite_firebase_auth_domain || env.VITE_FIREBASE_AUTH_DOMAIN,
    VITE_FIREBASE_DATABASE_URL: env.vite_firebase_database_url || env.VITE_FIREBASE_DATABASE_URL,
    VITE_FIREBASE_PROJECT_ID: env.vite_firebase_project_id || env.VITE_FIREBASE_PROJECT_ID,
    VITE_FIREBASE_APP_ID: env.vite_firebase_app_id || env.VITE_FIREBASE_APP_ID,
  };
}

function readEnvValues(): FirebaseEnvValues {
  const raw = readRawEnv();
  return {
    apiKey: (raw.VITE_FIREBASE_API_KEY ?? '').trim(),
    authDomain: (raw.VITE_FIREBASE_AUTH_DOMAIN ?? '').trim(),
    databaseURL: (raw.VITE_FIREBASE_DATABASE_URL ?? '').trim(),
    projectId: (raw.VITE_FIREBASE_PROJECT_ID ?? '').trim(),
    appId: (raw.VITE_FIREBASE_APP_ID ?? '').trim(),
  };
}

export function getFirebaseConfigStatus(): FirebaseConfigStatus {
  return validateFirebaseEnv(readRawEnv());
}

export function getMissingFirebaseEnvKeys(): RequiredFirebaseEnvKey[] {
  return getFirebaseConfigStatus().missingKeys;
}

export function getInvalidFirebaseEnvKeys(): Array<{ key: RequiredFirebaseEnvKey; reason: string }> {
  return getFirebaseConfigStatus().invalidKeys;
}

export function isFirebaseRtdbConfigured(): boolean {
  return getFirebaseConfigStatus().configured;
}

/**
 * Pure builder for WebRTC ICE servers (STUN + optional TURN relay from env vars).
 * Never hardcodes private TURN credentials.
 */
export function buildIceServers(raw: Record<string, string | undefined>): RTCIceServer[] {
  const servers: RTCIceServer[] = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' },
  ];
  const turnUrlRaw = (raw.VITE_TURN_URL ?? '').trim();
  const username = (raw.VITE_TURN_USERNAME ?? '').trim();
  const credential = (raw.VITE_TURN_CREDENTIAL ?? '').trim();
  if (turnUrlRaw && !isPlaceholderValue(turnUrlRaw)) {
    const urls = turnUrlRaw
      .split(',')
      .map((u) => u.trim())
      .filter((u) => /^(turns?|stuns?):/i.test(u));
    if (urls.length > 0) {
      const entry: RTCIceServer = { urls };
      if (username && credential) {
        entry.username = username;
        entry.credential = credential;
      }
      servers.push(entry);
    }
  }
  return servers;
}

export function getWebRtcIceServers(): RTCIceServer[] {
  const env = (import.meta.env ?? {}) as Record<string, string | undefined>;
  return buildIceServers({
    VITE_TURN_URL: env.VITE_TURN_URL,
    VITE_TURN_USERNAME: env.VITE_TURN_USERNAME,
    VITE_TURN_CREDENTIAL: env.VITE_TURN_CREDENTIAL,
  });
}

export function isTurnRelayConfigured(): boolean {
  return getWebRtcIceServers().some((s) => {
    const list = Array.isArray(s.urls) ? s.urls : [s.urls];
    return list.some((u) => /^turns?:/i.test(u));
  });
}

let cachedApp: FirebaseApp | null = null;
let cachedDb: Database | null = null;
let cachedAuth: Auth | null = null;
let pendingAuthPromise: Promise<{ uid: string | null; error: string | null }> | null = null;

/**
 * Returns the initialized Firebase App strictly from VITE_FIREBASE_* env vars.
 * Returns null cleanly when any required variable is missing or invalid.
 */
export function getFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseRtdbConfigured()) return null;
  if (cachedApp) return cachedApp;
  const v = readEnvValues();
  try {
    cachedApp = getApps().length > 0 ? getApp() : initializeApp(v);
    return cachedApp;
  } catch {
    return null;
  }
}

/**
 * Returns the initialized Firebase Realtime Database instance strictly from
 * environment variables (`VITE_FIREBASE_*`). Never invents credentials and
 * returns null cleanly when unconfigured.
 */
export function getSignalingDatabase(): Database | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (cachedDb) return cachedDb;
  const v = readEnvValues();
  try {
    cachedDb = getDatabase(app, v.databaseURL);
    return cachedDb;
  } catch {
    return null;
  }
}

export function getFirebaseAuth(): Auth | null {
  const app = getFirebaseApp();
  if (!app) return null;
  if (cachedAuth) return cachedAuth;
  try {
    cachedAuth = getAuth(app);
    return cachedAuth;
  } catch {
    return null;
  }
}

/**
 * Translates common Firebase Auth / Realtime Database error codes into
 * clear, actionable user-facing guidance.
 */
export function formatFirebaseError(err: unknown): string {
  const objMsg =
    err && typeof err === 'object' && 'message' in err && typeof (err as { message?: unknown }).message === 'string'
      ? (err as { message: string }).message
      : '';
  const raw = err instanceof Error ? err.message : objMsg || (typeof err === 'string' ? err : '');
  const code = (err && typeof err === 'object' && 'code' in err ? String((err as { code?: unknown }).code) : '').toLowerCase();
  const combined = `${code} ${raw}`.toLowerCase();

  if (
    combined.includes('auth/operation-not-allowed') ||
    combined.includes('auth/admin-restricted-operation')
  ) {
    return 'Anonymous Sign-In is disabled in your Firebase project. Enable it in Firebase Console → Authentication → Sign-in method → Anonymous.';
  }
  if (combined.includes('auth/configuration-not-found')) {
    return 'Firebase Authentication is not enabled yet. Open Firebase Console → Authentication → Get started, then enable Anonymous Sign-In.';
  }
  if (combined.includes('auth/invalid-api-key') || combined.includes('api-key-not-valid')) {
    return 'VITE_FIREBASE_API_KEY was rejected by Firebase. Verify your Web App config in Firebase Console and redeploy.';
  }
  if (combined.includes('auth/unauthorized-domain')) {
    return 'This domain is not authorized for Firebase Auth. Add it in Firebase Console → Authentication → Settings → Authorized domains.';
  }
  if (combined.includes('auth/network-request-failed') || combined.includes('network_error')) {
    return 'Network error contacting Firebase. Check your internet connection, firewall, and VITE_FIREBASE_DATABASE_URL.';
  }
  if (combined.includes('permission_denied') || combined.includes('permission denied')) {
    return 'Firebase Realtime Database denied access. Paste database.rules.json into Realtime Database → Rules, publish it, and confirm Anonymous Auth is enabled.';
  }
  if (combined.includes('databaseurl') || combined.includes('invalid url')) {
    return 'Invalid Realtime Database URL. Copy the exact https:// URL from Firebase Console → Realtime Database.';
  }

  return raw || 'Unable to reach Firebase Realtime Database.';
}

/**
 * Ensures the player holds a real Firebase Anonymous Auth session so
 * `auth != null` and UID ownership checks in `database.rules.json` succeed.
 */
export async function ensureAnonymousAuth(): Promise<{ uid: string | null; error: string | null }> {
  const status = getFirebaseConfigStatus();
  if (!status.configured) {
    return { uid: null, error: status.summary };
  }

  const auth = getFirebaseAuth();
  if (!auth) {
    return {
      uid: null,
      error: 'Unable to initialize Firebase Authentication. Double-check your VITE_FIREBASE_* variables.',
    };
  }

  if (auth.currentUser?.uid) {
    return { uid: auth.currentUser.uid, error: null };
  }

  if (pendingAuthPromise) {
    return pendingAuthPromise;
  }

  pendingAuthPromise = signInAnonymously(auth)
    .then((cred) => ({ uid: cred.user.uid, error: null }))
    .catch((err) => ({ uid: null, error: formatFirebaseError(err) }))
    .finally(() => {
      pendingAuthPromise = null;
    });

  return pendingAuthPromise;
}
