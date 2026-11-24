import React, { useState } from 'react';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import Skeleton from '../ui/Skeleton';
import EmptyState from '../ui/EmptyState';
import ErrorState from '../ui/ErrorState';
import useUIStore from '../../stores/useUIStore';

const VendorEarningsTab = ({
  earningsSummary,
  payoutHistory = [],
  formatCurrency,
  onRequestPayout,
  loading = false,
  error = null,
  onRetry,
}) => {
  const showToast = useUIStore((s) => s.showToast);
  const [payoutLoading, setPayoutLoading] = useState(false);
  const canRequest = earningsSummary?.availableBalance > 0;

  const handleRequestPayout = async () => {
    setPayoutLoading(true);
    showToast('Processing payout request...', 'info');
    try {
      await onRequestPayout();
    } catch (err) {
      showToast('Payout request failed. Please try again.', 'error');
    } finally {
      setPayoutLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="animate-in fade-in duration-300 text-left">
        <div className="mb-8">
          <h2 className="font-display font-bold text-2xl text-on-surface tracking-tight">Earnings Reports</h2>
          <p className="font-body text-sm text-on-surface-variant mt-1 font-medium font-semibold">Loading earnings data...</p>
        </div>
        <Skeleton variant="stats-grid" count={3} />
        <div className="mt-8">
          <Skeleton variant="order-row" count={3} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="animate-in fade-in duration-300 text-left">
        <ErrorState variant="server" title="Failed to load earnings" message={error} onRetry={onRetry} />
      </div>
    );
  }

  return (
    <div className="animate-in fade-in duration-300 text-left">
      <div className="mb-8">
        <h2 className="font-display font-bold text-2xl text-on-surface tracking-tight">Earnings Reports</h2>
        <p className="font-body text-sm text-on-surface-variant mt-1 font-medium font-semibold">Track payouts, check pending balances, and request a payout from your available wallet balance.</p>
      </div>

      {/* Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white rounded-3xl p-6 border border-outline-variant/15 shadow-soft flex flex-col justify-between h-40 hover:shadow-level-1 transition-all">
          <div>
            <p className="font-body text-[10px] text-on-surface-variant uppercase tracking-widest font-bold opacity-60">Wallet Balance</p>
            <p className="font-display font-bold text-3xl text-on-surface mt-3">{formatCurrency(earningsSummary?.totalRevenue || 0)}</p>
          </div>
          <p className="font-body text-[10px] text-primary font-bold uppercase tracking-wider">Current shopping and earnings balance</p>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-outline-variant/15 shadow-soft flex flex-col justify-between h-40 hover:shadow-level-1 transition-all">
          <div>
            <p className="font-body text-[10px] text-on-surface-variant uppercase tracking-widest font-bold opacity-60">Paid Earnings</p>
            <p className="font-display font-bold text-3xl text-primary mt-3">{formatCurrency(earningsSummary?.paidEarnings || 0)}</p>
          </div>
          <p className="font-body text-[10px] text-on-surface-variant font-bold uppercase tracking-wider">Settled to bank account</p>
        </div>

        {/* Pending Payout / Action Card */}
        <div className="bg-primary text-white rounded-3xl p-6 shadow-level-2 flex flex-col justify-between h-40 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-bl-full group-hover:scale-105 transition-transform"></div>
          <div>
            <div className="flex justify-between items-center relative z-10">
              <p className="font-body text-[10px] text-white/50 uppercase tracking-widest font-bold">Available for payout</p>
              <Badge variant="green" className="!bg-secondary-container !text-primary border-none">Available</Badge>
            </div>
            <p className="font-display font-bold text-3xl text-secondary-container mt-3 relative z-10">{formatCurrency(earningsSummary?.availableBalance || 0)}</p>
          </div>
          <button
            onClick={handleRequestPayout}
            disabled={!canRequest || payoutLoading}
            className={`w-full py-2 px-4 rounded-xl font-body text-xs font-bold transition-all relative z-10 cursor-pointer ${
              canRequest && !payoutLoading
                ? 'bg-secondary-container text-primary hover:bg-secondary-container/90 active:scale-95' 
                : 'bg-white/10 text-white/40 cursor-not-allowed'
            }`}
          >
            {payoutLoading ? 'Processing...' : 'Request Payout'}
          </button>
        </div>
      </div>

      {/* Payout History */}
      <section className="bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
        <h3 className="font-display font-bold text-lg text-on-surface mb-6">Payout History</h3>
        
        <div className="flex flex-col gap-3">
          {payoutHistory.length === 0 ? (
            <EmptyState title="No payouts yet" message="No previous payouts completed." compact />
          ) : (
            payoutHistory.map((tx) => (
              <div key={tx.id} className="flex justify-between items-center py-4 border-b border-outline-variant/10 last:border-0 hover:bg-background/20 px-2 -mx-2 rounded-xl transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-secondary-container/10 text-primary flex items-center justify-center shrink-0">
                    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>
                  </div>
                  <div>
                    <p className="font-body font-bold text-sm text-on-surface">{tx.id} · {tx.bankName}</p>
                    <p className="font-body text-xs text-on-surface-variant mt-0.5 font-medium">{tx.date} · {tx.status}</p>
                  </div>
                </div>
                <p className="font-display font-bold text-base text-primary">
                  {formatCurrency(tx.amount)}
                </p>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
};

export default VendorEarningsTab;
