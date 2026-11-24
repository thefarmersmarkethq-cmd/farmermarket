import fs from 'node:fs';

const origin = new URL(process.argv[2] || 'http://127.0.0.1:5174').origin;
async function read(path) {
  const response = await fetch(origin + path, { signal: AbortSignal.timeout(30000), headers: { Accept: 'application/json' }, cache: 'no-store' });
  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;
  return { status: response.status, contentType, data };
}
const health = await read('/api/health/ready');
const products = await read('/api/products/');
const wallet = await read('/api/wallet/balance');
const category = Array.isArray(products.data) ? products.data[0]?.category : null;
const filtered = category ? await read('/api/products/?category=' + encodeURIComponent(category)) : null;
const report = {
  origin, checkedAt: new Date().toISOString(), mockDataUsed: false,
  scope: 'Read-only requests through the running frontend server, using the same /api paths as the browser. No authentication or mutations performed.',
  health: { status: health.status, json: health.contentType.includes('application/json'), readiness: health.data?.status, database: health.data?.database },
  products: { status: products.status, json: products.contentType.includes('application/json'), count: Array.isArray(products.data) ? products.data.length : null },
  protectedWallet: { status: wallet.status, json: wallet.contentType.includes('application/json'), authenticationEnforced: [401, 403].includes(wallet.status) },
  queryForwarding: { status: filtered?.status, categoryFilterApplied: !!filtered && Array.isArray(filtered.data) && filtered.data.length > 0 && filtered.data.every((product) => product.category === category) },
};
report.passed = health.status === 200 && health.data?.status === 'ready' && Array.isArray(products.data) && report.protectedWallet.authenticationEnforced && report.queryForwarding.categoryFilterApplied;
fs.mkdirSync('artifacts', { recursive: true });
fs.writeFileSync('artifacts/frontend-connection.json', JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
process.exitCode = report.passed ? 0 : 1;
