import { ApiError } from '../utils/ApiError.js';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000;

export function createLoginTracker() {
  const attempts = new Map();

  function getKey(ip, username) {
    return `${ip || 'unknown'}:${(username || '').toLowerCase()}`;
  }

  function assertNotLocked(ip, username) {
    const key = getKey(ip, username);
    const entry = attempts.get(key);
    if (!entry) return;

    if (Date.now() > entry.resetAt) {
      attempts.delete(key);
      return;
    }

    if (entry.count >= MAX_FAILED_ATTEMPTS) {
      const retryAfterSec = Math.max(1, Math.ceil((entry.resetAt - Date.now()) / 1000));
      throw ApiError.tooManyRequests(
        `Too many failed login attempts. Try again in ${Math.ceil(retryAfterSec / 60)} minute(s).`,
      );
    }
  }

  async function recordFailure(ip, username) {
    const key = getKey(ip, username);
    const now = Date.now();
    const existing = attempts.get(key);
    const count = existing && now <= existing.resetAt ? existing.count + 1 : 1;

    attempts.set(key, {
      count,
      resetAt: now + LOCKOUT_WINDOW_MS,
    });

    // Progressive delay (0ms, 250ms, 500ms, 1000ms...) up to 1.5s to slow automated guessing
    const delayMs = Math.min(1500, Math.max(0, (count - 1) * 250));
    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }

  function clearFailures(ip, username) {
    attempts.delete(getKey(ip, username));
  }

  return { assertNotLocked, recordFailure, clearFailures };
}
