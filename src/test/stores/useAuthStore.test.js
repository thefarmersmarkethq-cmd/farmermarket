import { describe, it, expect, beforeEach, vi } from 'vitest';

const mockGetSession = vi.fn(() => ({ isAuthenticated: false, role: null, email: '' }));
const mockSetSession = vi.fn();
const mockClearSession = vi.fn();

vi.mock('../../utils/session', () => ({
  getSession: (...args) => mockGetSession(...args),
  setSession: (...args) => mockSetSession(...args),
  clearSession: (...args) => mockClearSession(...args),
}));

const mockLogin = vi.fn();
const mockMe = vi.fn();
const mockLogout = vi.fn();

vi.mock('../../services/api', () => ({
  default: {
    auth: {
      login: (...args) => mockLogin(...args),
      me: (...args) => mockMe(...args),
      logout: (...args) => mockLogout(...args),
    },
  },
}));

import useAuthStore from '../../stores/useAuthStore';

describe('useAuthStore', () => {
  beforeEach(() => {
    useAuthStore.setState({
      isAuthenticated: false,
      role: null,
      email: '',
      token: null,
      isAuthLoading: true,
      user: null,
    });
    vi.clearAllMocks();
  });

  it('initializes from session', () => {
    mockGetSession.mockReturnValue({
      isAuthenticated: true,
      role: 'customer',
      email: 'test@test.com',
      token: 'abc',
    });

    useAuthStore.getState().initFromSession();
    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(true);
    expect(state.role).toBe('customer');
    expect(state.email).toBe('test@test.com');
    expect(state.token).toBe('abc');
  });

  it('handles login', async () => {
    mockLogin.mockResolvedValue({
      access_token: 'jwt-token',
      user: { role: 'customer', email: 'user@test.com' },
    });

    await useAuthStore.getState().login({ email: 'user@test.com', password: 'pass' }, 'customer');
    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(true);
    expect(state.role).toBe('customer');
    expect(state.token).toBe('jwt-token');
  });

  it('clears state on logout', async () => {
    mockLogout.mockResolvedValue({});

    useAuthStore.setState({
      isAuthenticated: true,
      role: 'vendor',
      email: 'vendor@test.com',
      token: 'xyz',
    });

    await useAuthStore.getState().logout();
    const state = useAuthStore.getState();
    expect(state.isAuthenticated).toBe(false);
    expect(state.role).toBeNull();
    expect(state.email).toBe('');
    expect(state.token).toBeNull();
  });

  it('falls back to roleHint when user.role is missing', async () => {
    mockLogin.mockResolvedValue({
      access_token: 'jwt',
      user: null,
    });

    await useAuthStore.getState().login({ email: 'x@y.com', password: 'pass' }, 'vendor');
    const state = useAuthStore.getState();
    expect(state.role).toBe('vendor');
    expect(state.isAuthenticated).toBe(true);
  });
});
