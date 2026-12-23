/**
 * Lightweight network resilience guard for any optional HTTP requests.
 * Prevents duplicate concurrent requests, enforces bounded backoff (never
 * infinite retry loops), and translates HTTP 429 / 5xx errors into friendly
 * user-facing messages. The core game runs 100% locally without calling APIs.
 */

export class FriendlyNetworkError extends Error {
  public readonly status?: number;
  public readonly isRateLimit: boolean;
  public readonly retryAfterMs?: number;

  constructor(message: string, options?: { status?: number; isRateLimit?: boolean; retryAfterMs?: number }) {
    super(message);
    this.name = 'FriendlyNetworkError';
    this.status = options?.status;
    this.isRateLimit = Boolean(options?.isRateLimit);
    this.retryAfterMs = options?.retryAfterMs;
  }
}

const inFlightRequests = new Map<string, Promise<Response>>();
const cooldownUntil = new Map<string, number>();

export function isRateLimitError(err: unknown): boolean {
  if (!err) return false;
  if (err instanceof FriendlyNetworkError) return err.isRateLimit;
  const text = err instanceof Error ? `${err.name} ${err.message}` : String(err);
  return /rate[\s_-]*(limit|exceeded)|too many requests|\b429\b|quota/i.test(text);
}

export function formatFriendlyError(err: unknown): {
  title: string;
  message: string;
  isRateLimit: boolean;
} {
  if (isRateLimitError(err)) {
    return {
      title: 'Preview Temporarily Busy',
      message:
        'The preview server reported a temporary rate limit ("Rate exceeded"). The game itself runs locally in your browser and makes no AI API calls. Wait a few seconds and tap Reload Game — your saved progress is safe.',
      isRateLimit: true,
    };
  }

  const raw = err instanceof Error ? err.message : String(err ?? '');
  if (/network|failed to fetch|load failed|timeout|50[0-4]/i.test(raw)) {
    return {
      title: 'Temporary Connection Issue',
      message:
        'A resource could not be loaded right now. Wait a moment and reload — all local game progress remains safely stored in your browser.',
      isRateLimit: false,
    };
  }

  return {
    title: 'Something Interrupted the Game',
    message:
      'An unexpected error occurred while starting the game. Reload to restore the arena — your fighters, gear, and progress are safely saved.',
    isRateLimit: false,
  };
}

function parseRetryAfterMs(header: string | null): number {
  if (!header) return 4000;
  const seconds = Number(header);
  if (Number.isFinite(seconds) && seconds > 0) {
    return Math.min(30000, Math.max(1000, seconds * 1000));
  }
  const parsedDate = Date.parse(header);
  if (!Number.isNaN(parsedDate)) {
    return Math.min(30000, Math.max(1000, parsedDate - Date.now()));
  }
  return 4000;
}

/**
 * Deduplicated, rate-limit-aware fetch helper with at most one bounded retry
 * for temporary 5xx responses and zero infinite loops for HTTP 429.
 */
export async function safeFetch(
  input: string,
  init?: RequestInit,
  options?: { maxRetries?: number; dedupeKey?: string }
): Promise<Response> {
  const method = (init?.method ?? 'GET').toUpperCase();
  const key = options?.dedupeKey ?? `${method}:${input}`;
  const now = Date.now();
  const blockedUntil = cooldownUntil.get(key) ?? 0;

  if (now < blockedUntil) {
    throw new FriendlyNetworkError('Rate limit cooldown active. Please wait a few seconds before trying again.', {
      status: 429,
      isRateLimit: true,
      retryAfterMs: blockedUntil - now,
    });
  }

  if (method === 'GET' && inFlightRequests.has(key)) {
    return inFlightRequests.get(key)!.then((res) => res.clone());
  }

  const maxRetries = Math.min(1, Math.max(0, options?.maxRetries ?? 1));

  const run = async (): Promise<Response> => {
    let attempt = 0;
    while (true) {
      const response = await fetch(input, init);
      if (response.status === 429) {
        const waitMs = parseRetryAfterMs(response.headers.get('Retry-After'));
        cooldownUntil.set(key, Date.now() + waitMs);
        throw new FriendlyNetworkError('Rate exceeded (HTTP 429). Please wait a few seconds and retry.', {
          status: 429,
          isRateLimit: true,
          retryAfterMs: waitMs,
        });
      }
      if (response.status >= 500 && response.status < 600 && attempt < maxRetries) {
        attempt += 1;
        await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
        continue;
      }
      if (response.status >= 500 && response.status < 600) {
        throw new FriendlyNetworkError(`Temporary server error (HTTP ${response.status}). Please try again shortly.`, {
          status: response.status,
          isRateLimit: false,
        });
      }
      return response;
    }
  };

  const promise = run();
  if (method === 'GET') {
    inFlightRequests.set(key, promise);
    const cleanup = () => {
      inFlightRequests.delete(key);
    };
    promise.then(cleanup, cleanup);
  }
  return promise.then((res) => (method === 'GET' ? res.clone() : res));
}
