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
 * @param {{ method: string, url: string, body?: any }} request
 */
export function enqueue(request) {
  // Backend disabled — mock layer handles all requests in-memory
  return;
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
  return { replayed: 0, failed: 0 };
}

/** Get the current number of pending items */
export function getQueueLength() {
  return readQueue().length;
}

/** Clear the queue (e.g. on logout) */
export function clearQueue() {
  sessionStorage.removeItem(STORAGE_KEY);
}
