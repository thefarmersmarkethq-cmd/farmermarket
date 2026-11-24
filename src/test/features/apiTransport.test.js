import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import api from '../../services/api';
import { clearSession, setTokens } from '../../utils/session';
vi.mock('../../utils/session', () => ({ getSession: () => ({ isAuthenticated: true, token: 'access-token' }), getRefreshToken: () => 'refresh-token', clearSession: vi.fn(), setTokens: vi.fn() }));
const response = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json' } });
beforeEach(() => { vi.clearAllMocks(); sessionStorage.clear(); vi.stubGlobal('fetch', vi.fn()); });
afterEach(() => vi.unstubAllGlobals());
it('sends bearer authentication and a stable order reference to the configured backend', async () => {
  fetch.mockResolvedValue(response({ order_id: 'order' }));
  await api.orders.place({ items: [], delivery_address: 'Test address' }, 'order-attempt-1');
  expect(fetch).toHaveBeenCalledWith('/api/orders/', expect.objectContaining({ method: 'POST', headers: expect.objectContaining({ Authorization: 'Bearer access-token', 'Idempotency-Key': 'order-attempt-1' }) }));
});
it('preserves a real forbidden response after refreshing an expired token', async () => {
  fetch.mockResolvedValueOnce(response({ detail: 'Expired' }, 401)).mockResolvedValueOnce(response({ access_token: 'new-access', refresh_token: 'new-refresh' })).mockResolvedValueOnce(response({ detail: 'Vendor access required' }, 403));
  await expect(api.vendors.getMyProfile()).rejects.toMatchObject({ status: 403, detail: 'Vendor access required' });
  expect(setTokens).toHaveBeenCalledWith('new-access', 'new-refresh');
  expect(fetch.mock.calls[1][0]).toBe('/api/auth/refresh');
  expect(clearSession).not.toHaveBeenCalled();
});
it('rejects an HTML fallback page instead of treating it as a successful API response', async () => {
  fetch.mockResolvedValue(new Response('<html>App shell</html>', { status: 200, headers: { 'content-type': 'text/html' } }));
  await expect(api.wallet.initPaystack(10000)).rejects.toMatchObject({ status: 502, detail: 'The market service could not be reached. Please try again.' });
});
it('formats FastAPI validation errors into usable messages', async () => {
  fetch.mockResolvedValue(response({ detail: [{ loc: ['body', 'reference'], msg: 'Field required', type: 'missing' }] }, 422));
  await expect(api.wallet.requestPayout({ amount_kobo: 10000 })).rejects.toMatchObject({ status: 422, detail: 'body.reference: Field required' });
});
it('does not silently replay failed financial requests later', async () => {
  fetch.mockRejectedValue(new TypeError('Connection lost'));
  await expect(api.wallet.initPaystack(10000)).rejects.toMatchObject({ status: 0 });
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(sessionStorage.getItem('farmermarket_offline_queue')).toBeNull();
});
it('uploads dispute evidence as multipart rather than JSON', async () => {
  fetch.mockResolvedValue(response({ id: 'evidence' }));
  const file = new File(['photo'], 'proof.png', { type: 'image/png' });
  await api.disputes.addEvidence('dispute', { file, description: 'Delivery damage' });
  const [url, options] = fetch.mock.calls[0];
  expect(url).toBe('/api/disputes/dispute/evidence');
  expect(options.body).toBeInstanceOf(FormData);
  expect(options.body.get('file')).toBe(file);
  expect(options.headers['Content-Type']).toBeUndefined();
});
it('uses the documented cancellation route and rider hub field', async () => {
  fetch.mockImplementation(async () => response({ id: 'rider' }));
  await api.orders.cancel('order', 'Changed my mind');
  expect(fetch.mock.calls[0][0]).toBe('/api/orders/order/status');
  expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ status: 'Cancelled', note: 'Changed my mind' });
  await api.logistics.addRider({ name: 'Test Rider', phone: '08000000000', hub: 'Abuja' });
  expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ name: 'Test Rider', phone: '08000000000', hub_name: 'Abuja' });
});
