import React, { useState } from 'react';
import { formatCurrency } from '../../../utils/format';

const formatTime = (isoString) => {
  if (!isoString) return '—';
  const d = new Date(isoString);
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
};

const calcDuration = (start, end) => {
  if (!start || !end) return '—';
  const diff = new Date(end).getTime() - new Date(start).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
};

const DeliveryHistoryTab = ({
  historyOrders,
  loading,
  error,
  onRetry,
}) => {
  const [filterDate, setFilterDate] = useState(new Date().toISOString().split('T')[0]);

  // If backend provides a specific getHistory endpoint, historyOrders would just be it.
  // For now, if we are filtering client-side from a big list:
  const filteredHistory = (historyOrders || []).filter(o => {
    if (o.status !== 'Delivered') return false;
    const orderDate = new Date(o.created_at || o.date).toISOString().split('T')[0];
    return orderDate === filterDate;
  });

  // Calculate simple stats
  const totalDelivered = filteredHistory.length;
  const totalValue = filteredHistory.reduce((acc, curr) => acc + (curr.total_kobo || 0), 0) / 100;
  
  // Avg duration
  let totalMins = 0;
  let durationCount = 0;
  filteredHistory.forEach(o => {
    if (o.created_at && o.delivered_at) { // assuming backend tracks delivered_at
      const diff = new Date(o.delivered_at).getTime() - new Date(o.created_at).getTime();
      totalMins += Math.floor(diff / 60000);
      durationCount++;
    }
  });
  const avgMins = durationCount > 0 ? Math.floor(totalMins / durationCount) : 0;
  const avgTimeStr = avgMins < 60 ? `${avgMins}m` : `${Math.floor(avgMins / 60)}h ${avgMins % 60}m`;

  if (loading && historyOrders.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        <div className="h-24 rounded-2xl bg-slate-800/60 animate-pulse border border-white/5" />
        <div className="h-64 rounded-2xl bg-slate-800/60 animate-pulse border border-white/5" />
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
      <div className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <p className="font-mono font-bold text-white text-sm tracking-wider">DELIVERY HISTORY</p>
          <p className="font-body text-slate-500 text-xs font-medium mt-0.5">Completed orders by date</p>
        </div>
        <input 
          type="date" 
          value={filterDate}
          onChange={(e) => setFilterDate(e.target.value)}
          className="px-4 py-2 rounded-xl bg-slate-900 border border-white/10 text-white font-mono text-sm outline-none focus:border-amber-500/50 cursor-pointer"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-slate-900 border border-white/10 rounded-2xl p-4">
          <p className="font-mono text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-1">Total Delivered</p>
          <p className="font-mono font-bold text-2xl text-white">{totalDelivered}</p>
        </div>
        <div className="bg-slate-900 border border-white/10 rounded-2xl p-4">
          <p className="font-mono text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-1">Value Delivered</p>
          <p className="font-mono font-bold text-2xl text-amber-400">{formatCurrency(totalValue)}</p>
        </div>
        <div className="bg-slate-900 border border-white/10 rounded-2xl p-4">
          <p className="font-mono text-slate-500 text-[10px] font-bold uppercase tracking-widest mb-1">Avg Delivery Time</p>
          <p className="font-mono font-bold text-2xl text-blue-400">{avgMins > 0 ? avgTimeStr : '—'}</p>
        </div>
      </div>

      <div className="bg-slate-900 border border-white/10 rounded-2xl overflow-hidden mt-2">
        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-left border-collapse min-w-[600px]">
            <thead>
              <tr className="bg-slate-950/50 border-b border-white/5">
                <th className="px-5 py-3 font-mono text-[10px] font-bold text-slate-500 uppercase tracking-widest">Order ID</th>
                <th className="px-5 py-3 font-mono text-[10px] font-bold text-slate-500 uppercase tracking-widest">Customer</th>
                <th className="px-5 py-3 font-mono text-[10px] font-bold text-slate-500 uppercase tracking-widest">Value</th>
                <th className="px-5 py-3 font-mono text-[10px] font-bold text-slate-500 uppercase tracking-widest">Dispatched</th>
                <th className="px-5 py-3 font-mono text-[10px] font-bold text-slate-500 uppercase tracking-widest">Duration</th>
                <th className="px-5 py-3 font-mono text-[10px] font-bold text-slate-500 uppercase tracking-widest">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredHistory.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-5 py-12 text-center">
                    <p className="font-mono text-slate-500 text-sm">No completed deliveries for this date.</p>
                  </td>
                </tr>
              ) : (
                filteredHistory.map((order) => (
                  <tr key={order.id} className="border-b border-white/5 hover:bg-slate-800/30 transition-colors">
                    <td className="px-5 py-4 font-mono font-bold text-white text-xs">{order.id}</td>
                    <td className="px-5 py-4 font-body text-slate-300 text-sm">{order.customer?.full_name || 'Customer'}</td>
                    <td className="px-5 py-4 font-mono text-amber-400 text-xs font-bold">{order.total_kobo ? formatCurrency(order.total_kobo / 100) : '—'}</td>
                    <td className="px-5 py-4 font-mono text-slate-400 text-xs">{formatTime(order.created_at || order.date)}</td>
                    <td className="px-5 py-4 font-mono text-slate-400 text-xs">
                      {calcDuration(order.created_at || order.date, order.delivered_at || order.updated_at)}
                    </td>
                    <td className="px-5 py-4">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-green-500/15 text-green-400 border border-green-500/20 uppercase tracking-wider">
                        Delivered
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default DeliveryHistoryTab;
