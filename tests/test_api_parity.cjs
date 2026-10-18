/**
 * test_api_parity.cjs — Parity validation between farmermarket and fmlbackend
 */
const https = require('https');
const http = require('http');

const RENDER_BASE = 'https://fmlbackend.onrender.com';

function get(path, headers = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, RENDER_BASE);
    const req = https.get(url, { headers }, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });
    req.on('error', reject);
    req.setTimeout(15000, () => {
      req.destroy(new Error('Request timed out'));
    });
  });
}

async function runParityTests() {
  console.log('--- FARMERMARKET <-> FMLBACKEND API PARITY AUDIT ---');
  let passed = 0;
  let total = 0;

  async function check(name, fn) {
    total++;
    process.stdout.write(`[TEST ${total}] ${name}... `);
    try {
      await fn();
      console.log('PASS');
      passed++;
    } catch (err) {
      console.log(`FAIL: ${err.message}`);
    }
  }

  // 1. Check Root & Health
  await check('Health Endpoint /health', async () => {
    const res = await get('/health');
    if (res.status !== 200 || res.body.status !== 'healthy') {
      throw new Error(`Unexpected status ${res.status}: ${JSON.stringify(res.body)}`);
    }
  });

  // 2. Check Orders Detect Location
  await check('Geolocation Endpoint /orders/detect-location', async () => {
    const res = await get('/orders/detect-location');
    // May return 401 (auth required) or 200 if public; confirms endpoint exists!
    if (res.status !== 200 && res.status !== 401 && res.status !== 403) {
      throw new Error(`Endpoint not found or broken. Status: ${res.status}`);
    }
  });

  // 3. Check Logistics Pool
  await check('Logistics Pool /logistics/pool', async () => {
    const res = await get('/logistics/pool');
    // Requires rider/admin auth -> 401 or 403 confirms endpoint is active and mounted
    if (res.status !== 200 && res.status !== 401 && res.status !== 403) {
      throw new Error(`Endpoint not found. Status: ${res.status}`);
    }
  });

  // 4. Check Notifications Endpoint
  await check('Notifications /notifications/', async () => {
    const res = await get('/notifications/');
    // Requires auth -> 401 or 403 confirms endpoint is active
    if (res.status !== 200 && res.status !== 401 && res.status !== 403) {
      throw new Error(`Endpoint not found. Status: ${res.status}`);
    }
  });

  // 5. Check Auth Refresh Endpoint
  await check('Auth Refresh /auth/refresh', async () => {
    const res = await new Promise((resolve, reject) => {
      const payload = JSON.stringify({ refresh_token: 'dummy_refresh_token' });
      const req = https.request(new URL('/auth/refresh', RENDER_BASE), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload)
        }
      }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ status: res.statusCode, body: data }));
      });
      req.on('error', reject);
      req.write(payload);
      req.end();
    });
    // 401 expected for dummy token, confirming route exists
    if (res.status !== 401 && res.status !== 400 && res.status !== 200) {
      throw new Error(`Unexpected status ${res.status}: ${res.body}`);
    }
  });

  console.log(`\nParity Audit Complete: ${passed}/${total} passed.\n`);
  if (passed !== total) process.exit(1);
}

runParityTests();
