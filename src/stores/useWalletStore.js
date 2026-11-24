import { create } from 'zustand';
import api from '../services/api';
import { toKobo } from '../utils/savings';
import { checkoutUrl, mapWalletTransaction, readPendingPayment, walletStorageKey } from '../utils/wallet';
import { getSession } from '../utils/session';

const DEMO_MODE = import.meta.env.VITE_USE_MOCK === 'true' || import.meta.env.VITE_DEMO_MODE === 'true';
const errorText = (err) => err.detail || err.message || 'Wallet service unavailable. Please try again.';

const useWalletStore = create((set, get) => ({
  walletBalance: 0,
  walletTransactions: [],
  walletError: null,
  walletLoaded: false,
  walletLoading: false,
  walletBusy: false,
  pendingPayment: null,
  earningsSummary: { totalRevenue: 0, paidEarnings: 0, pendingPayout: 0 },
  payoutHistory: [],
  setWalletBalance: (walletBalance) => set({ walletBalance }),
  setWalletTransactions: (walletTransactions) => set({ walletTransactions }),
  clearWalletError: () => set({ walletError: null }),
  restorePendingPayment: () => set({ pendingPayment: readPendingPayment() }),
  resetWallet: () => set({ walletBalance: 0, walletTransactions: [], walletLoaded: false, walletLoading: false, walletBusy: false, walletError: null, pendingPayment: null }),

  fetchWalletData: async () => {
    const owner = getSession().email;
    set({ walletLoading: true, walletError: null });
    const [balance, history] = await Promise.allSettled([api.wallet.getBalance(), api.wallet.getHistory()]);
    if (getSession().email !== owner) return false;
    const errors = [];
    if (balance.status === 'fulfilled' && Number.isSafeInteger(balance.value?.balance_kobo) && balance.value.balance_kobo >= 0) {
      set({ walletBalance: balance.value.balance_kobo / 100, walletLoaded: true });
    } else errors.push(balance.status === 'rejected' ? errorText(balance.reason) : 'Unable to load your wallet balance.');
    if (history.status === 'fulfilled' && Array.isArray(history.value)) {
      try { set({ walletTransactions: history.value.map(mapWalletTransaction) }); }
      catch (err) { errors.push(errorText(err)); }
    } else errors.push(history.status === 'rejected' ? errorText(history.reason) : 'Unable to load transaction history.');
    set({ walletLoading: false, walletError: errors.length ? [...new Set(errors)].join(' ') : null });
    return errors.length === 0;
  },

  // Initializing a payment never credits the wallet. Only the backend can confirm payment.
  topUp: async (amount) => {
    const owner = getSession().email;
    const storageKey = walletStorageKey();
    if (get().walletBusy) throw new Error('A wallet request is already in progress.');
    if (readPendingPayment()) throw new Error('Check your existing payment before starting another top-up.');
    const amountKobo = toKobo(amount);
    if (amountKobo < 10000) throw new Error('The minimum top-up is ₦100.');
    set({ walletBusy: true });
    try {
      const response = await api.wallet.initPaystack(amountKobo);
      if (getSession().email !== owner) throw new Error('Your session changed. Return to your wallet to continue.');
      const data = response?.data || response;
      if (!data?.reference || typeof data.reference !== 'string') throw new Error('Unable to initialize payment. Please try again.');
      const sandbox = DEMO_MODE && data.mode === 'sandbox';
      const payment = { reference: data.reference, amount_kobo: amountKobo,
        authorization_url: sandbox ? null : checkoutUrl(data.authorization_url), sandbox };
      sessionStorage.setItem(storageKey, JSON.stringify(payment));
      set({ pendingPayment: payment });
      return payment;
    } finally { set({ walletBusy: false }); }
  },

  verifyPayment: async () => {
    const owner = getSession().email;
    const storageKey = walletStorageKey();
    if (get().walletBusy) throw new Error('A wallet request is already in progress.');
    const payment = readPendingPayment();
    if (!payment) throw new Error('No payment is awaiting confirmation.');
    set({ walletBusy: true });
    try {
      const response = await api.wallet.verifyPaystack({ amount_kobo: payment.amount_kobo, reference: payment.reference });
      if (getSession().email !== owner) throw new Error('Your session changed. Return to your wallet to check this payment.');
      const data = response?.data || response;
      const status = typeof data?.status === 'string' ? data.status.toLowerCase() : '';
      if (status !== 'success') {
        throw new Error(['failed', 'abandoned', 'reversed'].includes(status)
          ? 'Payment was not completed. You can dismiss this payment and try again.'
          : 'Payment is not confirmed yet. Complete checkout, then check again.');
      }
      sessionStorage.removeItem(storageKey);
      set({ pendingPayment: null });
      const refreshed = await get().fetchWalletData();
      return { confirmed: true, refreshed };
    } finally { set({ walletBusy: false }); }
  },
  dismissPayment: () => {
    if (get().walletBusy) return;
    sessionStorage.removeItem(walletStorageKey());
    set({ pendingPayment: null });
  },
  addTransaction: (tx) => set((state) => ({ walletTransactions: [tx, ...state.walletTransactions] })),
  refreshBalance: async () => {
    const owner = getSession().email;
    try {
      const result = await api.wallet.getBalance();
      if (getSession().email !== owner) return;
      if (!Number.isSafeInteger(result?.balance_kobo) || result.balance_kobo < 0) throw new Error('Unable to refresh wallet balance.');
      set({ walletBalance: result.balance_kobo / 100, walletLoaded: true });
      return true;
    } catch (err) { set({ walletError: errorText(err) }); return false; }
  },

  setEarningsSummary: (earningsSummary) => set({ earningsSummary }),
  setPayoutHistory: (payoutHistory) => set({ payoutHistory }),
  updateEarnings: (updates) => set((state) => ({ earningsSummary: { ...state.earningsSummary, ...updates } })),
  addPayout: (payout) => set((state) => ({ payoutHistory: [payout, ...state.payoutHistory] })),
}));

export default useWalletStore;
