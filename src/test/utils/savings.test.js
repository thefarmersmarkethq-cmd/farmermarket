import { describe, it, expect, vi, beforeEach } from 'vitest';
import { savingsDays, toKobo } from '../../utils/savings';
import { createCowrywiseClient } from '../../../server/cowrywise.mjs';

describe('Savings validation', () => {
  it('preserves kobo precision', () => {
    expect(toKobo('105.25')).toBe(10525);
    expect(toKobo('0.01')).toBe(1);
  });
  it.each(['0', '-1', 'NaN', '1e3', '1.001', '999999999999999999999'])('rejects invalid amount %s', (value) => {
    expect(() => toKobo(value)).toThrow();
  });
  it('enforces the 90 day minimum', () => {
    const now = new Date('2026-11-23T12:00:00Z');
    expect(savingsDays('2027-02-21', now)).toBe(90);
    expect(() => savingsDays('2027-02-20', now)).toThrow();
    expect(() => savingsDays('2027-02-30', now)).toThrow();
  });
});

describe('Server Cowrywise adapter', () => {
  let calls;
  let fetchImpl;
  beforeEach(() => {
    calls = [];
    fetchImpl = vi.fn(async (url, options) => {
      calls.push({ url, options });
      if (url.endsWith('/o/token/')) return { ok: true, status: 200, json: async () => ({ access_token: 'server-token', expires_in: 3600 }) };
      return { ok: true, status: 200, json: async () => ({ status: 'success', data: { id: 'transfer', status: 'Pending', savings_id: 'savings', product_code: 'product' } }) };
    });
  });
  const client = (fetchImpl) => createCowrywiseClient({ clientId: 'id', clientSecret: 'secret', fetchImpl });
  it('uses server OAuth credentials and reuses the token', async () => {
    const api = client(fetchImpl);
    await api.createSavings({ accountId: 'account', days: 90, idempotencyKey: 'create' });
    await api.listSavings();
    expect(calls.filter((c) => c.url.endsWith('/o/token/'))).toHaveLength(1);
    expect(calls[0].options.body.get('client_secret')).toBe('secret');
    expect(calls[1].options.body.get('days')).toBe('90');
    expect(calls[1].options.headers.Authorization).toBe('Bearer server-token');
  });
  it('converts kobo to exact naira and passes provider idempotency', async () => {
    await client(fetchImpl).fundSavings({ walletId: 'wallet', productCode: 'product', amountKobo: 10525, idempotencyKey: 'unique-operation' });
    expect(calls[1].options.body.get('amount')).toBe('105.25');
    expect(calls[1].options.headers['Embed-Idempotency-Key']).toBe('unique-operation');
  });
  it('rejects invalid durations, amounts, and missing idempotency before sending', async () => {
    const api = client(fetchImpl);
    await expect(api.createSavings({ accountId: 'a', days: 89, idempotencyKey: 'x' })).rejects.toThrow();
    await expect(api.fundSavings({ walletId: 'w', productCode: 'p', amountKobo: -1, idempotencyKey: 'x' })).rejects.toThrow();
    await expect(api.fundSavings({ walletId: 'w', productCode: 'p', amountKobo: 1 })).rejects.toThrow();
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  it('does not replay an ambiguous financial request', async () => {
    const transport = vi.fn(async (url, options) => {
      if (url.endsWith('/o/token/')) return fetchImpl(url, options);
      throw new Error('timeout');
    });
    await expect(client(transport).fundSavings({ walletId: 'w', productCode: 'p', amountKobo: 1, idempotencyKey: 'x' })).rejects.toThrow('timeout');
    expect(transport).toHaveBeenCalledTimes(2);
  });
  it('requires credentials and an explicit supported environment', () => {
    expect(() => createCowrywiseClient({ clientId: '', clientSecret: '' })).toThrow();
    expect(() => createCowrywiseClient({ clientId: 'a', clientSecret: 'b', mode: 'unknown' })).toThrow();
  });
});
