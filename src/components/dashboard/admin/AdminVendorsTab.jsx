import React from 'react';
import Button from '../../ui/Button';
import Skeleton from '../../ui/Skeleton';
import EmptyState from '../../ui/EmptyState';
import ErrorState from '../../ui/ErrorState';
import useUIStore from '../../../stores/useUIStore';

const renderBadge = (status) => {
  let classes = '';
  if (['Delivered', 'Active', 'Approved', 'Paid', 'Success', 'Resolved'].includes(status))
    classes = 'bg-primary/10 text-primary';
  else if (['In Transit', 'Pending Approval', 'Pending settlement', 'Low Stock'].includes(status))
    classes = 'bg-secondary/15 text-secondary';
  else if (['Out of Stock', 'Failed', 'Cancelled', 'Rejected', 'Suspended', 'Open Dispute'].includes(status))
    classes = 'bg-error/10 text-error';
  else classes = 'bg-surface-container text-on-surface-variant';
  return (
    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${classes}`}>
      {status}
    </span>
  );
};

const AdminVendorsTab = ({ vendors, editingVendor, setEditingVendor, onApprove, onSuspend, onSaveVendorInfo, loading = false, error = null, onRetry }) => {
  const showToast = useUIStore((s) => s.showToast);

  if (loading) {
    return (
      <div className="animate-in fade-in duration-200 text-left bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
        <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-6">Partners & Vendors Management</h3>
        <div className="flex flex-col gap-4">
          <Skeleton variant="order-row" count={5} />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="animate-in fade-in duration-200">
        <ErrorState variant="server" title="Failed to load vendors" message={error} onRetry={onRetry} />
      </div>
    );
  }

  if (vendors.length === 0) {
    return (
      <div className="animate-in fade-in duration-200 text-left bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
        <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-6">Partners & Vendors Management</h3>
        <EmptyState icon="🏪" title="No vendors registered" />
      </div>
    );
  }

  return (
  <>
    <div className="animate-in fade-in duration-200 text-left bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
      <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-6">Partners & Vendors Management</h3>
      <div className="overflow-x-auto no-scrollbar">
        <table className="w-full text-left border-collapse min-w-[640px]">
          <thead>
            <tr className="border-b border-outline-variant/30 font-body text-xs text-on-surface-variant font-bold">
              <th className="pb-3">Vendor Name</th>
              <th className="pb-3">State/Location</th>
              <th className="pb-3">Listed Products</th>
              <th className="pb-3">Performance Score</th>
              <th className="pb-3">Status</th>
              <th className="pb-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {vendors.map((v) => (
              <tr key={v.id} className="border-b border-outline-variant/10 font-body text-sm hover:bg-background/40 transition-colors">
                <td className="py-4">
                  <p className="font-bold text-on-surface">{v.name}</p>
                  <span className="text-xs text-on-surface-variant">{v.contact}</span>
                </td>
                <td className="py-4 font-semibold text-on-surface-variant">{v.location}</td>
                <td className="py-4 font-semibold text-on-surface">{v.productsCount} items</td>
                <td className="py-4">
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold">{v.performance}%</span>
                    <div className="w-16 h-1.5 bg-surface-container rounded-full overflow-hidden">
                      <div className="bg-primary h-full" style={{ width: `${v.performance}%` }}></div>
                    </div>
                  </div>
                </td>
                <td className="py-4">{renderBadge(v.status)}</td>
                <td className="py-4 text-right">
                  <div className="flex gap-2 justify-end">
                    {v.status === 'Pending Approval' && (
                      <Button variant="primary" size="xs" className="!px-3 font-bold" onClick={() => { onApprove(v.id); showToast('Vendor approved.', 'success'); }}>
                        Approve
                      </Button>
                    )}
                    {v.status === 'Active' && (
                      <Button
                        variant="ghost"
                        size="xs"
                        className="!px-3 !bg-error/5 hover:!bg-error/15 !text-error font-bold"
                        onClick={() => { onSuspend(v.id); showToast('Vendor suspended.', 'warning'); }}
                      >
                        Suspend
                      </Button>
                    )}
                    {v.status === 'Suspended' && (
                      <Button variant="primary" size="xs" className="!px-3 font-bold" onClick={() => { onApprove(v.id); showToast('Vendor re-activated.', 'success'); }}>
                        Re-activate
                      </Button>
                    )}
                    <button onClick={() => { setEditingVendor(v); showToast('Opening vendor editor.', 'info'); }} className="font-body text-xs text-primary font-bold hover:underline ml-2 cursor-pointer">
                      Edit
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>

    {/* Edit Vendor Modal */}
    {editingVendor && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
        <div className="w-full max-w-md bg-white rounded-3xl p-6 md:p-8 shadow-level-3 border border-outline-variant/30 text-left">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-display font-bold text-xl text-on-surface">Edit Vendor Account</h3>
            <button onClick={() => setEditingVendor(null)} className="text-on-surface-variant hover:text-on-surface p-1 cursor-pointer" aria-label="Close">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
          <form onSubmit={onSaveVendorInfo} className="flex flex-col gap-4">
            {[
              { label: 'Vendor Name', field: 'name', type: 'text' },
              { label: 'Contact Email', field: 'contact', type: 'email' },
              { label: 'State/Location', field: 'location', type: 'text' },
            ].map(({ label, field, type }) => (
              <div key={field} className="flex flex-col gap-1.5">
                <label className="font-body font-bold text-sm text-on-surface">{label}</label>
                <input
                  type={type}
                  value={editingVendor[field]}
                  onChange={(e) => setEditingVendor({ ...editingVendor, [field]: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-outline-variant font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20"
                />
              </div>
            ))}
            <div className="flex flex-col gap-1.5">
              <label className="font-body font-bold text-sm text-on-surface">Performance Score (%)</label>
              <input
                type="number"
                value={editingVendor.performance}
                onChange={(e) => setEditingVendor({ ...editingVendor, performance: Number(e.target.value) })}
                className="w-full px-4 py-2.5 rounded-xl border border-outline-variant font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20"
              />
            </div>
            <Button type="submit" variant="primary" size="lg" className="w-full mt-4 font-bold">Save Info</Button>
          </form>
        </div>
      </div>
    )}
  </>
  );
};
 
export default AdminVendorsTab;
