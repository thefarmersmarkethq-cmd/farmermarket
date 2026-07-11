import React from 'react';
import Button from '../../ui/Button';
import Skeleton from '../../ui/Skeleton';
import ErrorState from '../../ui/ErrorState';
import { formatCurrency } from '../../../utils/format';

const AdminHomeTab = ({ orders, vendors, users, platformFees, signupBonus, farmerRewardsRate, kpiData, onNavigate, loading = false, error = null, onRetry }) => {
  // Use KPI data from API if available, otherwise derive from props
  const totalSales = kpiData?.revenue?.gmv_kobo
    ? kpiData.revenue.gmv_kobo / 100
    : orders
        .filter((o) => o.status === 'Delivered' || o.status === 'In Transit')
        .reduce((sum, o) => sum + (o.totalValue || o.total_kobo || 0), 0);

  const totalOrders = kpiData?.orders?.total || orders.length;
  const activeVendors = kpiData?.vendors?.active || vendors.filter((v) => v.status === 'Active').length;
  const pendingVendors = kpiData?.vendors?.pending_approval || vendors.filter((v) => v.status === 'Pending Approval').length;
  const totalCustomers = kpiData?.customers?.total || users.filter((u) => u.role === 'customer').length;

  const systemUptime = '99.98%';
  const gatewayLatency = '12ms';

  if (loading) {
    return (
      <div className="animate-in fade-in duration-200 text-left">
        <Skeleton variant="stats-grid" count={4} />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
          <div className="lg:col-span-2 flex flex-col gap-6">
            <Skeleton variant="order-row" count={3} />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="animate-in fade-in duration-200 text-left">
        <ErrorState variant="server" title="Failed to load dashboard" message={error} onRetry={onRetry} />
      </div>
    );
  }

  return (
    <div className="animate-in fade-in duration-200 text-left">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'System Turnover', value: formatCurrency(totalSales), diff: 'GMV (Gross Merchandise Value)' },
          { label: 'Total Orders Feed', value: `${totalOrders} orders`, diff: 'Fulfillment running' },
          {
            label: 'Vendor Partnerships',
            value: `${activeVendors} active`,
            diff: `${pendingVendors} pending approval`,
          },
          {
            label: 'Platform Consumers',
            value: `${totalCustomers} registered`,
            diff: 'Active wallets',
          },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-2xl p-5 shadow-soft border border-outline-variant/10">
            <p className="font-body text-[10px] text-on-surface-variant uppercase tracking-wider font-bold">{stat.label}</p>
            <p className="font-display font-bold text-2xl text-on-surface mt-2">{stat.value}</p>
            <p className="font-body text-[10px] mt-1 text-secondary font-bold">{stat.diff}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        {/* System Health */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30 flex flex-col justify-between">
          <div>
            <h3 className="font-display font-bold text-lg text-on-surface mb-6 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-primary animate-ping"></span>
              Platform Engine Health
            </h3>
            <div className="grid grid-cols-3 gap-4 mb-6">
              {[
                { label: 'API Status', value: systemUptime },
                { label: 'Paystack ping', value: gatewayLatency },
                { label: 'Server Load', value: '4.2%' },
              ].map((item) => (
                <div key={item.label} className="bg-background p-4 rounded-xl text-center">
                  <span className="text-[10px] font-bold text-on-surface-variant uppercase">{item.label}</span>
                  <p className="text-xl font-display font-bold text-primary mt-1">{item.value}</p>
                </div>
              ))}
            </div>
          </div>
          <div className="p-4 bg-primary/5 rounded-2xl border border-primary/10 text-xs font-semibold leading-relaxed text-primary">
            System tasks are executing normally. Local database instances, background wallet transactions, and webhooks are active and healthy.
          </div>
        </div>

        {/* Quick Config Summary */}
        <div className="bg-secondary-container text-primary rounded-3xl p-8 shadow-level-2 flex flex-col justify-between">
          <div>
            <h4 className="font-display font-bold text-xl tracking-tight leading-tight">Policy Constants</h4>
            <p className="font-body text-primary/70 text-sm mt-3 leading-relaxed font-medium">
              Global fee thresholds currently applied to checkouts:
            </p>
            <ul className="mt-4 flex flex-col gap-2 font-body text-xs font-bold">
              <li className="flex justify-between border-b border-primary/10 pb-1">
                <span>Platform Fee Commission:</span>
                <span>{platformFees}%</span>
              </li>
              <li className="flex justify-between border-b border-primary/10 pb-1">
                <span>New User Wallet Bonus:</span>
                <span>{formatCurrency(signupBonus)}</span>
              </li>
              <li className="flex justify-between">
                <span>Farmer Reward Rate:</span>
                <span>{farmerRewardsRate}% cashback</span>
              </li>
            </ul>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="mt-6 w-full !bg-primary !text-white active:scale-95"
            onClick={() => onNavigate('settings')}
          >
            Configure Values
          </Button>
        </div>
      </div>
    </div>
  );
};

export default AdminHomeTab;
