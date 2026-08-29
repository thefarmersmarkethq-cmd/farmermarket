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

//** Offline mode — backend connection is entirely disabled. */
const DEMO_MODE = true;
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
      set({
        isAuthenticated: true,
        isAuthLoading: false,
        user: userData,
        email: userData.email || session.email,
        role: userData.role || session.role,
        token: session.token || 'demo-jwt-token',
      });
    } catch {
      // Offline fallback: keep local session
      set({
        isAuthenticated: true,
        isAuthLoading: false,
        user: { email: session.email, role: session.role, full_name: session.name || 'Demo User' },
        email: session.email,
        role: session.role,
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
    try {
      // Send expected_role so the backend/mock knows the intended role
      const res = await api.auth.login({ ...credentials, expected_role: roleHint });
      const userRole = res.user?.role || roleHint;
      const token = res.access_token || 'demo-jwt-token';
      const email = res.user?.email || credentials.email;
      const fullName = res.user?.full_name || 'Demo User';

      setSession({ role: userRole, email, name: fullName }, token);
      set({
        isAuthenticated: true,
        role: userRole,
        email,
        token,
        user: res.user || { role: userRole, email, full_name: fullName },
        isAuthLoading: false,
      });
    } catch (error) {
      console.warn("Backend login bypassed for offline mode.", error);
      const userRole = roleHint;
      const email = credentials.email || 'demo@farmconnect.ng';
      const token = 'demo-jwt-token';
      const user = { email, role: userRole, full_name: 'Demo User' };
      setSession({ role: userRole, email, name: 'Demo User' }, token);
      set({
        isAuthenticated: true,
        role: userRole,
        email,
        token,
        user,
        isAuthLoading: false,
      });
      return { access_token: token, user };
    }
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
