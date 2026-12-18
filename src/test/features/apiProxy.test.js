// @vitest-environment node
import fs from 'node:fs';
import { it, expect } from 'vitest';
import config from '../../../vite.config.js';

it('forwards frontend API paths before the SPA fallback on Vercel', () => {
  const deployment = JSON.parse(fs.readFileSync('vercel.json', 'utf8'));
  expect(deployment.rewrites.slice(0, 2)).toEqual([
    { source: '/api/:path*/', destination: 'https://fmlbackend.onrender.com/:path*/' },
    { source: '/api/:path*', destination: 'https://fmlbackend.onrender.com/:path*' },
  ]);
  expect(deployment.rewrites[2]).toEqual({ source: '/(.*)', destination: '/' });
  expect(deployment.headers.find((rule) => rule.source === '/api/:path*').headers).toContainEqual({ key: 'Cache-Control', value: 'private, no-store' });
});
it('uses the same backend proxy locally and preserves query parameters', () => {
  const proxy = config.server.proxy['/api'];
  expect(proxy.target).toBe('https://fmlbackend.onrender.com');
  expect(proxy.changeOrigin).toBe(true);
  expect(proxy.rewrite('/api/products/?category=Grains')).toBe('/products/?category=Grains');
  expect(proxy.rewrite('/api/auth/me')).toBe('/auth/me');
});
