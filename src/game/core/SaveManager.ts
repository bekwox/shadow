import { PlayerProgress } from '../types';
import { SaveEnvelopeV2 } from './interfaces';

export const SAVE_STORAGE_KEY_V1 = 'shadow_legends_last_warrior_save_v1';
export const SAVE_STORAGE_KEY_V2 = 'shadow_legends_last_warrior_save_v2';
export const SAVE_BACKUP_KEY = 'shadow_legends_last_warrior_save_corrupt_backup';

/**
 * Versioned SaveManager with automatic v1 -> v2 migration,
 * strict field sanitization, and corrupted JSON recovery backup.
 */
export class SaveManager {
  private readonly sanitizeFn: (raw: Partial<PlayerProgress>) => PlayerProgress;
  private readonly defaultFactory: () => PlayerProgress;

  constructor(
    sanitizeFn: (raw: Partial<PlayerProgress>) => PlayerProgress,
    defaultFactory: () => PlayerProgress
  ) {
    this.sanitizeFn = sanitizeFn;
    this.defaultFactory = defaultFactory;
  }

  private getStorage(): Storage | null {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return null;
      return window.localStorage;
    } catch {
      return null;
    }
  }

  public load(): PlayerProgress {
    const store = this.getStorage();
    if (!store) return this.defaultFactory();

    // 1. Attempt versioned v2 envelope first
    try {
      const rawV2 = store.getItem(SAVE_STORAGE_KEY_V2);
      if (rawV2) {
        const parsed = JSON.parse(rawV2) as Partial<SaveEnvelopeV2>;
        if (parsed && parsed.schemaVersion === 2 && parsed.data && typeof parsed.data === 'object') {
          return this.sanitizeFn(parsed.data);
        }
        // Corrupt envelope structure: preserve backup and fall back safely
        store.setItem(SAVE_BACKUP_KEY, rawV2);
      }
    } catch {
      try {
        const bad = store.getItem(SAVE_STORAGE_KEY_V2);
        if (bad) store.setItem(SAVE_BACKUP_KEY, bad);
      } catch {
        // Ignore backup failure
      }
    }

    // 2. Migrate legacy unversioned v1 save cleanly
    try {
      const rawV1 = store.getItem(SAVE_STORAGE_KEY_V1);
      if (rawV1) {
        const parsedV1 = JSON.parse(rawV1) as Partial<PlayerProgress>;
        if (parsedV1 && typeof parsedV1 === 'object') {
          const migrated = this.sanitizeFn(parsedV1);
          this.save(migrated);
          return migrated;
        }
        store.setItem(SAVE_BACKUP_KEY, rawV1);
      }
    } catch {
      try {
        const bad = store.getItem(SAVE_STORAGE_KEY_V1);
        if (bad) store.setItem(SAVE_BACKUP_KEY, bad);
      } catch {
        // Ignore backup failure
      }
    }

    return this.defaultFactory();
  }

  public save(progress: PlayerProgress): boolean {
    const store = this.getStorage();
    if (!store) return false;
    try {
      const envelope: SaveEnvelopeV2 = {
        schemaVersion: 2,
        updatedAt: new Date().toISOString(),
        data: progress,
      };
      store.setItem(SAVE_STORAGE_KEY_V2, JSON.stringify(envelope));
      // Mirror to v1 key for backwards compatibility with older tabs/tools
      store.setItem(SAVE_STORAGE_KEY_V1, JSON.stringify(progress));
      return true;
    } catch {
      return false;
    }
  }

  public getLastSchemaVersion(): number {
    const store = this.getStorage();
    if (!store) return 0;
    if (store.getItem(SAVE_STORAGE_KEY_V2)) return 2;
    if (store.getItem(SAVE_STORAGE_KEY_V1)) return 1;
    return 0;
  }

  public reset(): PlayerProgress {
    const fresh = this.defaultFactory();
    this.save(fresh);
    return fresh;
  }
}
