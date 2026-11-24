import { expect, it } from 'vitest';
import { getApiBaseUrl, shouldUseMockBackend } from '../../utils/backendConfig';

it('uses the same-origin proxy for the configured live backend', () => {
  expect(getApiBaseUrl()).toBe('/api');
  expect(getApiBaseUrl('https://fmlbackend.onrender.com/')).toBe('/api');
  expect(getApiBaseUrl('/api/')).toBe('/api');
  expect(getApiBaseUrl('https://custom-backend.example')).toBe('https://custom-backend.example');
});
it('keeps production connected to the real backend even if stale demo flags are enabled', () => {
  expect(shouldUseMockBackend({ DEV: false, VITE_USE_MOCK: 'true', VITE_DEMO_MODE: 'true' })).toBe(false);
  expect(shouldUseMockBackend({ DEV: true, VITE_USE_MOCK: 'true' })).toBe(true);
  expect(shouldUseMockBackend({ DEV: true, VITE_USE_MOCK: 'false', VITE_DEMO_MODE: 'false' })).toBe(false);
});
