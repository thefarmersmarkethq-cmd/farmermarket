// Server-only Cowrywise Embed adapter. Never import into src/ or a browser bundle.
// The host backend must authenticate users and resolve owned account/wallet/product
// IDs from its database before calling these methods.
export function createCowrywiseClient({
  clientId = process.env.COWRYWISE_CLIENT_ID,
  clientSecret = process.env.COWRYWISE_CLIENT_SECRET,
  mode = process.env.COWRYWISE_MODE || 'sandbox',
  fetchImpl = fetch,
  now = Date.now,
} = {}) {
  if (!clientId || !clientSecret) throw new Error('Cowrywise credentials are not configured.');
  if (!['sandbox', 'production'].includes(mode)) throw new Error('Invalid Cowrywise mode.');
  const origin = 'https://' + mode + '.embed.cowrywise.com';
  let token;
  let expiresAt = 0;
  let tokenRequest;
  const parse = async (response) => {
    const result = await response.json().catch(() => null);
    if (!response.ok || !result || result.status === 'error' || result.errors) {
      // Do not expose provider bodies, credentials, or personal data to clients.
      throw Object.assign(new Error('Cowrywise request failed.'), { status: response.status || 502 });
    }
    return result;
  };
  const accessToken = async () => {
    if (token && now() < expiresAt) return token;
    if (!tokenRequest) {
      tokenRequest = (async () => {
        const response = await fetchImpl(origin + '/o/token/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({ grant_type: 'client_credentials', client_id: clientId, client_secret: clientSecret }),
          signal: AbortSignal.timeout(15000),
        });
        const auth = await parse(response);
        if (!auth.access_token || !Number.isFinite(Number(auth.expires_in)) || Number(auth.expires_in) <= 0) throw new Error('Invalid Cowrywise authentication response.');
        token = auth.access_token;
        expiresAt = now() + Math.max(0, Number(auth.expires_in) - 60) * 1000;
        return token;
      })().finally(() => { tokenRequest = null; });
    }
    return tokenRequest;
  };
  const send = async (path, body, idempotencyKey) => {
    if (body && !idempotencyKey) throw new Error('An idempotency key is required.');
    const bearer = await accessToken();
    const response = await fetchImpl(origin + '/api/v1' + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        Authorization: 'Bearer ' + bearer,
        ...(body && { 'Content-Type': 'application/x-www-form-urlencoded', 'Embed-Idempotency-Key': idempotencyKey }),
      },
      ...(body && { body: new URLSearchParams(body) }),
      signal: AbortSignal.timeout(20000),
    });
    if (response.status === 401) { token = null; expiresAt = 0; }
    // Never replay a monetary POST automatically; reconcile ambiguous outcomes.
    return parse(response);
  };
  const identifier = (value) => {
    if (typeof value !== 'string' || !value.trim()) throw new Error('A provider identifier is required.');
    return encodeURIComponent(value);
  };
  return {
    mode,
    async createSavings({ accountId, days, interestEnabled = false, idempotencyKey }) {
      identifier(accountId);
      if (!Number.isInteger(days) || days < 90) throw new Error('Savings must mature at least 90 days from creation.');
      if (typeof interestEnabled !== 'boolean') throw new Error('Invalid interest preference.');
      const result = await send('/savings', {
        account_id: accountId, currency_code: 'NGN', days: String(days), interest_enabled: interestEnabled ? '1' : '0',
      }, idempotencyKey);
      if (!result.data?.savings_id || !result.data?.product_code) throw new Error('Invalid Cowrywise savings response.');
      return result.data;
    },
    async listSavings(page = 1) {
      if (!Number.isSafeInteger(page) || page < 1) throw new Error('Invalid page.');
      // Backend must traverse pagination and select only savings owned by this user.
      return send('/savings?page=' + page + '&page_size=100');
    },
    async fundSavings({ walletId, productCode, amountKobo, idempotencyKey }) {
      const wallet = identifier(walletId);
      identifier(productCode);
      if (!Number.isSafeInteger(amountKobo) || amountKobo <= 0) throw new Error('Invalid savings amount.');
      const amount = String(Math.floor(amountKobo / 100)) + '.' + String(amountKobo % 100).padStart(2, '0');
      const result = await send('/wallets/' + wallet + '/transfer', {
        product_code: productCode, amount,
      }, idempotencyKey);
      if (!result.data?.id || !result.data?.status) throw new Error('Invalid Cowrywise transfer response.');
      return result.data;
    },
  };
}
