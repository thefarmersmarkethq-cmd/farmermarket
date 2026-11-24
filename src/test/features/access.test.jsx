import React, { Suspense } from 'react';
import { it, expect, beforeEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { AuthGuard } from '../../App';
import useAuthStore from '../../stores/useAuthStore';

beforeEach(() => {
  cleanup();
  useAuthStore.setState({ isAuthenticated: false, isAuthLoading: false, role: null, offline: false });
});
function portal() {
  render(<MemoryRouter initialEntries={['/farmer/dashboard']}>
    <Suspense fallback={<p>Loading…</p>}><Routes>
      <Route path="/farmer/dashboard" element={<AuthGuard requiredRole="vendor" loginPath="/farmer/login"><p>Private harvest data</p></AuthGuard>} />
      <Route path="/farmer/login" element={<p>Farmer sign in</p>} />
    </Routes></Suspense>
  </MemoryRouter>);
}
it('redirects anonymous visitors to the separate farmer login', async () => {
  portal();
  expect(await screen.findByText('Farmer sign in')).toBeInTheDocument();
  expect(screen.queryByText('Private harvest data')).not.toBeInTheDocument();
});
it('denies buyer sessions access to the farmer dashboard', async () => {
  useAuthStore.setState({ isAuthenticated: true, role: 'customer' });
  portal();
  expect(await screen.findByText('Unauthorised Access')).toBeInTheDocument();
  expect(screen.queryByText('Private harvest data')).not.toBeInTheDocument();
});
it('does not trust an offline vendor role for private access', async () => {
  useAuthStore.setState({ isAuthenticated: true, role: 'vendor', offline: true });
  portal();
  expect(await screen.findByText('Farmer sign in')).toBeInTheDocument();
});
it('allows the validated vendor role and excludes the dashboard from indexing', async () => {
  useAuthStore.setState({ isAuthenticated: true, role: 'vendor' });
  portal();
  expect(await screen.findByText('Private harvest data')).toBeInTheDocument();
  expect(document.querySelector('meta[name="robots"]').content).toBe('noindex, nofollow');
});
