import React, { useState } from 'react';
import Button from '../../ui/Button';
import Skeleton from '../../ui/Skeleton';
import EmptyState from '../../ui/EmptyState';
import ErrorState from '../../ui/ErrorState';
import useUIStore from '../../../stores/useUIStore';
import { formatCurrency } from '../../../utils/format';

const renderBadge = (status) => {
  let classes = '';
  if (['Delivered', 'Active', 'Approved', 'Paid', 'Success', 'Resolved'].includes(status))
    classes = 'bg-primary/10 text-primary';
  else if (['In Transit', 'Pending Approval', 'Pending settlement', 'Low Stock', 'Processing'].includes(status))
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

const AdminOrdersTab = ({ orders, trackingOrder, setTrackingOrder, onResolveDispute, onIssueRefund, loading = false, fetchError = null, onRetry }) => {
  const showToast = useUIStore((s) => s.showToast);
  const [resolvingDispute, setResolvingDispute] = useState(null);
  const [outcome, setOutcome] = useState('payout'); // 'payout' or 'refund'
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const handleOpenResolve = (order) => {
    setResolvingDispute(order);
    setOutcome('payout');
    setNotes('');
    setError('');
    showToast('Opening dispute resolution for ' + order.id, 'info');
  };

  const handleResolveSubmit = (e) => {
    e.preventDefault();
    if (!notes.trim()) {
      setError('Please provide resolution notes.');
      return;
    }
    if (notes.trim().length < 10) {
      setError('Resolution notes must be at least 10 characters.');
      return;
    }
    onResolveDispute(resolvingDispute.id, outcome, notes);
    setResolvingDispute(null);
  };

  if (loading) {
    return (
      <div className="animate-in fade-in duration-200 text-left bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
        <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-6">Operations & Order Fulfillment</h3>
        <div className="flex flex-col gap-4">
          <Skeleton variant="order-row" count={5} />
        </div>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="animate-in fade-in duration-200">
        <ErrorState variant="server" title="Failed to load orders" message={fetchError} onRetry={onRetry} />
      </div>
    );
  }

  if (orders.length === 0) {
    return (
      <div className="animate-in fade-in duration-200 text-left bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
        <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-6">Operations & Order Fulfillment</h3>
        <EmptyState icon="📋" title="No orders found" message="No orders match current filters." />
      </div>
    );
  }

  return (
    <>
      <div className="animate-in fade-in duration-200 text-left bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
        <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-6">Operations & Order Fulfillment</h3>

        {/* Mobile/Tablet Card View */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:hidden mb-6">
          {orders.map((o) => (
            <div key={o.id} className="bg-surface-container-low border border-outline-variant/10 rounded-2xl p-5 flex flex-col gap-3">
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-body font-bold text-sm text-on-surface">{o.id}</p>
                  <span className="text-xs text-on-surface-variant">{o.date}</span>
                </div>
                <div className="flex flex-col items-end gap-1.5">
                  {renderBadge(o.status)}
                  {o.disputeStatus !== 'None' && renderBadge(o.disputeStatus)}
                </div>
              </div>
              <div className="flex justify-between items-center text-xs font-semibold text-on-surface-variant border-t border-outline-variant/10 pt-3">
                <div>
                  <p className="font-semibold text-on-surface">{o.customer}</p>
                  <span className="text-[10px] block mt-0.5">{o.items}</span>
                </div>
                <span>Total: <strong className="text-on-surface">{formatCurrency(o.totalValue)}</strong></span>
              </div>
              <div className="flex justify-end gap-2 border-t border-outline-variant/10 pt-3 mt-1">
                <Button variant="primary" size="xs" className="!px-3 font-bold" onClick={() => setTrackingOrder(o)}>Track</Button>
                {o.disputeStatus !== 'None' && o.disputeStatus !== 'Resolved' && (
                  <Button variant="ghost" size="xs" className="!px-3 !bg-primary/5 hover:!bg-primary/10 !text-primary font-bold" onClick={() => handleOpenResolve(o)}>Resolve Dispute</Button>
                )}
                {o.paymentStatus !== 'Refunded' && (
                  <Button variant="ghost" size="xs" className="!px-3 !bg-error/5 hover:!bg-error/15 !text-error font-bold" onClick={() => onIssueRefund(o.id, o.totalValue, o.customer)}>Issue Refund</Button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto no-scrollbar">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-outline-variant/30 font-body text-xs text-on-surface-variant font-bold">
                <th className="pb-3">Order ID</th>
                <th className="pb-3">Customer</th>
                <th className="pb-3">Date</th>
                <th className="pb-3">Total Value</th>
                <th className="pb-3">Fulfillment Status</th>
                <th className="pb-3">Dispute State</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-b border-outline-variant/10 font-body text-sm hover:bg-background/40 transition-colors">
                  <td className="py-4 font-bold text-on-surface">{o.id}</td>
                  <td className="py-4">
                    <p className="font-semibold text-on-surface">{o.customer}</p>
                    <span className="text-xs text-on-surface-variant">{o.items}</span>
                  </td>
                  <td className="py-4 text-on-surface-variant font-medium">{o.date}</td>
                  <td className="py-4 font-bold text-on-surface">{formatCurrency(o.totalValue)}</td>
                  <td className="py-4">{renderBadge(o.status)}</td>
                  <td className="py-4">
                    {o.disputeStatus === 'None'
                      ? <span className="text-xs text-on-surface-variant font-medium">None</span>
                      : renderBadge(o.disputeStatus)
                    }
                  </td>
                  <td className="py-4 text-right">
                    <div className="flex gap-2 justify-end">
                      <Button variant="primary" size="xs" className="!px-3 font-bold" onClick={() => setTrackingOrder(o)}>Track</Button>
                      {o.disputeStatus !== 'None' && o.disputeStatus !== 'Resolved' && (
                        <Button variant="ghost" size="xs" className="!px-3 !bg-primary/5 hover:!bg-primary/10 !text-primary font-bold" onClick={() => handleOpenResolve(o)}>Resolve Dispute</Button>
                      )}
                      {o.paymentStatus !== 'Refunded' && (
                        <Button variant="ghost" size="xs" className="!px-3 !bg-error/5 hover:!bg-error/15 !text-error font-bold" onClick={() => onIssueRefund(o.id, o.totalValue, o.customer)}>Issue Refund</Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Order Tracking Modal */}
      {trackingOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 md:p-8 shadow-level-3 border border-outline-variant/30 text-left animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-display font-bold text-xl text-on-surface">Fulfillment Tracker</h3>
              <button onClick={() => setTrackingOrder(null)} className="text-on-surface-variant hover:text-on-surface p-1 cursor-pointer" aria-label="Close">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>
            <div className="flex flex-col gap-6">
              <div>
                <p className="font-body font-bold text-sm text-on-surface">{trackingOrder.id} · {trackingOrder.customer}</p>
                <p className="font-body text-xs text-on-surface-variant font-medium mt-1">Delivery Hub: {trackingOrder.deliveryHub}</p>
              </div>
              <div className="flex flex-col gap-4 border-l-2 border-primary/20 pl-4 ml-2">
                {[
                  { state: 'Placed & Paid', desc: 'Transaction approved on Paystack gateway', active: true },
                  { state: 'Processing', desc: 'Vendor packing harvest items', active: ['Processing', 'In Transit', 'Delivered'].includes(trackingOrder.status) },
                  { state: 'In Transit', desc: 'Dispatched to regional hub depot', active: ['In Transit', 'Delivered'].includes(trackingOrder.status) },
                  { state: 'Delivered', desc: 'Rider dropped off cargo package', active: trackingOrder.status === 'Delivered' },
                ].map((step) => (
                  <div key={step.state} className="relative">
                    <span className={`w-3.5 h-3.5 rounded-full absolute -left-[23px] top-1 border-2 border-white ${step.active ? 'bg-primary' : 'bg-outline-variant'}`}></span>
                    <p className={`font-body font-bold text-sm ${step.active ? 'text-on-surface' : 'text-on-surface-variant'}`}>{step.state}</p>
                    <p className="font-body text-xs text-on-surface-variant font-medium mt-0.5">{step.desc}</p>
                  </div>
                ))}
              </div>
              <div className="flex justify-between items-center border-t border-outline-variant/20 pt-4 mt-2">
                <span className="font-body text-xs text-on-surface-variant font-bold">Fulfillment Status:</span>
                {renderBadge(trackingOrder.status)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dispute Resolution Modal */}
      {resolvingDispute && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 md:p-8 shadow-level-3 border border-outline-variant/30 text-left animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-6">
              <h3 className="font-display font-bold text-xl text-on-surface">Resolve Dispute</h3>
              <button onClick={() => setResolvingDispute(null)} className="text-on-surface-variant hover:text-on-surface p-1 cursor-pointer" aria-label="Close">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>
            <form onSubmit={handleResolveSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider">Order ID</span>
                <p className="font-body font-bold text-sm text-on-surface">{resolvingDispute.id}</p>
              </div>
              
              <div className="flex flex-col gap-1.5 mt-2">
                <label className="font-body font-bold text-sm text-on-surface">Resolution Outcome</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setOutcome('payout')}
                    className={`px-4 py-3 rounded-xl border font-body text-xs font-bold transition-all cursor-pointer ${
                      outcome === 'payout'
                        ? 'bg-primary border-primary text-white shadow-sm'
                        : 'bg-background border-outline-variant/20 text-on-surface hover:bg-surface-container'
                    }`}
                  >
                    Payout Vendor
                  </button>
                  <button
                    type="button"
                    onClick={() => setOutcome('refund')}
                    className={`px-4 py-3 rounded-xl border font-body text-xs font-bold transition-all cursor-pointer ${
                      outcome === 'refund'
                        ? 'bg-error border-error text-white shadow-sm'
                        : 'bg-background border-outline-variant/20 text-on-surface hover:bg-surface-container'
                    }`}
                  >
                    Refund Customer
                  </button>
                </div>
                <p className="text-[10px] text-on-surface-variant font-medium mt-1">
                  {outcome === 'payout' 
                    ? 'Releases held funds to the vendor and closes the customer dispute.' 
                    : 'Cancels order and logs refund transaction to buyer wallet.'}
                </p>
              </div>

              <div className="flex flex-col gap-1.5 mt-2">
                <label className="font-body font-bold text-sm text-on-surface">Resolution Notes *</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Describe resolution details, reasoning, or findings..."
                  className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-background/50 font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all min-h-[90px] resize-none"
                />
              </div>

              {error && (
                <p className="text-error font-body text-xs font-bold">{error}</p>
              )}

              <div className="flex justify-end gap-3 mt-4 pt-4 border-t border-outline-variant/10">
                <Button type="button" variant="ghost" size="md" onClick={() => setResolvingDispute(null)}>Cancel</Button>
                <Button type="submit" variant="primary" size="md">Confirm Resolution</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default AdminOrdersTab;
