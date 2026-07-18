/**
 * useWalletStore — Wallet Balance, Transactions, Top-ups
 *
 * Extracts wallet-related state from CustomerContext.
 * Also used by VendorDashboard for earnings summary.
 */
import { create } from 'zustand';
import { generateId } from '../utils/format';
import api from '../services/api';

const useWalletStore = create((set, get) => ({
  // ── State ──────────────────────────────────────────────────────────────
  walletBalance: 0,
  walletTransactions: [],
  walletError: null,

  // ── Vendor-specific earnings (kept separate from wallet balance) ───────
  earningsSummary: {
    totalRevenue: 0,
    paidEarnings: 0,
    pendingPayout: 0,
  },
  payoutHistory: [],

  // ── Actions ────────────────────────────────────────────────────────────

  setWalletBalance: (balance) => set({ walletBalance: balance }),
  setWalletTransactions: (txs) => set({ walletTransactions: txs }),
  clearWalletError: () => set({ walletError: null }),

  /** Fetch customer wallet data from API */
  fetchWalletData: async () => {
    try {
      const [walletRes, historyRes] = await Promise.allSettled([
        api.wallet.getBalance(),
        api.wallet.getHistory(),
      ]);

      if (walletRes.status === 'fulfilled' && walletRes.value) {
        set({ walletBalance: Math.round((walletRes.value.balance_kobo || 0) / 100) });
      }

      if (historyRes.status === 'fulfilled' && Array.isArray(historyRes.value)) {
        const mappedTx = historyRes.value.map((tx) => ({
          id: tx.id || `WTX-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
          type: tx.type || 'Transaction',
          amount: tx.type === 'TopUp'
            ? Math.round((tx.amount_kobo || 0) / 100)
            : -Math.round((tx.amount_kobo || 0) / 100),
          date: tx.created_at ? new Date(tx.created_at).toLocaleDateString() : 'Recent',
          status: tx.status || 'Success',
        }));
        set({ walletTransactions: mappedTx });
      }
    } catch (err) {
      set({ walletError: err.detail || 'Failed to load wallet data.' });
    }
  },

  /** Top up the wallet
   *
   * PRODUCTION NOTE: Replace this with the full Paystack flow:
   *   1. api.wallet.initPaystack(amountKobo) → get authorization_url + reference
   *   2. Redirect user to authorization_url (Paystack hosted page)
   *   3. On return, call api.wallet.verifyPaystack({ amount_kobo, reference })
   *
   * In sandbox/demo mode the backend accepts a direct topup with any unique reference.
   */
  topUp: async (amount) => {
    const amountKobo = amount * 100;
    // Sandbox-safe reference — replace with real Paystack reference in production
    const reference = `sandbox_topup_${Date.now()}`;
    try {
      const res = await api.wallet.topup(amountKobo, reference);

      const newBalanceKobo = res.new_balance_kobo || 0;
      set({ walletBalance: Math.round(newBalanceKobo / 100) });

      const newTx = {
        id: `WTX-${Date.now()}`,
        type: 'Top-up',
        amount,
        date: 'Just now',
        status: 'Success',
      };
      set((state) => ({ walletTransactions: [newTx, ...state.walletTransactions] }));

      return Math.round(newBalanceKobo / 100);
    } catch (err) {
      if (err.status === 409) {
        throw { detail: 'This transaction was already processed. Refresh to see your updated balance.' };
      }
      if (err.status === 422) {
        throw { detail: 'Invalid top-up amount or reference. Please try again.' };
      }
      throw err;
    }
  },

  /** Add a transaction (e.g. after buy-now) */
  addTransaction: (tx) => {
    set((state) => ({ walletTransactions: [tx, ...state.walletTransactions] }));
  },

  /** Refresh wallet balance from server */
  refreshBalance: async () => {
    try {
      const walletRes = await api.wallet.getBalance();
      if (walletRes) {
        set({ walletBalance: Math.round((walletRes.balance_kobo || 0) / 100) });
      }
    } catch (err) {
      console.error('Failed to refresh wallet balance:', err);
    }
  },

  // ── Vendor Earnings ────────────────────────────────────────────────────
  setEarningsSummary: (summary) => set({ earningsSummary: summary }),
  setPayoutHistory: (history) => set({ payoutHistory: history }),

  updateEarnings: (updates) => {
    set((state) => ({
      earningsSummary: { ...state.earningsSummary, ...updates },
    }));
  },

  addPayout: (payout) => {
    set((state) => ({ payoutHistory: [payout, ...state.payoutHistory] }));
  },
}));

export default useWalletStore;
