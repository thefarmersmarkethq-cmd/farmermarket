import { describe, it, expect, beforeEach, vi } from 'vitest';
import { setSession, getSession, clearSession, getToken } from '../../utils/session';

describe('session utilities', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns default unauthenticated state when no session exists', () => {
    const session = getSession();
    expect(session.isAuthenticated).toBe(false);
    expect(session.role).toBeNull();
    expect(session.email).toBe('');
  });

  it('stores and retrieves a valid session', () => {
    setSession({ email: 'test@test.com', role: 'customer' }, 'jwt-token');
    const session = getSession();
    expect(session.isAuthenticated).toBe(true);
    expect(session.email).toBe('test@test.com');
    expect(session.role).toBe('customer');
    expect(session.token).toBe('jwt-token');
  });

  it('rejects tampered session data', () => {
    setSession({ email: 'test@test.com', role: 'admin' }, 'token');
    const raw = localStorage.getItem('fm_session');
    const parsed = JSON.parse(raw);
    parsed.data.role = 'vendor';
    localStorage.setItem('fm_session', JSON.stringify(parsed));
    const session = getSession();
    expect(session.isAuthenticated).toBe(false);
  });

  it('clears session on clearSession', () => {
    setSession({ email: 'test@test.com', role: 'customer' }, 'token');
    clearSession();
    const session = getSession();
    expect(session.isAuthenticated).toBe(false);
  });

  it('getToken returns token from session', () => {
    setSession({ email: 'test@test.com', role: 'customer' }, 'my-jwt-token');
    expect(getToken()).toBe('my-jwt-token');
  });

  it('getToken returns null when not authenticated', () => {
    expect(getToken()).toBeNull();
  });
});
