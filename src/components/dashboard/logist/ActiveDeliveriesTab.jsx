import React from 'react';
import { formatCurrency } from '../../../utils/format';

const ageLabel = (createdAt) => {
  if (!createdAt) return '—';
  const diff = Date.now() - new Date(createdAt).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
};

const isDelayed = (createdAt) => {
  if (!createdAt) return false;
  return Date.now() - new Date(createdAt).getTime() > 4 * 60 * 60 * 1000;
};

const ActiveDeliveriesTab = ({
  orders,
  riders,
  loading,
  error,
  onFulfill,
  onRetry,
}) => {
  const activeOrders = (orders || []).filter((o) => o.status === 'In Transit');

  if (loading && activeOrders.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-32 rounded-2xl bg-slate-800/60 animate-pulse border border-white/5" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-6 text-center">
        <p className="text-red-400 font-mono text-sm font-bold mb-3">{error}</p>
        <button onClick={onRetry} className="text-amber-400 font-body text-sm font-bold hover:underline cursor-pointer">Retry</button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-between items-center">
        <div>
          <p className="font-mono font-bold text-white text-sm tracking-wider">ACTIVE BOARD</p>
          <p className="font-body text-slate-500 text-xs font-medium mt-0.5">
            {activeOrders.length} order{activeOrders.length !== 1 ? 's' : ''} in transit
          </p>
        </div>
      </div>

      {activeOrders.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 gap-4 border border-dashed border-white/10 rounded-2xl">
          <div className="w-12 h-12 bg-slate-800 rounded-2xl flex items-center justify-center">
            <svg className="w-6 h-6 text-slate-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
          </div>
          <p className="font-mono font-bold text-slate-400 text-sm">No active deliveries</p>
          <p className="font-body text-slate-600 text-xs text-center max-w-xs">
            All dispatched orders have been successfully delivered.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {activeOrders.map((order) => {
            const delayed = isDelayed(order.created_at || order.date);
            const age = ageLabel(order.created_at || order.date);
            // Try to find assigned rider. Currently the backend might not return rider_id, so this is a placeholder check.
            const riderName = order.rider_id ? riders?.find(r => r.id === order.rider_id)?.name : 'Unassigned Rider';
            
            return (
              <div
                key={order.id}
                className={`bg-slate-900 border rounded-2xl p-5 flex flex-col gap-4 transition-all ${
                  delayed ? 'border-red-500/30' : 'border-white/10'
                }`}
              >
                <div className="flex justify-between items-start gap-2">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-white text-sm">{order.id}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30 uppercase tracking-wider">
                        In Transit
                      </span>
                    </div>
                    <p className="font-body text-slate-300 font-semibold text-sm truncate max-w-[200px]">
                      {order.customer?.full_name || order.customer?.email || 'Customer'}
                    </p>
                  </div>
                  <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg ${delayed ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-slate-800 text-slate-400'}`}>
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
                    <span className="font-mono text-xs font-bold">{age}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 p-3 bg-slate-950/50 rounded-xl border border-white/5">
                  <div>
                    <p className="font-mono text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-1">Rider</p>
                    <p className="font-body text-slate-300 text-xs font-semibold truncate">{riderName}</p>
                  </div>
                  <div>
                    <p className="font-mono text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-1">Value</p>
                    <p className="font-mono text-amber-400 text-xs font-bold">{order.total_kobo ? formatCurrency(order.total_kobo / 100) : '—'}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="font-mono text-[10px] text-slate-500 font-bold uppercase tracking-widest mb-1">Destination</p>
                    <p className="font-body text-slate-400 text-xs truncate">📍 {order.delivery_address || 'Not specified'}</p>
                  </div>
                </div>

                <div className="flex gap-3 mt-auto">
                  <button
                    onClick={() => onFulfill(order)}
                    className="flex-1 py-2.5 rounded-xl bg-green-500/10 hover:bg-green-500/20 border border-green-500/20 text-green-400 font-body font-bold text-sm transition-all cursor-pointer flex items-center justify-center gap-2"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12" /></svg>
                    Mark Delivered
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ActiveDeliveriesTab;
