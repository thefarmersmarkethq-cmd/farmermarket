/**
 * api.js — Centralised API service layer for Farmers Market
 *
 * Provides a thin wrapper around the native fetch API with:
 *  - Base URL from VITE_API_URL environment variable
 *  - Automatic Bearer token injection via session utility
 *  - Exponential backoff retry on transient failures
 *  - Response shape validation guards
 *  - 401 response interception (redirect to login)
 *  - Grouped methods for all backend endpoints
 *
 * Usage:
 *   import api from '../services/api';
 *   const products = await api.products.list();
 *   const loginRes  = await api.auth.login(email, password);
 */

import { getSession, clearSession, getRefreshToken, setTokens } from '../utils/session';
import { enqueue } from '../utils/offlineQueue';
import { mockRequest, mockUpload } from './mock';

/** Backend connection mode: Set VITE_USE_MOCK=true (or legacy VITE_DEMO_MODE=true) to run offline, otherwise connect to live FastAPI backend. */
const DEMO_MODE = import.meta.env.VITE_USE_MOCK === 'true' || import.meta.env.VITE_DEMO_MODE === 'true';

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

const BASE_URL = (import.meta.env.VITE_API_URL || 'https://fmlbackend.onrender.com').replace(/\/+$/, '');

/** Default retry policy */
const RETRY_CONFIG = {
  maxRetries: 3,
  baseDelayMs: 1000,
  /** HTTP status codes that warrant a retry */
  retryableStatuses: [0, 408, 429, 500, 502, 503, 504],
};

let refreshPromise = null;

/**
 * Silently exchange the refresh token for a new access token.
 * Multiple concurrent 401s reuse the same in-flight refresh promise.
 * @returns {Promise<string|null>} The new access token or null
 */
async function silentRefresh() {
  if (refreshPromise) return refreshPromise;
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${BASE_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });
      if (!res.ok) {
        throw new Error('Refresh failed');
      }
      const data = await res.json();
      if (data?.access_token) {
        setTokens(data.access_token, data.refresh_token);
        return data.access_token;
      }
      return null;
    } catch {
      clearSession();
      window.dispatchEvent(new CustomEvent('auth:expired'));
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

// ---------------------------------------------------------------------------
// Retry helper
// ---------------------------------------------------------------------------

/**
 * Sleep for `ms` milliseconds.
 * @param {number} ms
 * @returns {Promise<void>}
 */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Determine whether a response should be retried.
 * @param {{ status: number }} error-like object
 * @returns {boolean}
 */
const isRetryable = (err) => {
  if (!err || typeof err !== 'object') return false;
  return RETRY_CONFIG.retryableStatuses.includes(err.status);
};

// ---------------------------------------------------------------------------
// Response shape validation
// ---------------------------------------------------------------------------

/**
 * Validate that the API response has the expected shape.
 * Logs a warning if the shape is unexpected (non-fatal in dev/demo).
 *
 * @param {any} data     - parsed JSON body
 * @param {string} label - human-readable endpoint label for logging
 * @param {'array'|'object'|'nullable-object'} [expectedShape]
 */
function validateResponseShape(data, label, expectedShape) {
  if (!expectedShape) return;

  let isValid = true;
  if (expectedShape === 'array') {
    isValid = Array.isArray(data);
  } else if (expectedShape === 'object') {
    isValid = data !== null && typeof data === 'object' && !Array.isArray(data);
  } else if (expectedShape === 'nullable-object') {
    isValid = data === null || (typeof data === 'object' && !Array.isArray(data));
  }

  if (!isValid) {
    console.warn(
      `[api] Response shape mismatch for "${label}": expected ${expectedShape}, got ${typeof data}`,
      data
    );
  }
}

// ---------------------------------------------------------------------------
// Generic request helper with retry & validation
// ---------------------------------------------------------------------------

/**
 * Internal request helper.
 * Automatically attaches the Bearer token, handles 401 responses,
 * retries on transient failures with exponential backoff, and
 * validates the response shape.
 *
 * @param {string} path     - URL path (e.g. "/auth/login")
 * @param {object} [options] - fetch options (method, body, headers, etc.)
 * @param {object} [retryOpts] - retry overrides
 * @returns {Promise<any>}   - Parsed JSON response
 */
async function request(path, options = {}, retryOpts = {}) {
  const {
    maxRetries = RETRY_CONFIG.maxRetries,
    baseDelayMs = RETRY_CONFIG.baseDelayMs,
  } = retryOpts;

  // Demo mode: short-circuit to the offline mock layer (no network).
  if (DEMO_MODE) {
    const method = options.method || 'GET';
    return mockRequest(method, path, options.body || {});
  }

  const session = getSession();
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  // Attach Bearer token if session exists
  if (session.isAuthenticated && session.token) {
    headers['Authorization'] = `Bearer ${session.token}`;
  }

  // Idempotency for non-idempotent writes: prevents duplicate orders/charges on retry
  const method = (options.method || 'GET').toUpperCase();
  if (['POST', 'PATCH'].includes(method) && (path.startsWith('/orders') || path.startsWith('/wallet') || path.startsWith('/savings') || path.startsWith('/disputes'))) {
    headers['Idempotency-Key'] = options.idempotencyKey || (globalThis.crypto?.randomUUID ? globalThis.crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  }

  // Build the full URL; handle query params in `options.params`
  let url = `${BASE_URL}${path}`;
  if (options.params) {
    const qs = new URLSearchParams();
    Object.entries(options.params).forEach(([key, val]) => {
      if (val !== undefined && val !== null && val !== '') {
        qs.append(key, String(val));
      }
    });
    const qStr = qs.toString();
    if (qStr) url += `?${qStr}`;
  }

  const fetchOptions = {
    method: options.method || 'GET',
    headers,
  };

  if (options.body) {
    fetchOptions.body = JSON.stringify(options.body);
  }

  // Special case: FormData (for file uploads) — do not set Content-Type
  if (options.formData) {
    delete headers['Content-Type'];
    fetchOptions.body = options.formData;
  }

  /** Track the last error for the final throw */
  let lastError = null;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      let response;
      try {
        response = await fetch(url, fetchOptions);
      } catch (err) {
        // Network error (offline, DNS failure, etc.)
        const networkErr = { status: 0, detail: `Network error: ${err.message}` };
        if (attempt < maxRetries && isRetryable(networkErr)) {
          lastError = networkErr;
          const delay = baseDelayMs * Math.pow(2, attempt) + Math.random() * 500;
          console.warn(`[api] Retry ${attempt + 1}/${maxRetries} for ${path} after ${Math.round(delay)}ms`);
          await sleep(delay);
          continue;
        }
        // Queue for replay when online
        // Never persist passwords or verification codes in the offline queue.
        if (!path.startsWith('/auth/')) {
          enqueue({ method: options.method || 'GET', url: path, body: options.body });
        }
        throw networkErr;
      }

      // Handle 401 — session expired / invalid token.
      if (response.status === 401) {
        const isAuthEndpoint =
          path.startsWith('/auth/login') ||
          path.startsWith('/auth/refresh') ||
          path.startsWith('/auth/logout') ||
          path.startsWith('/auth/register');

        if (!isAuthEndpoint) {
          const newToken = await silentRefresh();
          if (newToken) {
            fetchOptions.headers['Authorization'] = `Bearer ${newToken}`;
            const retried = await fetch(url, fetchOptions);
            if (retried.ok) {
              const contentType = retried.headers.get('content-type') || '';
              return contentType.includes('application/json') ? await retried.json() : { detail: await retried.text() };
            }
          }
        }

        clearSession();
        window.dispatchEvent(new CustomEvent('auth:expired'));
        throw { status: 401, detail: 'Session expired. Please log in again.' };
      }

      // Parse JSON body
      let data;
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        data = await response.json();
      } else {
        const text = await response.text();
        data = { detail: text };
      }

      if (!response.ok) {
        const error = {
          status: response.status,
          detail: data?.detail || data?.message || `Request failed with status ${response.status}`,
          data,
        };

        // Retry if this status is retryable
        if (attempt < maxRetries && isRetryable(error)) {
          lastError = error;
          const delay = baseDelayMs * Math.pow(2, attempt) + Math.random() * 500;
          console.warn(`[api] Retry ${attempt + 1}/${maxRetries} for ${path} after ${Math.round(delay)}ms (status ${response.status})`);
          await sleep(delay);
          continue;
        }

        throw error;
      }

      // Optional: validate response shape
      if (options.expectedShape) {
        validateResponseShape(data, path, options.expectedShape);
      }

      return data;
    } catch (err) {
      // If this was a non-retryable error (like 401), re-throw immediately
      if (!isRetryable(err)) throw err;
      // Otherwise, save and retry (or throw if we exhausted attempts)
      lastError = err;
      if (attempt < maxRetries) {
        const delay = baseDelayMs * Math.pow(2, attempt) + Math.random() * 500;
        console.warn(`[api] Retry ${attempt + 1}/${maxRetries} for ${path} after ${Math.round(delay)}ms`);
        await sleep(delay);
      }
    }
  }

  // All retries exhausted
  throw lastError || { status: 0, detail: 'Request failed after multiple retries.' };
}

// ---------------------------------------------------------------------------
// Upload helper (multipart FormData)
// ---------------------------------------------------------------------------

/**
 * Upload a file to the server.
 *
 * @param {string} path - e.g. "/uploads/image"
 * @param {FormData} formData
 * @returns {Promise<any>}
 */
async function upload(path, formData) {
  if (DEMO_MODE) return mockUpload();

  const session = getSession();
  const headers = {};

  if (session.isAuthenticated && session.token) {
    headers['Authorization'] = `Bearer ${session.token}`;
  }

  let response = await fetch(`${BASE_URL}${path}`, {
    method: 'POST',
    headers,
    body: formData,
  });

  if (response.status === 401) {
    const newToken = await silentRefresh();
    if (newToken) {
      headers['Authorization'] = `Bearer ${newToken}`;
      response = await fetch(`${BASE_URL}${path}`, {
        method: 'POST',
        headers,
        body: formData,
      });
    }
  }

  if (response.status === 401) {
    clearSession();
    window.dispatchEvent(new CustomEvent('auth:expired'));
    throw { status: 401, detail: 'Session expired.' };
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw { status: response.status, detail: data?.detail || 'Upload failed', data };
  }
  return data;
}

// ---------------------------------------------------------------------------
// API method groups
// ---------------------------------------------------------------------------

const api = {
  // ─────────────── Auth ───────────────
  auth: {
    /**
     * Register a new user.
     * @param {{ email: string, password: string, full_name: string, role: string, phone?: string }} payload
     */
    register: (payload) => request('/auth/register', { method: 'POST', body: payload }),

    /**
     * Log in with email and password.
     * @param {{ email: string, password: string }} credentials
     */
    login: (credentials) => request('/auth/login', { method: 'POST', body: credentials }),

    /** Get the currently authenticated user's profile. */
    me: () => request('/auth/me'),

    /** Log out (invalidate session on server). */
    logout: () => request('/auth/logout', { method: 'POST' }),

    /**
     * Send a 4-digit OTP code to the user's email.
     * @param {{ email: string }} payload
     */
    sendOtp: (payload) => request('/auth/send-otp', { method: 'POST', body: payload }),

    /**
     * Verify a 4-digit OTP code.
     * @param {{ email: string, otp_code: string }} payload
     */
    verifyOtp: (payload) => request('/auth/verify-otp', { method: 'POST', body: payload }),

    /**
     * Initiate a password reset by sending a 6-digit OTP to the user's email.
     * @param {{ email: string }} payload
     */
    forgotPassword: (payload) => request('/auth/forgot-password', { method: 'POST', body: payload }),

    /**
     * Reset the user's password using the OTP received by email.
     * @param {{ email: string, otp_code: string, new_password: string }} payload
     */
    resetPassword: (payload) => request('/auth/reset-password', { method: 'POST', body: payload }),

    /**
     * Update the authenticated user's own profile details.
     * @param {{ full_name?: string, display_name?: string, bio?: string, phone?: string }} payload
     */
    updateProfile: (payload) => request('/auth/profile', { method: 'PATCH', body: payload }),

    /**
     * Refresh access token using Supabase refresh token.
     * @param {string} refreshToken
     */
    refreshToken: (refreshToken) =>
      request('/auth/refresh', { method: 'POST', body: { refresh_token: refreshToken } }),

    /**
     * Google OAuth2 Sign-In.
     * @param {string} idToken
     * @param {'customer'|'vendor'|'logist'|'rider'} [role]
     */
    googleLogin: (idToken, role = 'customer') =>
      request('/auth/google', { method: 'POST', body: { id_token: idToken, role } }),

    /**
     * Change user password.
     * @param {{ old_password: string, new_password: string }} payload
     */
    changePassword: (payload) =>
      request('/auth/change-password', { method: 'POST', body: payload }),
  },

  // ─────────────── Products ───────────────
  products: {
    /**
     * List all approved products (public).
     * @param {{ category?: string, search?: string, min_price?: number, max_price?: number, in_stock?: boolean }} [filters]
     */
    list: (filters = {}) => request('/products/', { params: filters }),

    // These authenticated endpoints must include unpublished farmer submissions.
    listSubmissions: () => request('/admin/products', { expectedShape: 'array' }),
    listMine: () => request('/vendors/me/products', { expectedShape: 'array' }),

    /** Get a single product by ID. */
    get: (id) => request(`/products/${encodeURIComponent(id)}`),

    /**
     * Create a new product listing (vendor/admin).
     * @param {{ name: string, category: string, price: number, stock: number, origin: string, description?: string, image_url?: string }} product
     */
    create: (product) => request('/products/', { method: 'POST', body: product }),

    /**
     * Update a product (vendor owns it / admin).
     * @param {string} id
     * @param {{ name?: string, category?: string, price?: number, stock?: number, origin?: string, description?: string, image_url?: string }} updates
     */
    update: (id, updates) => request(`/products/${encodeURIComponent(id)}`, { method: 'PATCH', body: updates }),

    /** Delete a product. */
    delete: (id) => request(`/products/${encodeURIComponent(id)}`, { method: 'DELETE' }),

    /**
     * Update product image URL.
     * @param {string} id
     * @param {string} imageUrl - public URL from POST /uploads/image
     */
    updateImage: (id, imageUrl) =>
      request(`/products/${encodeURIComponent(id)}/image`, { method: 'PATCH', body: { image_url: imageUrl } }),

    /**
     * Update product status (admin only).
     * @param {string} id
     * @param {string} status - "Approved" | "Pending Approval" | "Rejected"
     * @param {string} [reason]
     */
    updateStatus: (id, status, reason) =>
      request(`/products/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: { status, reason } }),

    /** Get product review summary */
    getSummary: (id) =>
      request('/products/reviews/summary', { params: { product_id: id } }),

    /** Batch retrieve products by ID array */
    getBatch: (ids) =>
      request('/products/batch', { method: 'POST', body: { ids } }),
  },

  // Cowrywise is accessed only through our authenticated backend.
  savings: {
    status: () => request('/savings/status', {}, { maxRetries: 0 }),
    list: () => request('/savings/', { expectedShape: 'array' }, { maxRetries: 0 }),
    create: (goal, idempotencyKey) => request('/savings/', {
      method: 'POST', body: goal, idempotencyKey,
    }, { maxRetries: 0 }),
    fund: (id, amountKobo, idempotencyKey) => request('/savings/' + encodeURIComponent(id) + '/fund', {
      method: 'POST', body: { amount_kobo: amountKobo }, idempotencyKey,
    }, { maxRetries: 0 }),
  },

  // ─────────────── Orders ───────────────
  orders: {
    /** List orders (role-filtered automatically). */
    list: () => request('/orders/'),

    /** Get a single order by ID. */
    get: (id) => request(`/orders/${encodeURIComponent(id)}`),

    /**
     * Place a new order (customer only).
     * @param {{ items: Array<{product_id: string, quantity: number, unit_price: number}>, delivery_address: string, delivery_type?: string, notes?: string }} order
     */
    place: (order) => request('/orders/', { method: 'POST', body: order }),

    /**
     * Update order status (vendor/admin/rider).
     * @param {string} id
     * @param {string} status - "Processing" | "In Transit" | "Delivered" | "Cancelled"
     * @param {string} [note]
     */
    updateStatus: (id, status, note) =>
      request(`/orders/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: { status, note } }),

    /** Cancel an order before transit. */
    cancel: (id, note) =>
      request(`/orders/${encodeURIComponent(id)}/cancel`, { method: 'POST', body: { note } }),

    /** Auto-detect user approximate city/coordinates by IP. */
    detectLocation: () =>
      request('/orders/detect-location'),

    /**
     * Driver updates live GPS coordinates for an active order.
     * @param {string} id
     * @param {{ latitude: number, longitude: number, speed?: number, heading?: number, accuracy?: number, provider?: string }} coords
     */
    updateLocation: (id, coords) =>
      request(`/orders/${encodeURIComponent(id)}/location`, { method: 'PATCH', body: coords }),

    /**
     * Assign a driver to an order.
     * @param {string} id
     * @param {string} driverId
     */
    assignDriver: (id, driverId) =>
      request(`/orders/${encodeURIComponent(id)}/assign-driver`, { method: 'PATCH', body: { driver_id: driverId } }),

    /** Get live tracking snapshot (ETA, distance, driver position) */
    getTracking: (id) =>
      request(`/orders/${encodeURIComponent(id)}/tracking`),

    /** Get historical route telemetry breadcrumbs */
    getTrackingHistory: (id) =>
      request(`/orders/${encodeURIComponent(id)}/tracking/history`),
  },

  // ─────────────── Vendors ───────────────
  vendors: {
    /** List all vendors (admin only). */
    list: () => request('/vendors/'),

    /** Get a vendor's public profile and approved products. */
    get: (id) => request(`/vendors/${encodeURIComponent(id)}`),

    /** Get the authenticated vendor's own profile. */
    getMyProfile: () => request('/vendors/me/profile'),

    /**
     * Update authenticated vendor's profile.
     * @param {{ full_name?: string, display_name?: string, bio?: string, farm_name?: string, location?: string, fulfillment_hub?: string, order_cutoff?: string, bank_name?: string, account_number?: string, account_name?: string, phone?: string }} profile
     */
    updateMyProfile: (profile) =>
      request('/vendors/me/profile', { method: 'PATCH', body: profile }),

    /**
     * Update vendor profile fields (admin only).
     * @param {string} id
     * @param {{ full_name?: string, display_name?: string, bio?: string, farm_name?: string, location?: string, email?: string, phone?: string, rating?: number, status?: string }} updates
     */
    update: (id, updates) =>
      request(`/vendors/${encodeURIComponent(id)}`, { method: 'PATCH', body: updates }),

    /**
     * Update vendor status (admin only).
     * @param {string} id
     * @param {string} status - "Active" | "Suspended" | "Pending Approval"
     * @param {string} [reason]
     */
    updateStatus: (id, status, reason) =>
      request(`/vendors/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: { status, reason } }),
  },

  // ─────────────── Admin ───────────────
  admin: {
    getConfig: () => request('/admin/config'),

    saveConfig: (config) =>
      request('/admin/config', { method: 'PATCH', body: config }),

    listCategories: () => request('/admin/categories'),

    addCategory: (name) =>
      request('/admin/categories', { method: 'POST', body: { name } }),

    removeCategory: (name) =>
      request('/admin/categories', { method: 'DELETE', body: { name } }),
  },

  // ─────────────── Wallet ───────────────
  wallet: {
    /** Get the authenticated user's wallet balance. */
    getBalance: () => request('/wallet/balance'),

    /**
     * Top up the wallet.
     * @param {number} amountKobo - amount in kobo (e.g. 500000 = ₦5,000)
     * @param {string} reference - payment gateway reference
     */
    topup: (amountKobo, reference) =>
      request('/wallet/topup', { method: 'POST', body: { amount_kobo: amountKobo, reference } }),

    /** Get wallet transaction history. */
    getHistory: () => request('/wallet/history'),

    /**
     * Request a payout to the vendor's bank account.
     * @param {{ amount_kobo: number }} payload
     */
    requestPayout: (payload) =>
      request('/wallet/payout', { method: 'POST', body: payload }),

    /**
     * Initialize a Paystack transaction for top-up.
     * @param {number} amountKobo
     */
    initPaystack: (amountKobo) =>
      request('/wallet/paystack/init', { method: 'POST', body: { amount_kobo: amountKobo } }, { maxRetries: 0 }),

    /**
     * Verify a Paystack transaction and credit wallet.
     * @param {{ amount_kobo: number, reference: string }} payload
     */
    verifyPaystack: (payload) =>
      request('/wallet/paystack/verify', { method: 'POST', body: payload, idempotencyKey: `wallet-verify-${payload.reference}` }, { maxRetries: 0 }),

    /** Get list of supported commercial banks for payout */
    getBanks: () =>
      request('/wallet/banks'),

    /**
     * Resolve bank account name using NUBAN account number and bank code.
     * @param {string} accountNumber
     * @param {string} bankCode
     */
    resolveAccount: (accountNumber, bankCode) =>
      request('/wallet/resolve-account', { params: { account_number: accountNumber, bank_code: bankCode } }),
  },

  // ─────────────── Analytics (admin) ───────────────
  analytics: {
    /** Get platform KPI summary (admin only). */
    getKPI: () => request('/analytics/'),

    /**
     * Get revenue breakdown.
     * @param {string} [period] - "daily" | "weekly" | "monthly"
     */
    getRevenue: (period = 'monthly') => request('/analytics/revenue', { params: { period } }),

    /** Get vendor performance ranking (admin only). */
    getVendorPerformance: () => request('/analytics/vendors'),
  },

  // ─────────────── Uploads ───────────────
  uploads: {
    /**
     * Upload a product image.
     * @param {File} file - JPEG, PNG, or WebP image (max 5 MB)
     * @returns {Promise<{ url: string, path: string }>}
     */
    productImage: (file) => {
      const allowed = ['image/jpeg', 'image/png', 'image/webp'];
      if (!allowed.includes(file?.type)) {
        return Promise.reject({ status: 400, detail: 'Only JPEG, PNG, or WebP images are allowed.' });
      }
      if (file.size > 5 * 1024 * 1024) {
        return Promise.reject({ status: 400, detail: 'Image must be under 5 MB.' });
      }
      const formData = new FormData();
      formData.append('file', file);
      return upload('/uploads/image', formData);
    },

    /**
     * Delete an uploaded image by its public URL.
     * @param {string} url
     */
    deleteImage: (url) => request(`/uploads/image?url=${encodeURIComponent(url)}`, { method: 'DELETE' }),
  },

  // ─────────────── Logistics (admin & riders) ───────────────
  logistics: {
    /**
     * Get orders that are currently In Transit (active deliveries).
     * Falls back to all orders when backend does not support status filtering.
     * @param {{ status?: string }} [params]
     */
    getActiveDeliveries: (params = { status: 'In Transit' }) =>
      request('/orders/', { params }),

    /** List delivery hubs (admin only). Not yet implemented — store handles fallback. */
    getHubs: () => request('/logistics/hubs'),

    /**
     * Add a delivery hub.
     * @param {string} name
     * @param {{ capacity?: number, eta?: string, zone?: string }} config
     */
    addHub: (name, config = {}) =>
      request('/logistics/hubs', { method: 'POST', body: { name, ...config } }),

    /** Remove a delivery hub by name. */
    removeHub: (name) =>
      request('/logistics/hubs', { method: 'DELETE', body: { name } }),

    /** List all riders (admin only). */
    getRiders: () => request('/logistics/riders'),

    /**
     * Register a new rider.
     * @param {{ name: string, phone: string, hub: string, status?: string }} rider
     */
    addRider: (rider) =>
      request('/logistics/riders', { method: 'POST', body: rider }),

    /**
     * Update a rider's details.
     * @param {string} id
     * @param {{ name?: string, phone?: string, hub?: string, status?: string }} updates
     */
    updateRider: (id, updates) =>
      request(`/logistics/riders/${encodeURIComponent(id)}`, { method: 'PATCH', body: updates }),

    /** Remove a rider by ID. */
    removeRider: (id) =>
      request(`/logistics/riders/${encodeURIComponent(id)}`, { method: 'DELETE' }),

    /**
     * Assign a rider to an in-transit order.
     * @param {string} riderId
     * @param {string} orderId
     */
    assignRider: (riderId, orderId) =>
      request(`/logistics/riders/${encodeURIComponent(riderId)}/assign`, { method: 'POST', body: { order_id: orderId } }),

    /**
     * Verify or reject courier KYC onboarding documents.
     * @param {string} riderId
     * @param {{ status: 'Verified' | 'Rejected', reason?: string }} payload
     */
    verifyRiderKYC: (riderId, payload) =>
      request(`/logistics/riders/${encodeURIComponent(riderId)}/verify`, { method: 'PATCH', body: payload }),

    /** Get current authenticated rider's KYC data */
    getRiderKYC: () =>
      request('/logistics/rider/kyc'),

    /**
     * Submit rider KYC documentation for verification.
     * @param {{ license_url: string, vehicle_photo_url: string, face_photo_url: string, vehicle_type?: string, vehicle_plate?: string, emergency_contact?: string }} payload
     */
    submitKYC: (payload) =>
      request('/logistics/rider/kyc', { method: 'POST', body: payload }),

    /**
     * Toggle rider online/offline duty status.
     * @param {boolean} isOnline
     */
    setDuty: (isOnline) =>
      request('/logistics/rider/duty', { method: 'PATCH', body: { is_online: isOnline } }),

    /**
     * Fetch open delivery pool offers for couriers to claim.
     * @param {{ lat?: number, lng?: number, radius_km?: number }} [params]
     */
    getPool: (params = {}) =>
      request('/logistics/pool', { params }),

    /**
     * Courier claims an available delivery offer from the pool.
     * @param {string} orderId
     */
    acceptOrder: (orderId) =>
      request(`/logistics/orders/${encodeURIComponent(orderId)}/accept`, { method: 'POST' }),

    /**
     * Submit Proof of Delivery (POD) photo, recipient signature name, and notes.
     * @param {string} orderId
     * @param {{ image_url: string, recipient_name: string, notes?: string }} payload
     */
    submitPod: (orderId, payload) =>
      request(`/logistics/orders/${encodeURIComponent(orderId)}/pod`, { method: 'POST', body: payload }),

    /**
     * Find nearby active riders by GPS radius.
     * @param {number} lat
     * @param {number} lon
     * @param {number} [radiusKm]
     */
    getNearbyRiders: (lat, lon, radiusKm = 10) =>
      request('/logistics/riders/nearby', { params: { lat, lon, radius_km: radiusKm } }),

    /**
     * Customer rates courier performance.
     * @param {{ order_id: string, rating: number, feedback?: string }} payload
     */
    rateDriver: (payload) =>
      request('/logistics/rate-driver', { method: 'POST', body: payload }),
  },

  // ─────────────── Notifications ───────────────
  notifications: {
    /**
     * List current user notifications with unread count.
     * @param {boolean} [unreadOnly]
     * @param {number} [limit]
     * @param {number} [offset]
     */
    list: (unreadOnly = false, limit = 50, offset = 0) =>
      request('/notifications/', { params: { unread_only: unreadOnly, limit, offset } }),

    /** Mark a notification as read. */
    markRead: (id) =>
      request(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' }),

    /** Mark all unread notifications as read. */
    markAllRead: () =>
      request('/notifications/read-all', { method: 'PATCH' }),

    /** Dismiss or delete a notification. */
    dismiss: (id) =>
      request(`/notifications/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  },

  // ─────────────── Disputes ───────────────
  disputes: {
    /**
     * Open a dispute for an order.
     * @param {{ order_id: string, reason: string }} payload
     */
    create: (payload) => request('/disputes/', { method: 'POST', body: payload }),

    /** List disputes (role-filtered). */
    list: () => request('/disputes/'),

    /** Get a single dispute with notes and evidence. */
    get: (id) => request(`/disputes/${encodeURIComponent(id)}`),

    /**
     * Add a note to a dispute.
     * @param {string} disputeId
     * @param {string} noteText
     */
    addNote: (disputeId, noteText) =>
      request(`/disputes/${encodeURIComponent(disputeId)}/notes`, { method: 'POST', body: { note_text: noteText } }),

    /**
     * Add evidence to a dispute.
     * @param {string} disputeId
     * @param {{ file_url?: string, file_path?: string, file_type?: string, description?: string }} evidence
     */
    addEvidence: (disputeId, evidence) =>
      request(`/disputes/${encodeURIComponent(disputeId)}/evidence`, { method: 'POST', body: evidence }),

    /**
     * Resolve a dispute (admin only).
     * @param {string} disputeId
     * @param {string} outcome - "Refund Buyer" | "Release to Vendor" | "Split" | "Closed" | "Dismissed"
     * @param {string} notes
     */
    resolve: (disputeId, outcome, notes) =>
      request(`/disputes/${encodeURIComponent(disputeId)}/resolve`, {
        method: 'PATCH',
        body: { resolution_outcome: outcome, resolution_notes: notes },
      }),
  },
};

export default api;
