import { savingsDays } from '../utils/savings';
/**
 * mock.js — Offline demo data layer for Farmers Market
 *
 * Used when `VITE_DEMO_MODE=true` is set. Every `request()` / `upload()` call
 * in api.js is routed here instead of hitting the network, so the entire UI can
 * be reviewed without a backend. Data is kept in-memory for the session so
 * create/update/delete mutations persist while you click around.
 *
 * Response shapes follow backend-api-spec.md so the frontend's existing
 * mapping logic (kobo -> naira, image_url -> image, etc.) works unchanged.
 */

import { getSession } from '../utils/session';

const DEMO_ROLE = (import.meta.env.VITE_DEMO_ROLE || 'customer').toLowerCase();
const DEMO_EMAIL = import.meta.env.VITE_DEMO_EMAIL || 'demo@farmersmarketltd.com';
const DEMO_NAME = import.meta.env.VITE_DEMO_NAME || 'Demo User';

// ---------------------------------------------------------------------------
// Seed data
// ---------------------------------------------------------------------------

let products = [
  { id: 'PRD-001', name: 'Ofada Rice', category: 'Grains', price: 1250000, stock: 40, origin: 'Ogun', description: 'Stone-free local Ofada rice, 5kg bag.', image_url: '/product_rice.png', status: 'Approved', vendor_id: 'VND-001' },
  { id: 'PRD-002', name: 'Fresh Tomatoes', category: 'Vegetables', price: 150000, stock: 120, origin: 'Kano', description: 'Vine-ripened plum tomatoes.', image_url: '/product_tomatoes.png', status: 'Approved', vendor_id: 'VND-002' },
  { id: 'PRD-003', name: 'White Yam', category: 'Tubers', price: 360000, stock: 75, origin: 'Benue', description: 'Soft, tasty puna yam per tuber.', image_url: '/product_yam.png', status: 'Approved', vendor_id: 'VND-001' },
  { id: 'PRD-004', name: 'Catfish (Fresh)', category: 'Protein', price: 420000, stock: 30, origin: 'Lagos', description: 'Live fresh catfish, approx 1kg.', image_url: '/product_catfish.png', status: 'Approved', vendor_id: 'VND-003' },
  { id: 'PRD-005', name: 'Plantain', category: 'Fruits', price: 90000, stock: 200, origin: 'Ekiti', description: 'Ripe plantain, sold per bunch.', image_url: '/product_yam.png', status: 'Pending Approval', vendor_id: 'VND-002' },
  { id: 'PRD-006', name: 'Maize', category: 'Grains', price: 280000, stock: 90, origin: 'Kaduna', description: 'Dried yellow maize, 5kg.', image_url: '/product_rice.png', status: 'Approved', vendor_id: 'VND-003' },
  { id: 'PRD-007', name: 'Okra', category: 'Vegetables', price: 75000, stock: 150, origin: 'Oyo', description: 'Fresh green okra per kg.', image_url: '/product_tomatoes.png', status: 'Rejected', vendor_id: 'VND-002' },
  { id: 'PRD-008', name: 'Orange Sweet Potato', category: 'Tubers', price: 110000, stock: 60, origin: 'Sokoto', description: 'Vitamin-rich sweet potato per kg.', image_url: '/product_yam.png', status: 'Approved', vendor_id: 'VND-001' },
];

let vendors = [
  { id: 'VND-001', full_name: 'Adebayo Farms', display_name: 'Adebayo Farms', email: 'adebayo@farmersmarketltd.com', location: 'Abeokuta, Ogun', products_count: 18, rating: 4.6, status: 'Active' },
  { id: 'VND-002', full_name: 'Kano Fresh Co.', display_name: 'Kano Fresh Co.', email: 'kano@farmersmarketltd.com', location: 'Kano, Kano', products_count: 24, rating: 4.2, status: 'Active' },
  { id: 'VND-003', full_name: 'Lagos Catch', display_name: 'Lagos Catch', email: 'lagos@farmersmarketltd.com', location: 'Lagos Island, Lagos', products_count: 9, rating: 3.8, status: 'Pending Approval' },
  { id: 'VND-004', full_name: 'Benue Roots', display_name: 'Benue Roots', email: 'benue@farmersmarketltd.com', location: 'Makurdi, Benue', products_count: 31, rating: 4.9, status: 'Suspended' },
];

const savingsGoals = [];
const savingsWallets = new Map();
const shoppingWallets = new Map();
const walletPayments = new Map();
const orderRequests = new Map();
const registeredProfiles = new Map();

let categories = ['Grains', 'Vegetables', 'Protein', 'Tubers', 'Fruits', 'Oil'];

let config = {
  platform_fees: 5,
  delivery_base_fee: 85000,
  delivery_express_fee: 150000,
  gateway_mode: 'Sandbox',
  signup_bonus: 50000,
  farmer_rewards_rate: 2,
};

let transactions = [
  { id: 'TRX-1001', user_email: 'amara@mail.com', type: 'TopUp', amount_kobo: 1000000, created_at: new Date(Date.now() - 86400000 * 2).toISOString(), status: 'Success', reference: 'PAY-9981' },
  { id: 'TRX-1002', user_email: 'amara@mail.com', type: 'Purchase', amount_kobo: 1250000, created_at: new Date(Date.now() - 86400000).toISOString(), status: 'Success', reference: 'ORD-2001' },
  { id: 'TRX-1003', user_email: 'chidi@mail.com', type: 'TopUp', amount_kobo: 500000, created_at: new Date().toISOString(), status: 'Pending', reference: 'PAY-9982' },
];

let disputes = [
  { id: 'DSP-001', order_id: 'ORD-2001', reason: 'Item arrived spoiled', status: 'Open', created_at: new Date(Date.now() - 86400000).toISOString(), notes: [], evidence: [] },
  { id: 'DSP-002', order_id: 'ORD-2002', reason: 'Wrong quantity delivered', status: 'Under Review', created_at: new Date(Date.now() - 3600000).toISOString(), notes: [], evidence: [] },
];

let hubs = [
  { name: 'Lagos Island', capacity: 50, eta: '2–4 hrs', zone: 'South West', lat: 6.4541, lng: 3.3947 },
  { name: 'Abuja FCT', capacity: 40, eta: '3–5 hrs', zone: 'North Central', lat: 9.0765, lng: 7.3986 },
  { name: 'Ibadan Central', capacity: 30, eta: '1–3 hrs', zone: 'South West', lat: 7.3775, lng: 3.947 },
];

let riders = [
  { id: 'RIDER-101', name: 'John Doe', phone: '08012345678', hub: 'Lagos Island', status: 'Active', assigned_order_id: null },
  { id: 'RIDER-102', name: 'Mike Smith', phone: '08123456789', hub: 'Abuja FCT', status: 'On Delivery', assigned_order_id: 'ORD-2002' },
  { id: 'RIDER-103', name: 'Samuel', phone: '07011223344', hub: 'Ibadan Central', status: 'Inactive', assigned_order_id: null },
];

const HUB_NAMES = ['Lagos Island', 'Abuja FCT', 'Ibadan Central', 'Kano Hub', 'Enugu Hub'];

// Build an order usable by BOTH the standard order views (order_items /
// total_kobo / customer) and the logistics views (customer_name / amount /
// pickup_hub / destination / items).
function buildOrder(o) {
  const items = o.items || [
    { name: 'Ofada Rice', quantity: 2, unit: 'bag' },
    { name: 'Fresh Tomatoes', quantity: 1, unit: 'kg' },
  ];
  const orderItems = items.map((it) => ({
    product_id: it.product_id || o.product_id || 'PRD-001',
    products: { name: it.name },
    quantity: it.quantity,
    unit_price_kobo: it.unit_price || o.unit_price_kobo || 625000,
  }));
  const totalKobo = o.total_kobo || orderItems.reduce((s, it) => s + it.unit_price_kobo * it.quantity, 0);
  const customerName = o.customer_name || 'Amara Okafor';
  const destination = o.delivery_address || '14 Admiralty Way, Lekki, Lagos';
  const pickupHub = o.pickup_hub || HUB_NAMES[Math.floor(Math.random() * HUB_NAMES.length)];
  const consumerCoords = o.consumerCoords || { lat: 6.45 + Math.random() * 0.08, lng: 3.38 + Math.random() * 0.08 };
  return {
    id: o.id,
    created_at: o.created_at || new Date().toISOString(),
    status: o.status || 'Processing',
    total_kobo: totalKobo,
    delivery_address: destination,
    payment_status: o.payment_status || 'Paid',
    customer: { full_name: customerName, email: o.customer_email || 'amara@mail.com' },
    customer_name: customerName,
    amount: Math.round(totalKobo / 100),
    pickup_hub: pickupHub,
    destination,
    consumerCoords,
    rider_id: o.rider_id || null,
    order_items: orderItems,
    items,
  };
}

let orders = [
  buildOrder({ id: 'ORD-2001', status: 'Processing', customer_name: 'Amara Okafor', delivery_address: '14 Admiralty Way, Lekki, Lagos', pickup_hub: 'Lagos Island', consumerCoords: { lat: 6.4281, lng: 3.493 }, unit_price_kobo: 625000, created_at: new Date(Date.now() - 86400000).toISOString() }),
  buildOrder({ id: 'ORD-2002', status: 'In Transit', customer_name: 'Chidi Eze', delivery_address: '22 Gana Street, Maitama, Abuja', pickup_hub: 'Abuja FCT', consumerCoords: { lat: 9.0765, lng: 7.3986 }, unit_price_kobo: 420000, created_at: new Date(Date.now() - 3600000).toISOString(), rider_id: 'RIDER-102' }),
  buildOrder({ id: 'ORD-2003', status: 'Delivered', customer_name: 'Binta Yusuf', delivery_address: '5 Awolowo Road, Ikoyi, Lagos', pickup_hub: 'Lagos Island', consumerCoords: { lat: 6.45, lng: 3.47 }, unit_price_kobo: 360000, created_at: new Date().toISOString(), delivered_at: new Date().toISOString() }),
  buildOrder({ id: 'ORD-2004', status: 'Cancelled', customer_name: 'Tunde Bello', delivery_address: '10 Bodija Road, Ibadan', pickup_hub: 'Ibadan Central', consumerCoords: { lat: 7.3775, lng: 3.947 }, unit_price_kobo: 280000, created_at: new Date(Date.now() - 86400000 * 6).toISOString() }),
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const genId = (prefix) => `${prefix}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
const simDelay = () => delay(120 + Math.random() * 280);

function findById(list, id) {
  return list.find((x) => x.id === id);
}

// ---------------------------------------------------------------------------
// Router
// ---------------------------------------------------------------------------

/**
 * Resolve a mock response for a given method + path.
 * @returns {Promise<any>}
 */
export async function mockRequest(method, path, body = {}, options = {}) {
  await simDelay();
  const m = method.toUpperCase();
  const idMatch = (re) => path.match(re);

  const session = getSession();
  const owner = session.email;
  const requireRole = (role) => { if (!session.isAuthenticated || session.role !== role) throw { status: 403, detail: 'Access denied.' }; };

  // ── Auth ──────────────────────────────────────────────────────────────
  if (m === 'POST' && path === '/auth/login') {
    const role = body.expected_role || body.role || DEMO_ROLE;
    const email = body.email || DEMO_EMAIL;
    const name = (email && email.includes('@')) ? email.split('@')[0] : DEMO_NAME;
    const fullName = name.charAt(0).toUpperCase() + name.slice(1);
    return {
      access_token: 'demo-jwt-token',
      user: {
        id: 'USR-DEMO',
        email,
        role,
        full_name: fullName,
        ...registeredProfiles.get(email),
      },
    };
  }
  if (m === 'GET' && path === '/auth/me') {
    const session = getSession();
    const email = (session && session.email) ? session.email : DEMO_EMAIL;
    const role = (session && session.role) ? session.role : DEMO_ROLE;
    const name = (session && session.name) ? session.name : (email.includes('@') ? email.split('@')[0] : DEMO_NAME);
    const fullName = typeof name === 'string' && name.length > 0 ? name.charAt(0).toUpperCase() + name.slice(1) : DEMO_NAME;
    return {
      id: 'USR-DEMO',
      email,
      role,
      full_name: fullName,
    };
  }
  if (m === 'POST' && path === '/auth/register') {
    registeredProfiles.set(body.email, { full_name: body.full_name, account_type: body.account_type, business_name: body.business_name, business_phone: body.business_phone });
    return { success: true };
  }
  if (m === 'POST' && ['/auth/logout', '/auth/register', '/auth/send-otp', '/auth/verify-otp', '/auth/forgot-password', '/auth/reset-password'].includes(path)) {
    return { success: true, message: 'Success' };
  }
  if (m === 'PATCH' && path === '/auth/profile') {
    return { email: DEMO_EMAIL, full_name: body.full_name || DEMO_NAME, ...body };
  }

  // ── Products ──────────────────────────────────────────────────────────
  if (m === 'GET' && path === '/products/') return products.filter((p) => p.status === 'Approved' && Number(p.stock) > 0);
  if (m === 'GET' && path === '/admin/products') { requireRole('admin'); return structuredClone(products); }
  if (m === 'GET' && path === '/vendors/me/products') { requireRole('vendor'); return structuredClone(products.filter((p) => p.vendor_id === 'VND-001')); }
  if (m === 'POST' && path === '/products/') {
    requireRole('vendor');
    const np = { ...body, id: genId('PRD'), status: 'Pending Approval', vendor_id: 'VND-001', image_url: body.image_url || '/product_rice.png' };
    products = [np, ...products];
    return np;
  }
  let pm = idMatch(/^\/products\/([^/]+)\/status$/);
  if (m === 'PATCH' && pm) {
    const p = findById(products, pm[1]);
    requireRole('admin');
    if (!p) throw { status: 404, detail: 'Product not found.' };
    if (body.status === 'Approved' && p.stock <= 0) throw { status: 422, detail: 'Set available stock before publishing.' };
    p.status = body.status;
    return p || {};
  }
  pm = idMatch(/^\/products\/([^/]+)\/image$/);
  if (m === 'PATCH' && pm) {
    const p = findById(products, pm[1]);
    if (p) p.image_url = body.image_url;
    return p || {};
  }
  pm = idMatch(/^\/products\/([^/]+)$/);
  if (m === 'GET' && pm) return findById(products, pm[1]) || products[0];
  if (m === 'PATCH' && pm) {
    const p = findById(products, pm[1]);
    if (session.role !== 'admin' && (session.role !== 'vendor' || p?.vendor_id !== 'VND-001')) throw { status: 403, detail: 'Access denied.' };
    if (p) Object.assign(p, body, session.role === 'vendor' ? { status: 'Pending Approval' } : {});
    return p || {};
  }
  if (m === 'DELETE' && pm) {
    products = products.filter((p) => p.id !== pm[1]);
    return {};
  }

  // Demo-only savings; in-memory data, never a production money ledger.
  if (path.startsWith('/savings')) {
    requireRole('customer');
    if (m === 'GET' && path === '/savings/status') return { enabled: true, account_ready: true, mode: 'sandbox' };
    if (m === 'GET' && path === '/savings/') return structuredClone(savingsGoals.filter((g) => g.owner === owner));
    if (m === 'POST' && path === '/savings/') {
      savingsDays(body.target_date);
      if (!body.name?.trim() || !Number.isSafeInteger(body.target_amount_kobo) || body.target_amount_kobo <= 0) throw { status: 422, detail: 'Invalid savings goal.' };
      const goal = { id: genId('SVG'), owner, name: body.name.trim(), target_amount_kobo: body.target_amount_kobo, balance_kobo: 0, maturity_date: body.target_date, interest_enabled: body.interest_enabled, status: 'active' };
      savingsGoals.push(goal);
      return structuredClone(goal);
    }
    const match = path.match(/^\/savings\/([^/]+)\/fund$/);
    if (m === 'POST' && match) {
      const goal = savingsGoals.find((g) => g.id === match[1] && g.owner === owner);
      if (!goal) throw { status: 404, detail: 'Goal not found.' };
      const amount = body.amount_kobo;
      if (!Number.isSafeInteger(amount) || amount <= 0) throw { status: 422, detail: 'Invalid amount.' };
      const balance = savingsWallets.get(owner) ?? 2500000;
      if (amount > balance) throw { status: 422, detail: 'Insufficient Cowrywise sandbox wallet balance.' };
      goal.balance_kobo += amount;
      savingsWallets.set(owner, balance - amount);
      return { status: 'success', reference: genId('SAVETX') };
    }
    throw { status: 404, detail: 'Savings endpoint not found.' };
  }

  // ── Orders ────────────────────────────────────────────────────────────
  if (m === 'GET' && path === '/orders/') return session.role === 'customer' ? orders.filter((order) => order.customer.email === owner) : orders;
  if (m === 'POST' && path === '/orders/') {
    if (!session.isAuthenticated) throw { status: 401, detail: 'Please sign in.' };
    if (!Array.isArray(body.items) || !body.items.length) throw { status: 422, detail: 'Your cart is empty.' };
    const requestKey = owner + ':' + options.idempotencyKey;
    if (options.idempotencyKey && orderRequests.has(requestKey)) {
      const prior = orderRequests.get(requestKey);
      if (prior.signature !== JSON.stringify(body)) throw { status: 409, detail: 'This checkout reference has already been used.' };
      return prior.result;
    }
    if (!body.delivery_address || body.delivery_address.trim().length < 10) throw { status: 422, detail: 'Enter a full delivery address.' };
    const delivery = body.delivery_type === 'express' ? 150000 : 85000;
    const total = body.items.reduce((sum, item) => {
      const product = products.find((p) => p.id === item.product_id && p.status === 'Approved');
      if (!product || !Number.isSafeInteger(item.quantity) || item.quantity <= 0 || item.quantity > product.stock) throw { status: 422, detail: 'A cart item is unavailable.' };
      return sum + product.price * item.quantity;
    }, delivery);
    const balance = shoppingWallets.get(owner) ?? 2500000;
    if (total > balance) throw { status: 422, detail: 'Insufficient wallet balance.' };
    const orderItems = body.items.map((item) => { const product = products.find((p) => p.id === item.product_id); return { ...item, name: product.name, unit_price: product.price }; });
    const o = buildOrder({ ...body, items: orderItems, id: genId('ORD'), status: 'Processing', customer_name: 'Demo Customer', customer_email: owner, total_kobo: total });
    shoppingWallets.set(owner, balance - total);
    for (const item of body.items) products.find((p) => p.id === item.product_id).stock -= item.quantity;
    transactions.unshift({ id: genId('TRX'), user_email: owner, type: 'Purchase', amount_kobo: total, reference: o.id, status: 'Success', created_at: new Date().toISOString() });
    orders = [o, ...orders];
    const result = { order_id: o.id, total_kobo: total, status: o.status };
    if (options.idempotencyKey) orderRequests.set(requestKey, { signature: JSON.stringify(body), result });
    return result;
  }
  const cancelMatch = path.match(/^\/orders\/([^/]+)\/(cancel|status)$/);
  if (cancelMatch && ((m === 'POST' && cancelMatch[2] === 'cancel') || (m === 'PATCH' && body.status === 'Cancelled'))) {
    const order = orders.find((o) => o.id === cancelMatch[1] && o.customer.email === owner);
    if (!order) throw { status: 404, detail: 'Order not found.' };
    if (order.status === 'Cancelled') return { status: 'Cancelled' };
    if (!['Pending', 'Processing'].includes(order.status)) throw { status: 409, detail: 'This order can no longer be cancelled.' };
    order.status = 'Cancelled';
    shoppingWallets.set(owner, (shoppingWallets.get(owner) ?? 2500000) + order.total_kobo);
    for (const item of order.order_items) { const product = products.find((p) => p.id === item.product_id); if (product) product.stock += item.quantity; }
    transactions.unshift({ id: genId('TRX'), user_email: owner, type: 'Refund', amount_kobo: order.total_kobo, reference: order.id, status: 'Success', created_at: new Date().toISOString() });
    return { status: 'Cancelled' };
  }
  let om = idMatch(/^\/orders\/([^/]+)\/status$/);
  if (m === 'PATCH' && om) {
    const o = findById(orders, om[1]);
    if (o) o.status = body.status;
    return {};
  }
  om = idMatch(/^\/orders\/([^/]+)$/);
  if (m === 'GET' && om) return findById(orders, om[1]) || orders[0];

  // ── Vendors ───────────────────────────────────────────────────────────
  if (m === 'GET' && path === '/vendors/') return vendors;
  if (m === 'GET' && path === '/vendors/me/profile') {
    return {
      id: 'VND-001', email: DEMO_EMAIL, full_name: 'Adebayo Farms', display_name: 'Adebayo Farms',
      bio: 'Family-run farm in Ogun state.', farm_name: 'Adebayo Farms', location: 'Abeokuta, Ogun',
      fulfillment_hub: 'Lagos Island', order_cutoff: '18:00', bank_name: 'GTBank',
      account_number: '0123456789', account_name: 'Adebayo Farms', phone: '08000000000',
      status: 'Active', rating: 4.6, products_count: 18,
    };
  }
  if (m === 'PATCH' && path === '/vendors/me/profile') return { ...body, id: 'VND-001', status: 'Active', rating: 4.6, products_count: 18 };
  let vm = idMatch(/^\/vendors\/([^/]+)\/status$/);
  if (m === 'PATCH' && vm) {
    const v = findById(vendors, vm[1]);
    if (v) v.status = body.status;
    return {};
  }
  vm = idMatch(/^\/vendors\/([^/]+)$/);
  if (m === 'GET' && vm) {
    const v = findById(vendors, vm[1]) || vendors[0];
    return { ...v, products: products.filter((p) => p.vendor_id === v.id) };
  }
  if (m === 'PATCH' && vm) {
    const v = findById(vendors, vm[1]);
    if (v) Object.assign(v, body);
    return v || {};
  }

  // ── Admin ─────────────────────────────────────────────────────────────
  if (m === 'GET' && path === '/admin/config') return config;
  if (m === 'PATCH' && path === '/admin/config') {
    config = { ...config, ...body };
    return {};
  }
  if (m === 'GET' && path === '/admin/categories') return categories;
  if (m === 'POST' && path === '/admin/categories') {
    if (!categories.includes(body.name)) categories = [...categories, body.name];
    return categories;
  }
  if (m === 'DELETE' && path === '/admin/categories') {
    categories = categories.filter((c) => c !== body.name);
    return categories;
  }

  // ── Wallet ────────────────────────────────────────────────────────────
  if (path.startsWith('/wallet/')) {
    if (!session.isAuthenticated) throw { status: 401, detail: 'Please sign in.' };
    if (!shoppingWallets.has(owner)) shoppingWallets.set(owner, 2500000);
  }
  if (m === 'GET' && path === '/wallet/balance') return { balance_kobo: shoppingWallets.get(owner) };
  if (m === 'POST' && path === '/wallet/topup') throw { status: 400, detail: 'Initialize and verify a payment before funding your wallet.' };
  if (m === 'GET' && path === '/wallet/history') return transactions.filter((tx) => tx.user_email === owner);
  if (m === 'POST' && path === '/wallet/payout') return { status: 'Pending' };
  if (m === 'POST' && path === '/wallet/paystack/init') {
    if (!Number.isSafeInteger(body.amount_kobo) || body.amount_kobo < 10000) throw { status: 422, detail: 'Minimum top-up is ₦100.' };
    const reference = genId('DEMO-PAY');
    walletPayments.set(reference, { owner, amount: body.amount_kobo, verified: false });
    return { reference, mode: 'sandbox' };
  }
  if (m === 'POST' && path === '/wallet/paystack/verify') {
    const payment = walletPayments.get(body.reference);
    if (!payment || payment.owner !== owner) throw { status: 404, detail: 'Payment not found.' };
    if (payment.amount !== body.amount_kobo) throw { status: 422, detail: 'Payment amount does not match.' };
    if (!payment.verified) {
      payment.verified = true;
      shoppingWallets.set(owner, shoppingWallets.get(owner) + payment.amount);
      transactions.unshift({ id: genId('TRX'), user_email: owner, type: 'TopUp', amount_kobo: payment.amount, reference: body.reference, status: 'Success', created_at: new Date().toISOString() });
    }
    return { status: 'success' };
  }

  // ── Analytics ─────────────────────────────────────────────────────────
  if (m === 'GET' && path === '/analytics/') {
    return {
      revenue: { gmv_kobo: 1850000000 },
      orders: { total: 150 },
      vendors: { active: 25, pending_approval: 5 },
      customers: { total: 300 },
    };
  }
  if (m === 'GET' && path === '/analytics/revenue') {
    return [
      { period: 'Jan', gmv_kobo: 120000000 },
      { period: 'Feb', gmv_kobo: 150000000 },
      { period: 'Mar', gmv_kobo: 180000000 },
      { period: 'Apr', gmv_kobo: 210000000 },
      { period: 'May', gmv_kobo: 240000000 },
      { period: 'Jun', gmv_kobo: 270000000 },
    ];
  }
  if (m === 'GET' && path === '/analytics/vendors') {
    return vendors.map((v) => ({ vendor_id: v.id, name: v.display_name, revenue_kobo: 50000000 * (v.rating || 1), orders: Math.round(v.products_count * 3) }));
  }

  // ── Logistics ─────────────────────────────────────────────────────────
  if (m === 'GET' && path === '/logistics/hubs') return hubs;
  if (m === 'POST' && path === '/logistics/hubs') {
    hubs = [...hubs, { name: body.name, capacity: body.capacity || 30, eta: body.eta || '2–4 hrs', zone: body.zone || 'South West' }];
    return hubs;
  }
  if (m === 'DELETE' && path === '/logistics/hubs') {
    hubs = hubs.filter((h) => h.name !== body.name);
    return hubs;
  }
  if (m === 'GET' && path === '/logistics/riders') return riders;
  if (m === 'POST' && path === '/logistics/riders') {
    const nr = { id: genId('RIDER'), status: 'Active', assigned_order_id: null, ...body };
    riders = [...riders, nr];
    return nr;
  }
  let rm = idMatch(/^\/logistics\/riders\/([^/]+)\/assign$/);
  if (m === 'POST' && rm) {
    const r = findById(riders, rm[1]);
    if (r) { r.assigned_order_id = body.order_id; r.status = 'On Delivery'; }
    return {};
  }
  rm = idMatch(/^\/logistics\/riders\/([^/]+)$/);
  if (m === 'PATCH' && rm) {
    const r = findById(riders, rm[1]);
    if (r) Object.assign(r, body);
    return r || {};
  }
  if (m === 'DELETE' && rm) {
    riders = riders.filter((r) => r.id !== rm[1]);
    return {};
  }
  // Active deliveries reuses /orders/ filtered by the caller
  if (m === 'GET' && path === '/orders/' && false) return orders;

  // ── Disputes ──────────────────────────────────────────────────────────
  if (m === 'GET' && path === '/disputes/') return disputes;
  if (m === 'POST' && path === '/disputes/') {
    const nd = { id: genId('DSP'), status: 'Open', notes: [], evidence: [], ...body };
    disputes = [nd, ...disputes];
    return nd;
  }
  let dm = idMatch(/^\/disputes\/([^/]+)\/(notes|evidence|resolve)$/);
  if (m === 'POST' && dm) return {};
  dm = idMatch(/^\/disputes\/([^/]+)$/);
  if (m === 'GET' && dm) return findById(disputes, dm[1]) || disputes[0];

  // ── Fallback: return empty / benign payload so UI doesn't crash ───────
  console.warn(`[mock] Unhandled ${m} ${path} — returning empty payload`);
  return {};
}

/** Simulate a successful image upload (returns a fake public URL). */
export function mockUpload() {
  return Promise.resolve({ url: '/product_rice.png', path: 'mock/product_rice.png' });
}

export { DEMO_ROLE, DEMO_EMAIL, DEMO_NAME };
