const DEFAULT_BACKEND = 'https://fmlbackend.onrender.com';

export function getApiBaseUrl(configuredUrl) {
  const url = (configuredUrl || DEFAULT_BACKEND).replace(/\/+$/, '');
  return url === DEFAULT_BACKEND ? '/api' : url;
}

export function shouldUseMockBackend(environment) {
  return environment.DEV === true && (environment.VITE_USE_MOCK === 'true' || environment.VITE_DEMO_MODE === 'true');
}

export const API_BASE_URL = getApiBaseUrl(import.meta.env.VITE_API_URL);
export const USE_MOCK_BACKEND = shouldUseMockBackend(import.meta.env);
