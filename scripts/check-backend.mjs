import fs from 'node:fs';

const base = 'https://fmlbackend.onrender.com';
const schema = JSON.parse(fs.readFileSync('backend-openapi.json', 'utf8'));
const paths = Object.entries(schema.paths).filter(([, methods]) => methods.get).map(([route, methods]) => ({ route, requiresAuth: !!methods.get.security?.length }));
const results = [];
let publicProduct = null;
try { const response = await fetch(base + '/products/', { signal: AbortSignal.timeout(25000) }); if (response.ok) publicProduct = (await response.json())[0] || null; } catch { /* Record failures in the normal route checks below. */ }
let next = 0;
async function worker() {
  while (next < paths.length) {
    const { route, requiresAuth } = paths[next++];
    if (route === '/vendors/{vendor_id}' && !publicProduct?.vendor_id) { results.push({ route, requiresAuth, result: 'Not tested: the sampled public product has no linked vendor ID' }); continue; }
    const url = base + route.replace(/\{product_id\}/g, publicProduct?.id || '00000000-0000-4000-8000-000000000000').replace(/\{vendor_id\}/g, publicProduct?.vendor_id || '00000000-0000-4000-8000-000000000000').replace(/\{[^}]+\}/g, '00000000-0000-4000-8000-000000000000');
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(25000), redirect: 'follow' });
      const data = await response.json().catch(() => null);
      results.push({ route, status: response.status, requiresAuth, result: requiresAuth && [401, 403].includes(response.status) ? 'Authentication enforced; signed-in behavior untested' : response.ok ? 'Reachable' : 'Backend returned an error',
        ...(!requiresAuth && !response.ok && typeof data?.detail === 'string' ? { detail: data.detail } : {}),
        ...(route === '/health/ready' ? { readiness: { status: data?.status, database: data?.database } } : {}),
        responseShape: Array.isArray(data) ? { type: 'array', count: data.length, itemKeys: data[0] ? Object.keys(data[0]) : [] } : { type: typeof data, keys: data ? Object.keys(data) : [] } });
    } catch (err) { results.push({ route, requiresAuth, error: err.message }); }
  }
}
await Promise.all([worker(), worker(), worker()]);
const cors = [];
for (const origin of ['http://localhost:5173', 'http://127.0.0.1:5173', ...(process.argv[2] ? [process.argv[2]] : [])]) {
  try {
    const response = await fetch(base + '/orders/', { method: 'OPTIONS', headers: { Origin: origin, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'authorization,content-type,idempotency-key' }, signal: AbortSignal.timeout(15000) });
    cors.push({ origin, status: response.status, allowOrigin: response.headers.get('access-control-allow-origin'), allowMethods: response.headers.get('access-control-allow-methods'), allowHeaders: response.headers.get('access-control-allow-headers') });
  } catch (err) { cors.push({ origin, error: err.message }); }
}
const report = { backend: base, checkedAt: new Date().toISOString(), scope: 'Anonymous GET and CORS preflight only. No mutations, credentials, payments or account changes were submitted.', publicProductEvidence: { hasVendorId: !!publicProduct?.vendor_id, hasEmbeddedVendor: !!publicProduct?.vendor }, results: results.sort((a, b) => a.route.localeCompare(b.route)), cors };
fs.mkdirSync('artifacts', { recursive: true });
fs.writeFileSync('artifacts/backend-connectivity.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
