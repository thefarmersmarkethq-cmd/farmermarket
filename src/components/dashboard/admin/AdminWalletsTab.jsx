import React from 'react';
import Button from '../../ui/Button';
import Skeleton from '../../ui/Skeleton';
import EmptyState from '../../ui/EmptyState';
import ErrorState from '../../ui/ErrorState';
import { formatCurrency } from '../../../utils/format';

const AdminWalletsTab = ({
  transactions,
  signupBonus,
  setSignupBonus,
  farmerRewardsRate,
  setFarmerRewardsRate,
  onShowToast,
  onSaveSignupBonus,
  onSaveFarmerRewardsRate,
  loading = false,
  error = null,
  onRetry,
}) => {
  const netVolume = transactions.reduce((sum, t) => sum + Math.abs(t.amount), 0);

  if (loading) {
    return (
      <div className="animate-in fade-in duration-200 text-left grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="font-display font-bold text-xl text-on-surface tracking-tight">Ledger & Transaction Audits</h3>
              <p className="font-body text-xs text-on-surface-variant font-medium mt-1">Loading transactions...</p>
            </div>
          </div>
          <div className="flex flex-col gap-4">
            <Skeleton variant="order-row" count={4} />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="animate-in fade-in duration-200">
        <ErrorState variant="server" title="Failed to load transactions" message={error} onRetry={onRetry} />
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="animate-in fade-in duration-200 text-left grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
          <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-6">Ledger & Transaction Audits</h3>
          <EmptyState icon="💰" title="No transactions yet" />
        </div>
      </div>
    );
  }

  return (
    <div className="animate-in fade-in duration-200 text-left grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Ledger & Transactions Audit */}
      <div className="lg:col-span-2 bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="font-display font-bold text-xl text-on-surface tracking-tight">Ledger & Transaction Audits</h3>
            <p className="font-body text-xs text-on-surface-variant font-medium mt-1">Audit of consumer checkouts and partner payouts.</p>
          </div>
          <div className="text-right">
            <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">Ledger Volume</span>
            <p className="font-display font-bold text-lg text-primary">{formatCurrency(netVolume)}</p>
          </div>
        </div>
        <div className="flex flex-col gap-3">
          {transactions.map((t) => (
            <div key={t.id} className="p-4 rounded-xl border border-outline-variant/10 bg-background/30 flex justify-between items-center">
              <div>
                <p className="font-body font-bold text-sm text-on-surface">{t.user}</p>
                <span className="text-[10px] font-bold text-on-surface-variant uppercase">{t.id} · {t.type} · {t.date}</span>
              </div>
              <div className="text-right">
                <p className={`font-display font-bold text-sm ${t.amount < 0 ? 'text-on-surface' : 'text-primary'}`}>
                  {t.amount < 0 ? '-' : '+'}{formatCurrency(Math.abs(t.amount))}
                </p>
                <span className="text-[9px] font-bold uppercase text-primary tracking-wider">{t.status}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Incentives & Bonus Configuration */}
      <div className="flex flex-col gap-6">
        <section className="bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
          <h3 className="font-display font-bold text-lg text-on-surface tracking-tight mb-4 flex items-center gap-2">
            <span className="w-1.5 h-6 bg-primary rounded-full"></span>
            Consumer Sign-up Incentives
          </h3>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="font-body font-bold text-sm text-on-surface">Registration Bonus Amount (₦)</label>
              <input
                type="number"
                value={signupBonus}
                onChange={(e) => setSignupBonus(Number(e.target.value))}
                className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-white font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all"
              />
            </div>
            <Button variant="primary" size="md" className="font-bold w-full" onClick={onSaveSignupBonus}>
              Save Incentive settings
            </Button>
          </div>
        </section>

        <section className="bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
          <h3 className="font-display font-bold text-lg text-on-surface tracking-tight mb-4 flex items-center gap-2">
            <span className="w-1.5 h-6 bg-secondary rounded-full"></span>
            Farmer Reward Multiplier
          </h3>
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="font-body font-bold text-sm text-on-surface">Reward Points rate (%)</label>
              <input
                type="number"
                value={farmerRewardsRate}
                onChange={(e) => setFarmerRewardsRate(Number(e.target.value))}
                className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-white font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all"
              />
            </div>
            <Button variant="primary" size="md" className="font-bold w-full" onClick={onSaveFarmerRewardsRate}>
              Save Reward multiplier
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
};

export default AdminWalletsTab;
