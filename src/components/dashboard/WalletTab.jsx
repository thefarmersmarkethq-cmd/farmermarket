import React, { useState, useEffect, useRef } from 'react';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Skeleton from '../ui/Skeleton';
import useWalletStore from '../../stores/useWalletStore';
import useAuthStore from '../../stores/useAuthStore';
import useUIStore from '../../stores/useUIStore';
import { formatCurrency } from '../../utils/format';

// ── Inline modal for custom top-up amount ───────────────────────────────────
const CustomTopUpModal = ({ onClose, onConfirm, loading }) => {
  const [amount, setAmount] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    const val = parseInt(amount, 10);
    if (!val || val < 100) return;
    onConfirm(val);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="absolute inset-0 bg-primary/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white w-full max-w-sm rounded-t-[28px] sm:rounded-3xl p-6 sm:p-7 shadow-level-3 border border-outline-variant/30 z-10 animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-300">
        <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto mb-4 sm:hidden" />
        <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-1">Custom Top-Up</h3>
        <p className="font-body text-xs sm:text-sm text-on-surface-variant font-medium mb-6">Enter the amount you want to add to your wallet. Minimum ₦100.</p>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 font-display font-bold text-primary text-lg">₦</span>
            <input
              ref={inputRef}
              type="number"
              min="100"
              step="50"
              placeholder="e.g. 7,500"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full pl-9 pr-5 py-3.5 rounded-xl border border-outline-variant bg-background font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all"
            />
          </div>
          <div className="flex gap-2 flex-wrap">
            {[1000, 2500, 5000, 15000].map(preset => (
              <button
                key={preset}
                type="button"
                onClick={() => setAmount(String(preset))}
                className="px-3 py-1.5 rounded-full border border-outline-variant/50 font-body text-xs font-bold text-on-surface-variant hover:border-primary hover:text-primary transition-all cursor-pointer active-press"
              >
                ₦{preset.toLocaleString()}
              </button>
            ))}
          </div>
          <div className="flex gap-3 mt-3 pb-[max(8px,env(safe-area-inset-bottom))]">
            <Button type="button" variant="ghost" size="md" className="flex-1 font-bold active-press" onClick={onClose}>Cancel</Button>
            <Button type="submit" variant="primary" size="md" className="flex-1 font-bold active-press shadow-md" disabled={loading || !amount || parseInt(amount, 10) < 100}>
              {loading ? 'Processing...' : 'Top Up'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

const WalletTab = ({ onNavigate }) => {
  const walletBalance = useWalletStore((s) => s.walletBalance);
  const topUp = useWalletStore((s) => s.topUp);
  const walletTransactions = useWalletStore((s) => s.walletTransactions);
  const fetchWalletData = useWalletStore((s) => s.fetchWalletData);
  const user = useAuthStore((s) => s.user);
  const showToast = useUIStore((s) => s.showToast);

  const [topUpLoading, setTopUpLoading] = useState(null);
  const [showCustomTopUp, setShowCustomTopUp] = useState(false);
  const [customTopUpLoading, setCustomTopUpLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await fetchWalletData();
      showToast('Wallet balance refreshed.', 'success');
    } catch {
      showToast('Failed to refresh wallet.', 'error');
    } finally {
      setRefreshing(false);
    }
  };

  const handleTopUp = async (amount) => {
    setTopUpLoading(amount);
    try {
      await topUp(amount);
      showToast(`Successfully added ${formatCurrency(amount)} to your wallet!`, 'success');
    } catch (err) {
      showToast(err.detail || 'Top-up failed. Please try again.', 'error');
    } finally {
      setTopUpLoading(null);
    }
  };

  const handleCustomTopUp = async (amount) => {
    setCustomTopUpLoading(true);
    try {
      await topUp(amount);
      showToast(`Successfully added ${formatCurrency(amount)} to your wallet!`, 'success');
      setShowCustomTopUp(false);
    } catch (err) {
      showToast(err.detail || 'Top-up failed. Please try again.', 'error');
    } finally {
      setCustomTopUpLoading(false);
    }
  };

  const fullName = user?.full_name || user?.display_name || 'ADEBAYO O.';

  return (
    <div className="animate-in fade-in duration-300 flex flex-col gap-6 md:gap-8">
      {/* Custom Top-Up Modal */}
      {showCustomTopUp && (
        <CustomTopUpModal
          loading={customTopUpLoading}
          onClose={() => setShowCustomTopUp(false)}
          onConfirm={handleCustomTopUp}
        />
      )}

      {/* Screen Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="font-display font-bold text-2xl md:text-3xl text-on-surface tracking-tight">Market Wallet</h2>
          <p className="font-body text-xs sm:text-sm text-on-surface-variant font-medium mt-1">
            Fast, zero-fee shopping balance stored securely for direct farm checkouts.
          </p>
        </div>
        <button
          onClick={handleRefresh}
          disabled={refreshing}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-outline-variant/30 text-on-surface text-xs font-bold shadow-xs hover:border-primary/40 active-press cursor-pointer transition-all"
        >
          <svg className={`w-3.5 h-3.5 text-primary ${refreshing ? 'animate-spin' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M21.5 2v6h-6M2.5 22v-6h6M2 11.5a10 10 0 0 1 18.8-4.3M22 12.5a10 10 0 0 1-18.8 4.2"/>
          </svg>
          {refreshing ? 'Refreshing...' : 'Refresh Balance'}
        </button>
      </div>

      {/* Hero Wallet Card */}
      <div className="rounded-3xl sm:rounded-[2.5rem] bg-primary p-6 sm:p-10 text-white shadow-level-2 border-b-6 sm:border-b-8 border-secondary-container relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-48 sm:w-64 h-48 sm:h-64 bg-white/5 rounded-bl-full pointer-events-none group-hover:scale-105 transition-transform duration-700"></div>
        <div className="relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="font-body text-[10px] sm:text-xs text-white/60 uppercase tracking-[0.2em] font-bold">Available Balance</span>
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/10 text-secondary-container border border-white/10 text-[10px] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-secondary-container animate-pulse"></span>
                <span>Funds Secured</span>
              </div>
            </div>
            <p className="font-display font-bold text-4xl sm:text-5xl md:text-6xl text-secondary-container tracking-tighter">
              {formatCurrency(walletBalance)}
            </p>
            <p className="font-body text-xs text-white/70 mt-2 font-medium max-w-sm">
              Use your wallet balance to checkout instantaneously with 0% gateway transaction fees.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full md:w-auto">
            <button
              onClick={() => handleTopUp(2000)}
              disabled={topUpLoading !== null}
              className="px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white border border-white/10 font-display font-bold text-xs sm:text-sm active-press transition-all cursor-pointer text-center"
            >
              {topUpLoading === 2000 ? 'Processing...' : '+ ₦2,000'}
            </button>
            <button
              onClick={() => handleTopUp(5000)}
              disabled={topUpLoading !== null}
              className="px-5 py-3 rounded-2xl bg-secondary-container text-primary font-display font-bold text-xs sm:text-sm shadow-md active-press transition-all cursor-pointer text-center"
            >
              {topUpLoading === 5000 ? 'Processing...' : '+ ₦5,000'}
            </button>
            <button
              onClick={() => handleTopUp(10000)}
              disabled={topUpLoading !== null}
              className="px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white border border-white/10 font-display font-bold text-xs sm:text-sm active-press transition-all cursor-pointer text-center"
            >
              {topUpLoading === 10000 ? 'Processing...' : '+ ₦10,000'}
            </button>
            <button
              onClick={() => setShowCustomTopUp(true)}
              className="px-4 py-3 rounded-2xl bg-white/15 hover:bg-white/25 text-secondary-container border border-secondary-container/30 font-display font-bold text-xs sm:text-sm active-press transition-all cursor-pointer text-center"
            >
              Custom Amount
            </button>
          </div>
        </div>
      </div>

      <section className="bg-white rounded-3xl p-6 border border-outline-variant/30"><h3 className="font-display font-bold text-xl">Target Savings</h3><p className="my-3">Plan ahead for food purchases with Cowrywise.</p><Button onClick={() => onNavigate('savings')}>View savings goals</Button></section>

      {/* Two Column Grid: Saved Payment Methods & Security */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Saved Methods */}
        <section className="bg-white rounded-3xl p-6 sm:p-8 shadow-level-1 border border-outline-variant/30 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-6">
              <div>
                <h3 className="font-display font-bold text-lg sm:text-xl text-on-surface tracking-tight">Saved Payment Methods</h3>
                <p className="font-body text-xs text-on-surface-variant font-medium mt-0.5">Linked payment sources for funding your account.</p>
              </div>
              <Badge variant="green">2 Active</Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              {/* Virtual Card */}
              <div className="rounded-2xl sm:rounded-3xl bg-primary text-white p-5 sm:p-6 shadow-sm relative overflow-hidden group min-h-[170px] flex flex-col justify-between border-b-4 border-secondary-container">
                <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-bl-full group-hover:scale-110 transition-transform duration-700"></div>
                <div className="relative z-10 flex justify-between items-start">
                  <div className="w-8 h-5 bg-white/20 rounded"></div>
                  <span className="font-body text-[9px] font-bold tracking-[0.2em] opacity-70">DEBIT · PRIMARY</span>
                </div>
                <div className="relative z-10">
                  <p className="font-display font-bold text-xl tracking-wider">•••• •••• •••• 2048</p>
                  <div className="flex justify-between items-center mt-4 text-[10px] font-bold uppercase tracking-wider opacity-80">
                    <span>EXP 08/28</span>
                    <span className="bg-white/20 px-2 py-0.5 rounded">{fullName.toUpperCase().slice(0, 12)}</span>
                  </div>
                </div>
              </div>

              {/* Virtual Account Bank Transfer */}
              <div className="rounded-2xl sm:rounded-3xl border border-outline-variant/30 bg-surface-container-low p-5 sm:p-6 flex flex-col justify-between min-h-[170px]">
                <div>
                  <div className="flex justify-between items-start">
                    <div className="w-9 h-9 rounded-xl bg-white flex items-center justify-center text-primary shadow-xs">
                      <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 21v-4m18 4v-4M3 10h18M5 10V7a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3m0 11H5a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2z"></path></svg>
                    </div>
                    <span className="font-body text-[9px] font-bold tracking-wider text-on-surface-variant opacity-70 uppercase">INSTANT</span>
                  </div>
                  <h4 className="font-display font-bold text-base text-on-surface mt-3 tracking-tight">Bank Transfer</h4>
                  <p className="font-body text-xs text-on-surface-variant font-medium mt-0.5">FCMB Virtual Account</p>
                </div>
                <button type="button" onClick={() => showToast('Virtual account details copied to clipboard.', 'success')} className="font-body text-xs text-primary font-bold hover:underline self-start cursor-pointer active-press">
                  Copy Details
                </button>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => showToast('Card linking integration ready.', 'info')}
            className="w-full py-3.5 rounded-2xl border-2 border-dashed border-outline-variant/60 text-on-surface-variant font-body font-bold text-xs sm:text-sm hover:border-primary/50 hover:text-primary transition-all flex items-center justify-center gap-2 cursor-pointer active-press"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
            Link New Payment Method
          </button>
        </section>

        {/* Security & Benefits Guarantee */}
        <section className="bg-white rounded-3xl p-6 sm:p-8 shadow-level-1 border border-outline-variant/30 flex flex-col justify-between">
          <div>
            <h3 className="font-display font-bold text-lg sm:text-xl text-on-surface tracking-tight mb-2">Wallet Protection & Security</h3>
            <p className="font-body text-xs sm:text-sm text-on-surface-variant font-medium mb-6">
              Your wallet balance is held in regulated partner trust accounts with continuous 256-bit encryption.
            </p>
            <div className="flex flex-col gap-3.5">
              {[
                { title: 'Instant Farm Checkout', desc: 'No OTP delay; one-click confirm & pay for fresh produce.', icon: '⚡' },
                { title: 'Zero Transaction Fees', desc: 'Pay ₦0 processing fee when checking out directly with wallet balance.', icon: '🏷️' },
                { title: 'Automated Refund Guarantee', desc: 'Cancelled or returned orders are instantly refunded to your wallet balance.', icon: '🛡️' },
              ].map((b) => (
                <div key={b.title} className="flex items-start gap-3 p-3.5 rounded-2xl bg-surface-container-low border border-outline-variant/20">
                  <span className="text-xl shrink-0">{b.icon}</span>
                  <div>
                    <p className="font-body font-bold text-xs sm:text-sm text-on-surface">{b.title}</p>
                    <p className="font-body text-[11px] sm:text-xs text-on-surface-variant font-medium mt-0.5">{b.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="mt-6 pt-4 border-t border-outline-variant/20 flex items-center justify-between text-[11px] font-bold text-on-surface-variant">
            <span>PCI-DSS Level 1 Compliant</span>
            <span className="text-primary font-extrabold">NDIC Insured Partner</span>
          </div>
        </section>
      </div>

      {/* Wallet Activity Ledger */}
      <section className="bg-white rounded-3xl p-6 sm:p-8 shadow-level-1 border border-outline-variant/30">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <h3 className="font-display font-bold text-lg sm:text-xl text-on-surface tracking-tight">Wallet Activity</h3>
            <p className="font-body text-xs text-on-surface-variant font-medium mt-0.5">Complete historical ledger of balance top-ups and order payments.</p>
          </div>
          <span className="font-body text-xs font-bold text-primary">{walletTransactions.length} records</span>
        </div>

        {walletTransactions.length === 0 ? (
          <div className="text-center py-12 px-4 rounded-2xl bg-surface-container-low border border-outline-variant/20">
            <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto mb-3">
              <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="4" width="20" height="16" rx="2" ry="2"></rect><circle cx="12" cy="12" r="2"></circle></svg>
            </div>
            <p className="font-display font-bold text-base text-on-surface">No transactions yet</p>
            <p className="font-body text-xs text-on-surface-variant font-medium mt-1 max-w-sm mx-auto">
              Top up your wallet balance to start enjoying instant one-click farm checkout.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5 divide-y divide-outline-variant/10">
            {walletTransactions.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between py-3.5 px-2 hover:bg-surface-container-low rounded-xl transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${tx.amount > 0 ? 'bg-secondary-container/20 text-primary' : 'bg-primary/5 text-on-surface-variant'}`}>
                    {tx.amount > 0 ? (
                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><polyline points="19 12 12 19 5 12"></polyline></svg>
                    ) : (
                      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline></svg>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-body font-bold text-xs sm:text-sm text-on-surface truncate">{tx.type} · <span className="font-mono text-xs opacity-75">{tx.id}</span></p>
                    <p className="font-body text-[11px] text-on-surface-variant font-medium mt-0.5">{tx.date} · <span className="text-primary font-bold">{tx.status}</span></p>
                  </div>
                </div>

                <div className="text-right shrink-0 ml-3">
                  <p className={`font-display font-bold text-sm sm:text-base tracking-tight ${tx.amount > 0 ? 'text-primary' : 'text-on-surface'}`}>
                    {tx.amount > 0 ? `+${formatCurrency(tx.amount)}` : formatCurrency(tx.amount)}
                  </p>
                  <span className="font-body text-[10px] uppercase font-bold tracking-wider text-on-surface-variant opacity-60">Success</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default WalletTab;
