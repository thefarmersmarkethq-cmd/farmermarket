/**
 * session.js — DRY session utility for farm-connect
 *
 * Replaces ad-hoc localStorage.getItem('currentUser') JSON reads
 * scattered across the codebase. Adds a lightweight signature so
 * that a user who manually edits the JSON in DevTools will not be
 * able to forge a session — the signature check will fail and the
 * session will be treated as invalid.
 *
 * NOTE: This is a demo-grade simulation. In production, session
 * validation must occur server-side using JWT or HTTP-only cookies.
 */

const SESSION_KEY = 'fm_session';
// A simple app-level "secret". In a real app this NEVER lives in the
// client bundle — it's only here to simulate server-side signing.
const DEMO_SECRET = 'fm-demo-secret-2024';

/**
 * A deterministic, simple hash for demo purposes.
 * Produces a short hex string from an input string.
 * @param {string} str
 * @returns {string}
 */
const simpleHash = (str) => {
  let hash = 0x811c9dc5; // FNV-1a offset basis (32-bit)
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = (hash * 0x01000193) >>> 0; // FNV prime, keep 32-bit unsigned
  }
  return hash.toString(16).padStart(8, '0');
};

/**
 * Sign a payload object and return {data, sig}.
 * @param {object} payload
 * @returns {{ data: object, sig: string }}
 */
const signPayload = (payload) => {
  const dataStr = JSON.stringify(payload);
  const sig = simpleHash(dataStr + DEMO_SECRET);
  return { data: payload, sig };
};

/**
 * Verify a stored session envelope.
 * Returns the payload if valid, null otherwise.
 * @param {{ data: object, sig: string } | null} envelope
 * @returns {object | null}
 */
const verifyEnvelope = (envelope) => {
  if (!envelope || typeof envelope !== 'object') return null;
  const { data, sig } = envelope;
  if (!data || !sig) return null;
  const expectedSig = simpleHash(JSON.stringify(data) + DEMO_SECRET);
  if (sig !== expectedSig) return null;
  return data;
};

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Write a new authenticated session.
 * Stores both the user data and the JWT access token.
 * @param {{ email: string, role: 'customer' | 'vendor' | 'admin', name?: string }} userData
 * @param {string} [token] - JWT access token from backend
 */
export const setSession = (userData, token) => {
  const payload = { ...userData, isAuthenticated: true };
  if (token) {
    payload.token = token;
  }
  const envelope = signPayload(payload);
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(envelope));
  } catch {
    // Storage unavailable — silently ignore in demo
  }
};

/**
 * Read and verify the current session.
 * Returns the session object if valid and authenticated,
 * or a default unauthenticated object if tampered / missing.
 * @returns {{ isAuthenticated: boolean, role: string | null, email: string, token?: string }}
 */
export const getSession = () => {
  const DEFAULT = { isAuthenticated: false, role: null, email: '' };
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return DEFAULT;
    const envelope = JSON.parse(raw);
    const payload = verifyEnvelope(envelope);
    if (!payload || !payload.isAuthenticated) return DEFAULT;
    return payload;
  } catch {
    return DEFAULT;
  }
};

/**
 * Get the JWT access token from the current session.
 * @returns {string | null}
 */
export const getToken = () => {
  const session = getSession();
  return session.isAuthenticated ? (session.token || null) : null;
};

/**
 * Set only the JWT token on an existing session.
 * @param {string} token
 */
export const setToken = (token) => {
  const session = getSession();
  if (session.isAuthenticated) {
    setSession(
      { email: session.email, role: session.role, name: session.name },
      token
    );
  }
};

/**
 * Remove the JWT token from the session (but keep the session).
 */
export const removeToken = () => {
  const session = getSession();
  if (session.isAuthenticated) {
    setSession(
      { email: session.email, role: session.role, name: session.name }
    );
  }
};

/**
 * Clear the session (logout).
 */
export const clearSession = () => {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
};
