import { beforeEach, expect, it, vi } from 'vitest';
import api from '../../services/api';
import useWalletStore from '../../stores/useWalletStore';
import { setSession } from '../../utils/session';
import { readPendingPayment } from '../../utils/wallet';

vi.mock('../../services/api', () => ({ default: { wallet: {
  getBalance: vi.fn(), getHistory: vi.fn(), initPaystack: vi.fn(), verifyPaystack: vi.fn(), topup: vi.fn(),
} } }));
beforeEach(() => {
  vi.resetAllMocks(); sessionStorage.clear();
  setSession({ email: 'buyer@test.com', role: 'customer' }, 'token');
  useWalletStore.getState().resetWallet();
  api.wallet.getBalance.mockResolvedValue({ balance_kobo: 100025 });
  api.wallet.getHistory.mockResolvedValue([]);
  api.wallet.initPaystack.mockResolvedValue({ data: { reference: 'PAY-1', authorization_url: 'https://checkout.paystack.com/test' } });
});
it('initializes hosted checkout without crediting money or inventing a transaction', async () => {
  const payment = await useWalletStore.getState().topUp('100.25');
  expect(api.wallet.initPaystack).toHaveBeenCalledWith(10025);
  expect(payment.reference).toBe('PAY-1');
  expect(api.wallet.topup).not.toHaveBeenCalled();
  expect(useWalletStore.getState().walletBalance).toBe(0);
  expect(useWalletStore.getState().walletTransactions).toEqual([]);
  expect(readPendingPayment().amount_kobo).toBe(10025);
});
it('rejects invalid amounts before calling the payment service', async () => {
  for (const amount of ['99.99', '-10', '100.123', 'NaN']) {
    await expect(useWalletStore.getState().topUp(amount)).rejects.toThrow();
  }
  expect(api.wallet.initPaystack).not.toHaveBeenCalled();
});
it('rejects unsafe checkout URLs', async () => {
  api.wallet.initPaystack.mockResolvedValue({ reference: 'PAY-1', authorization_url: 'https://checkout.paystack.com.attacker.test' });
  await expect(useWalletStore.getState().topUp('100')).rejects.toThrow('invalid checkout link');
  expect(readPendingPayment()).toBeNull();
});
it('prevents concurrent requests and another top-up while payment is unresolved', async () => {
  const first = useWalletStore.getState().topUp('100');
  await expect(useWalletStore.getState().topUp('200')).rejects.toThrow('already in progress');
  await first;
  await expect(useWalletStore.getState().topUp('200')).rejects.toThrow('existing payment');
  expect(api.wallet.initPaystack).toHaveBeenCalledTimes(1);
});
it('uses server transaction status rather than a successful API envelope', async () => {
  await useWalletStore.getState().topUp('100');
  api.wallet.verifyPaystack.mockResolvedValue({ status: true, data: { status: 'pending' } });
  await expect(useWalletStore.getState().verifyPayment()).rejects.toThrow('not confirmed');
  expect(readPendingPayment()).not.toBeNull();
  expect(useWalletStore.getState().walletBalance).toBe(0);
});
it('refreshes authoritative balance after verification and preserves kobo precision', async () => {
  await useWalletStore.getState().topUp('100');
  api.wallet.verifyPaystack.mockResolvedValue({ status: true, data: { status: 'success' } });
  await useWalletStore.getState().verifyPayment();
  expect(api.wallet.verifyPaystack).toHaveBeenCalledWith({ amount_kobo: 10000, reference: 'PAY-1' });
  expect(useWalletStore.getState().walletBalance).toBe(1000.25);
  expect(readPendingPayment()).toBeNull();
  await expect(useWalletStore.getState().verifyPayment()).rejects.toThrow('No payment');
});
it('retains pending payment and balance when verification fails', async () => {
  await useWalletStore.getState().topUp('100');
  api.wallet.verifyPaystack.mockRejectedValue({ detail: 'Gateway unavailable' });
  await expect(useWalletStore.getState().verifyPayment()).rejects.toMatchObject({ detail: 'Gateway unavailable' });
  expect(readPendingPayment()).not.toBeNull();
  expect(useWalletStore.getState().walletBusy).toBe(false);
});
it('reports partial refresh failures while keeping the last known data', async () => {
  useWalletStore.setState({ walletBalance: 500, walletLoaded: true });
  api.wallet.getBalance.mockRejectedValue({ detail: 'Balance offline' });
  expect(await useWalletStore.getState().fetchWalletData()).toBe(false);
  expect(useWalletStore.getState().walletBalance).toBe(500);
  expect(useWalletStore.getState().walletError).toBe('Balance offline');
});
it('maps refunds as credits and preserves pending and failed statuses', async () => {
  api.wallet.getHistory.mockResolvedValue([
    { id: 'refund', type: 'Refund', amount_kobo: 10525, status: 'Pending' },
    { id: 'purchase', type: 'Purchase', amount_kobo: 33333, status: 'Failed' },
  ]);
  await useWalletStore.getState().fetchWalletData();
  expect(useWalletStore.getState().walletTransactions).toEqual([
    expect.objectContaining({ amount: 105.25, status: 'Pending' }),
    expect.objectContaining({ amount: -333.33, status: 'Failed' }),
  ]);
});
it('isolates saved payment references by signed-in buyer', async () => {
  await useWalletStore.getState().topUp('100');
  setSession({ email: 'another@test.com', role: 'customer' }, 'token');
  useWalletStore.getState().restorePendingPayment();
  expect(useWalletStore.getState().pendingPayment).toBeNull();
});
