/**
 * useAuthStore — Authentication & Session State
 *
 * Centralises auth state formerly spread across CustomerContext, App.jsx,
 * AdminDashboard, VendorDashboard, and session utility calls.
 *
 * On mount / explicit call, validates session server-side via GET /auth/me.
 * Exposes login/logout actions that keep session.js in sync.
 */
import { create } from 'zustand';
import { getSession, setSession, clearSession } from '../utils/session';
import api from '../services/api';
import useWalletStore from './useWalletStore';

//** Backend connection mode: Set VITE_USE_MOCK=true (or legacy VITE_DEMO_MODE=true) to run offline, otherwise connect to live FastAPI backend. */
const DEMO_MODE = import.meta.env.VITE_USE_MOCK === 'true' || import.meta.env.VITE_DEMO_MODE === 'true';
const DEMO_ROLE = (import.meta.env.VITE_DEMO_ROLE || 'customer').toLowerCase();

const useAuthStore = create((set, get) => ({
  // ── State ──────────────────────────────────────────────────────────────
  /** Whether the user is authenticated (client-side check) */
  isAuthenticated: false,
  /** 'customer' | 'vendor' | 'admin' | null */
  role: null,
  /** User email */
  email: '',
  /** JWT access token */
  token: null,
  /** Whether a server-side validation is in progress */
  isAuthLoading: true,
  /** Full user profile from GET /auth/me (nullable) */
  user: null,

  // ── Actions ────────────────────────────────────────────────────────────

  /**
   * Initialize auth state from localStorage session.
   * Call this once on app mount before doing server validation.
   */
  initFromSession: () => {
    const session = getSession();
    set({
      isAuthenticated: session.isAuthenticated,
      role: session.role,
      email: session.email,
      token: session.token || null,
      isAuthLoading: true, // server check hasn't completed yet
    });
  },

  /**
   * Server-side session validation.
   * Call GET /auth/me. If it succeeds, the session is valid.
   * If 401 or error, clear the session.
   */
  validateWithServer: async () => {
    const session = getSession();
    if (!session || !session.isAuthenticated) {
      set({
        isAuthenticated: false,
        role: null,
        email: '',
        token: null,
        user: null,
        isAuthLoading: false,
      });
      return;
    }

    try {
      const userData = await api.auth.me();
      if (!userData || !userData.role) {
        throw { status: 401, detail: 'Invalid session response.' };
      }
      set({
        isAuthenticated: true,
        isAuthLoading: false,
        user: userData,
        email: userData.email || session.email,
        // Trust server role only — never fall back to forged localStorage role
        role: userData.role,
        token: session.token,
        offline: false,
      });
    } catch (err) {
      // 401/403 = expired or invalid — must clear, never keep fake session
      if (err && (err.status === 401 || err.status === 403)) {
        clearSession();
        set({
          isAuthenticated: false,
          role: null,
          email: '',
          token: null,
          user: null,
          isAuthLoading: false,
          offline: false,
        });
        return;
      }
      // True offline (status 0 / network error): keep local session but flag it
      if (err && err.status === 0) {
        set({
          isAuthenticated: true,
          isAuthLoading: false,
          user: { email: session.email, role: session.role, full_name: session.name || 'Demo User' },
          email: session.email,
          role: session.role,
          token: session.token,
          offline: true,
        });
        return;
      }
      // Other server errors (500/503 e.g. Supabase down): do NOT authenticate.
      // Clear loading so UI can show a proper "backend down" error instead of fake success.
      clearSession();
      set({
        isAuthenticated: false,
        role: null,
        email: '',
        token: null,
        user: null,
        isAuthLoading: false,
        offline: false,
        authError: err?.detail || 'Unable to validate session. Please try again.',
      });
    }
  },

  /**
   * Perform full auth check on app mount:
   * 1. Read from localStorage
   * 2. Validate with server
   */
  checkAuth: async () => {
    get().initFromSession();
    await get().validateWithServer();
  },

  /**
   * Log the user in with credentials.
   * Calls the API, persists session, updates store.
   * @param {{ email: string, password: string }} credentials
   * @param {'customer'|'vendor'|'admin'|'logist'} roleHint - expected role
   */
  login: async (credentials, roleHint = 'customer') => {
    set({ isAuthLoading: true, authError: null });
    // Send expected_role so the backend/mock knows the intended role
    const res = await api.auth.login({ ...credentials, expected_role: roleHint });
    if (!res || !res.access_token) {
      set({ isAuthLoading: false, authError: 'Login failed: no access token returned.' });
      throw { status: 500, detail: 'Login failed: no access token returned.' };
    }
    const userRole = res.user?.role || roleHint;
    const token = res.access_token;
    const refreshToken = res.refresh_token;
    const email = res.user?.email || credentials.email;
    const fullName = res.user?.full_name || 'Demo User';

    setSession({ role: userRole, email, name: fullName }, token, refreshToken);
    set({
      isAuthenticated: true,
      role: userRole,
      email,
      token,
      user: res.user || { role: userRole, email, full_name: fullName },
      isAuthLoading: false,
      offline: false,
    });
    return res;
  },

  /**
   * Log the user out.
   * Calls the API, clears session, resets store.
   */
  logout: async () => {
    try {
      await api.auth.logout();
    } catch {
      // Ignore API errors — still clear local session
    }
    useWalletStore.getState().resetWallet();
    clearSession();
    set({
      isAuthenticated: false,
      role: null,
      email: '',
      token: null,
      user: null,
    });
  },

  /**
   * Clear session locally without API call (for 401 interceptions).
   */
  clearLocalSession: () => {
    useWalletStore.getState().resetWallet();
    clearSession();
    set({
      isAuthenticated: false,
      role: null,
      email: '',
      token: null,
      user: null,
    });
  },
}));

export default useAuthStore;
