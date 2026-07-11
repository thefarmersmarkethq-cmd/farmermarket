import React from 'react';
import Button from '../../ui/Button';
import Skeleton from '../../ui/Skeleton';
import ErrorState from '../../ui/ErrorState';

const REPORT_TABS = [
  { id: 'revenue', label: 'Revenue Reports' },
  { id: 'sales', label: 'Sales Reports' },
  { id: 'vendor', label: 'Vendor Performance' },
  { id: 'state', label: 'State-by-State' },
  { id: 'customer', label: 'Acquisitions' },
];

const AdminReportsTab = ({ reportsTab, setReportsTab, vendors, onShowToast, loading = false, error = null, onRetry }) => {
  if (loading) {
    return (
      <div className="animate-in fade-in duration-300 text-left bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
        <div className="mb-6">
          <h2 className="font-display font-bold text-xl text-on-surface tracking-tight">Interactive Platform Reports</h2>
          <p className="font-body text-xs text-on-surface-variant mt-1 font-medium">Loading report data...</p>
        </div>
        <Skeleton count={6} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="animate-in fade-in duration-300 text-left bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
        <ErrorState variant="server" title="Failed to load reports" message={error} onRetry={onRetry} />
      </div>
    );
  }

  return (
  <div className="animate-in fade-in duration-300 text-left bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
    <div className="mb-6">
      <h2 className="font-display font-bold text-xl text-on-surface tracking-tight">Interactive Platform Reports</h2>
      <p className="font-body text-xs text-on-surface-variant mt-1 font-medium">Select a metrics group below to audit performance benchmarks.</p>
    </div>

    {/* Report sub-tabs */}
    <div className="flex gap-2 border-b border-outline-variant/20 pb-2 mb-8 overflow-x-auto no-scrollbar">
      {REPORT_TABS.map((rt) => (
        <button
          key={rt.id}
          onClick={() => setReportsTab(rt.id)}
          className={`px-4 py-2 rounded-lg font-body text-xs font-bold transition-all whitespace-nowrap min-h-[38px] cursor-pointer ${
            reportsTab === rt.id
              ? 'bg-primary text-secondary-container shadow-sm'
              : 'text-on-surface-variant hover:text-on-surface hover:bg-background'
          }`}
        >
          {rt.label}
        </button>
      ))}
    </div>

    {reportsTab === 'revenue' && (
      <div className="flex flex-col gap-6">
        <h4 className="font-display font-bold text-lg text-on-surface">Revenue Growth Metrics</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[
            { label: 'Gross Merchandise Value (GMV)', value: '₦22,300,000', pct: 82, diff: '82% of Annual Target Achieved' },
            { label: 'Commission Income (Platform Fees)', value: '₦1,115,000', pct: 65, diff: '65% platform margin increase' },
          ].map((item) => (
            <div key={item.label} className="border border-outline-variant/20 rounded-2xl p-5 bg-background/20">
              <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">{item.label}</span>
              <p className="font-display font-bold text-3xl text-on-surface mt-2">{item.value}</p>
              <div className="w-full bg-surface-container h-2 rounded-full overflow-hidden mt-4">
                <div className="bg-primary h-full" style={{ width: `${item.pct}%` }}></div>
              </div>
              <span className="text-[10px] font-bold text-secondary mt-2 block">{item.diff}</span>
            </div>
          ))}
        </div>
        <Button variant="ghost" size="sm" className="mt-4 cursor-pointer" onClick={() => onShowToast('Revenue PDF audit report compiled.', 'success')}>
          Download Full PDF Report
        </Button>
      </div>
    )}

    {reportsTab === 'sales' && (
      <div className="flex flex-col gap-6">
        <h4 className="font-display font-bold text-lg text-on-surface">Marketplace Category Sales</h4>
        <div className="flex flex-col gap-4">
          {[
            { category: 'Grains', sales: '₦4,820,000', percentage: 40 },
            { category: 'Protein (Catfish/Livestock)', sales: '₦3,615,000', percentage: 30 },
            { category: 'Tubers (Yams/Potatoes)', sales: '₦2,410,000', percentage: 20 },
            { category: 'Vegetables & Produce', sales: '₦1,205,000', percentage: 10 },
          ].map((item) => (
            <div key={item.category} className="p-4 border border-outline-variant/10 rounded-xl bg-background/20">
              <div className="flex justify-between items-center text-xs font-bold mb-2">
                <span className="text-on-surface">{item.category}</span>
                <span className="text-primary">{item.sales} ({item.percentage}%)</span>
              </div>
              <div className="w-full bg-surface-container h-2 rounded-full overflow-hidden">
                <div className="bg-primary h-full" style={{ width: `${item.percentage}%` }}></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    )}

    {reportsTab === 'vendor' && (
      <div className="flex flex-col gap-6">
        <h4 className="font-display font-bold text-lg text-on-surface">Vendor Fulfillment Performance</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:hidden">
          {[
            { name: 'Baba G. Farms', batches: 42, rate: '98%', rating: '4.8 ★' },
            { name: 'Kogi Fisheries', batches: 24, rate: '99%', rating: '4.9 ★' },
            { name: 'Benue Growers Co.', batches: 18, rate: '92%', rating: '4.5 ★' },
          ].map((v) => (
            <div key={v.name} className="bg-surface-container-low border border-outline-variant/10 rounded-2xl p-4 flex flex-col gap-2">
              <div className="flex justify-between items-start">
                <p className="font-body font-bold text-sm text-on-surface">{v.name}</p>
                <span className="text-xs font-semibold text-primary">{v.rate} fulfillment</span>
              </div>
              <div className="flex justify-between items-center text-xs font-semibold text-on-surface-variant border-t border-outline-variant/10 pt-2 mt-1">
                <span>Loads: {v.batches}</span>
                <span>Rating: {v.rating}</span>
              </div>
            </div>
          ))}
        </div>
        <div className="hidden md:block overflow-x-auto no-scrollbar">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-outline-variant/20 font-body text-xs text-on-surface-variant font-bold">
                <th className="pb-2">Farm Vendor</th>
                <th className="pb-2">Dispatched Batches</th>
                <th className="pb-2">Fulfillment Rate</th>
                <th className="pb-2">Rating</th>
              </tr>
            </thead>
            <tbody>
              {[
                { name: 'Baba G. Farms', batches: 42, rate: '98%', rating: '4.8 ★' },
                { name: 'Kogi Fisheries', batches: 24, rate: '99%', rating: '4.9 ★' },
                { name: 'Benue Growers Co.', batches: 18, rate: '92%', rating: '4.5 ★' },
              ].map((v) => (
                <tr key={v.name} className="border-b border-outline-variant/10 font-body font-semibold">
                  <td className="py-3 text-on-surface">{v.name}</td>
                  <td className="py-3 text-on-surface-variant">{v.batches} loads</td>
                  <td className="py-3 text-primary">{v.rate}</td>
                  <td className="py-3 text-on-surface">{v.rating}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )}

    {reportsTab === 'state' && (
      <div className="flex flex-col gap-6">
        <h4 className="font-display font-bold text-lg text-on-surface">State-by-State Sales Breakdown</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { state: 'Lagos State', sales: '₦12,450,000', label: 'Primary Urban hub' },
            { state: 'Ogun State', sales: '₦4,800,000', label: 'Farming Corridor' },
            { state: 'Benue State', sales: '₦2,350,000', label: 'Tuber Corridor' },
          ].map((st) => (
            <div key={st.state} className="p-4 rounded-xl border border-outline-variant/15 text-left bg-background/20">
              <span className="text-[10px] font-bold text-on-surface-variant uppercase">{st.label}</span>
              <p className="font-display font-bold text-lg text-on-surface mt-2">{st.state}</p>
              <p className="font-body font-bold text-sm text-primary mt-1">{st.sales}</p>
            </div>
          ))}
        </div>
      </div>
    )}

    {reportsTab === 'customer' && (
      <div className="flex flex-col gap-6">
        <h4 className="font-display font-bold text-lg text-on-surface">Customer Acquisitions Track</h4>
        <div className="p-6 border border-outline-variant/15 rounded-2xl bg-background/10 text-center">
          <span className="text-xs font-bold text-on-surface-variant block mb-2">New signups this week</span>
          <p className="font-display font-bold text-4xl text-primary">124 users</p>
          <p className="font-body text-xs text-secondary font-bold mt-2">↑ 28% increase compared to last week</p>
        </div>
      </div>
    )}
  </div>
  );
};

export default AdminReportsTab;
