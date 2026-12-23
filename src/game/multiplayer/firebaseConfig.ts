import { initializeApp, getApps, getApp, FirebaseApp } from 'firebase/app';
import { getDatabase, Database } from 'firebase/database';

export const REQUIRED_FIREBASE_ENV_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_DATABASE_URL',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
] as const;

export type RequiredFirebaseEnvKey = (typeof REQUIRED_FIREBASE_ENV_KEYS)[number];

interface FirebaseEnvValues {
  apiKey: string;
  authDomain: string;
  databaseURL: string;
  projectId: string;
  appId: string;
}

function readEnvValues(): FirebaseEnvValues {
  const env = import.meta.env as Record<string, string | undefined>;
  return {
    apiKey: (env.VITE_FIREBASE_API_KEY ?? '').trim(),
    authDomain: (env.VITE_FIREBASE_AUTH_DOMAIN ?? '').trim(),
    databaseURL: (env.VITE_FIREBASE_DATABASE_URL ?? '').trim(),
    projectId: (env.VITE_FIREBASE_PROJECT_ID ?? '').trim(),
    appId: (env.VITE_FIREBASE_APP_ID ?? '').trim(),
  };
}

export function getMissingFirebaseEnvKeys(): RequiredFirebaseEnvKey[] {
  const v = readEnvValues();
  const missing: RequiredFirebaseEnvKey[] = [];
  if (!v.apiKey) missing.push('VITE_FIREBASE_API_KEY');
  if (!v.authDomain) missing.push('VITE_FIREBASE_AUTH_DOMAIN');
  if (!v.databaseURL) missing.push('VITE_FIREBASE_DATABASE_URL');
  if (!v.projectId) missing.push('VITE_FIREBASE_PROJECT_ID');
  if (!v.appId) missing.push('VITE_FIREBASE_APP_ID');
  return missing;
}

export function isFirebaseRtdbConfigured(): boolean {
  const v = readEnvValues();
  if (getMissingFirebaseEnvKeys().length > 0) return false;
  return /^https:\/\/.+/i.test(v.databaseURL);
}

let cachedApp: FirebaseApp | null = null;
let cachedDb: Database | null = null;

/**
 * Returns the initialized Firebase Realtime Database instance strictly from
 * environment variables (`VITE_FIREBASE_*`). Never invents credentials and
 * returns null cleanly when unconfigured.
 */
export function getSignalingDatabase(): Database | null {
  if (!isFirebaseRtdbConfigured()) return null;
  if (cachedDb) return cachedDb;
  const v = readEnvValues();
  try {
    cachedApp = getApps().length > 0 ? getApp() : initializeApp(v);
    cachedDb = getDatabase(cachedApp, v.databaseURL);
    return cachedDb;
  } catch {
    return null;
  }
}
