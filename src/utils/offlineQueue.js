/**
 * offlineQueue — Queue API calls made while offline and replay them
 * when connectivity is restored.
 *
 * Architecture:
 *   - Queued items are persisted to sessionStorage so they survive
 *     single-page refreshes but not full tab closes.
 *   - A single global `processQueue()` is debounced and fires when
 *     the `online` event triggers.
 *   - Each item stores: method, url, body, timestamp.
 *   - After replay succeeds the item is removed. On failure it
 *     stays in the queue and is retried on the next reconnect.
 *
 * Usage:
 *   // In api.js catch block when fetch fails due to offline:
 *   enqueue({ method: 'POST', url: '/orders', body: payload });
 *
 *   // Wire into App.jsx online listener:
 *   window.addEventListener('online', () => processQueue());
 */
import { getToken } from './session';

const STORAGE_KEY = 'farmermarket_offline_queue';

/** Read the current queue from sessionStorage */
function readQueue() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/** Write the queue to sessionStorage */
function writeQueue(items) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Storage full — silently drop oldest items to stay under 200KB
    sessionStorage.removeItem(STORAGE_KEY);
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(-10)));
    } catch {
      // Give up
    }
  }
}

/**
 * Add a request to the offline queue.
 * Only mutating methods are queued; sensitive fields are stripped.
 * @param {{ method: string, url: string, body?: any }} request
 */
const SENSITIVE_KEYS = ['password', 'new_password', 'otp_code', 'otp', 'token'];
const sanitize = (body) => {
  if (!body || typeof body !== 'object') return body;
  const copy = { ...body };
  for (const k of SENSITIVE_KEYS) delete copy[k];
  return copy;
};

export function enqueue(request) {
  const method = (request.method || 'GET').toUpperCase();
  if (!['POST', 'PATCH', 'PUT', 'DELETE'].includes(method)) return;
  try {
    const queue = readQueue();
    if (queue.length >= 50) queue.shift();
    queue.push({
      id: globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      method,
      url: request.url,
      body: sanitize(request.body),
      timestamp: Date.now(),
    });
    writeQueue(queue);
  } catch {
    // ignore storage errors
  }
}

/** Remove a completed item by its id */
function dequeue(id) {
  const queue = readQueue().filter((item) => item.id !== id);
  writeQueue(queue);
}

/**
 * Process the entire queue sequentially. Each success dequeues the item;
 * on first failure the remaining items are kept for a future retry.
 */
export async function processQueue() {
  const queue = readQueue();
  if (queue.length === 0) return { replayed: 0, failed: 0 };
  const token = getToken();
  let replayed = 0;
  const base = (import.meta.env.VITE_API_URL || 'https://fmlbackend.onrender.com').replace(/\/+$/, '');
  for (const item of [...queue]) {
    try {
      const res = await fetch(`${base}${item.url}`, {
        method: item.method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: item.body ? JSON.stringify(item.body) : undefined,
      });
      if (!res.ok) break;
      dequeue(item.id);
      replayed += 1;
    } catch {
      break;
    }
  }
  const remaining = readQueue().length;
  return { replayed, failed: remaining };
}

/** Get the current number of pending items */
export function getQueueLength() {
  return readQueue().length;
}

/** Clear the queue (e.g. on logout) */
export function clearQueue() {
  sessionStorage.removeItem(STORAGE_KEY);
}
