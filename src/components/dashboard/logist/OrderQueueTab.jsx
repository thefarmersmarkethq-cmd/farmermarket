import React, { useState, useMemo } from 'react';

const PriorityBadge = ({ priority }) => {
  const map = {
    high: 'bg-error-container text-on-error-container',
    medium: 'bg-secondary-container text-on-secondary-container',
    low: 'bg-surface-container-high text-on-surface-variant',
  };
  return (
    <span className={`text-[10px] font-body font-bold uppercase tracking-wide px-2 py-0.5 rounded-full ${map[priority] || map.medium}`}>
      {priority}
    </span>
  );
};

const OrderRow = ({ delivery, riders, isSelected, onSelect, onDispatch }) => {
  const availableRiders = riders.filter((r) => r.status !== 'offline' && r.status !== 'maintenance');
  const [assigning, setAssigning] = useState(false);
  const [riderId, setRiderId] = useState('');

  const handleDispatch = () => {
    if (riderId) onDispatch(delivery.id, riderId);
    setAssigning(false);
  };

  return (
    <div
      onClick={() => onSelect(delivery.id)}
      className={`p-4 rounded-2xl border cursor-pointer transition-all font-body ${
        isSelected ? 'border-primary bg-primary-container/40 shadow-level-1' : 'border-outline-variant/20 bg-white hover:border-primary/40'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-display font-bold text-on-surface">{delivery.id}</span>
            <PriorityBadge priority={delivery.priority || 'medium'} />
          </div>
          <p className="text-sm font-semibold text-on-surface mt-1 truncate">
            {delivery.items} → <span className="text-primary">{delivery.customerName || 'Customer'}</span>
          </p>
          <p className="text-xs text-on-surface-variant mt-0.5 truncate">
            📍 {delivery.pickupHub || 'Distribution Hub'} → {delivery.consumerAddress || 'Delivery Address'}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="font-display font-bold text-primary text-base">₦{(delivery.total || 0).toLocaleString()}</p>
          <p className="text-[11px] text-on-surface-variant mt-1 font-medium">{delivery.createdAt || 'Recent'}</p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 mt-3 pt-2 border-t border-outline-variant/10">
        <div className="flex items-center gap-2">
          <span className={`text-[11px] font-body font-bold px-2.5 py-1 rounded-full ${
            delivery.status === 'In Transit'
              ? 'bg-primary-container text-on-primary-container'
              : delivery.status === 'Delivered'
              ? 'bg-secondary text-on-secondary'
              : 'bg-surface-container-high text-on-surface-variant'
          }`}>
            {delivery.status}
          </span>
          {delivery.customerPhone && (
            <a
              href={`tel:${delivery.customerPhone}`}
              onClick={(e) => e.stopPropagation()}
              className="text-xs text-on-surface-variant hover:text-primary flex items-center gap-1 px-2 py-0.5 rounded-md hover:bg-surface-container"
              title="Call Customer"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
              <span>Call</span>
            </a>
          )}
        </div>

        {delivery.riderName ? (
          <span className="text-xs text-on-surface-variant font-medium">
            Assigned: <span className="font-bold text-on-surface">{delivery.riderName}</span>
          </span>
        ) : (
          <button
            onClick={(e) => { e.stopPropagation(); setAssigning((v) => !v); }}
            className="px-4 py-2 rounded-full bg-primary text-white font-body font-bold text-xs hover:bg-primary-container hover:text-on-primary-container transition-all cursor-pointer shadow-sm"
          >
            {assigning ? 'Cancel' : 'Dispatch Rider'}
          </button>
        )}
      </div>

      {assigning && !delivery.riderName && (
        <div className="mt-3 p-3 bg-surface-container-low rounded-xl border border-outline-variant/30 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 animate-in fade-in duration-200" onClick={(e) => e.stopPropagation()}>
          <select
            value={riderId}
            onChange={(e) => setRiderId(e.target.value)}
            className="flex-1 px-3 py-2 rounded-xl border border-outline-variant/40 bg-white text-on-surface font-body text-sm focus:outline-none focus:ring-2 focus:ring-primary cursor-pointer"
          >
            <option value="">Select an available rider…</option>
            {availableRiders.map((r) => (
              <option key={r.id} value={r.id}>{r.name} · {r.vehicle} ({r.hub || 'Hub'})</option>
            ))}
          </select>
          <button
            onClick={handleDispatch}
            disabled={!riderId}
            className="px-5 py-2 rounded-xl bg-secondary text-white font-body font-bold text-xs disabled:opacity-40 hover:bg-secondary/90 transition-all cursor-pointer"
          >
            Confirm Dispatch
          </button>
        </div>
      )}
    </div>
  );
};

const OrderQueueTab = ({
  deliveries = [],
  riders = [],
  loading,
  error,
  onRefresh,
  onAssignRider,
  onSelectDelivery,
  selectedId,
  title = 'Order Queue',
  emptyText = 'No orders in the queue.',
}) => {
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');

  const filteredDeliveries = useMemo(() => {
    return deliveries.filter((d) => {
      const matchesSearch =
        !search ||
        (d.id && d.id.toLowerCase().includes(search.toLowerCase())) ||
        (d.customerName && d.customerName.toLowerCase().includes(search.toLowerCase())) ||
        (d.consumerAddress && d.consumerAddress.toLowerCase().includes(search.toLowerCase())) ||
        (d.items && d.items.toLowerCase().includes(search.toLowerCase()));

      const matchesPriority =
        priorityFilter === 'all' || (d.priority || 'medium').toLowerCase() === priorityFilter.toLowerCase();

      return matchesSearch && matchesPriority;
    });
  }, [deliveries, search, priorityFilter]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-on-surface-variant font-body">
        <span className="w-8 h-8 rounded-full border-2 border-outline-variant border-t-primary animate-spin" />
        <p className="mt-3 text-sm font-medium">Loading orders…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center font-body bg-white rounded-3xl p-8 border border-outline-variant/20">
        <p className="text-error font-bold">Could not load orders</p>
        <p className="text-sm text-on-surface-variant mt-1">{error}</p>
        {onRefresh && (
          <button onClick={onRefresh} className="mt-4 px-5 py-2.5 rounded-full bg-primary text-white font-bold text-xs cursor-pointer">
            Retry
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header with Title & Stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-lg text-on-surface">{title}</h3>
          <p className="text-xs text-on-surface-variant font-body">Orders awaiting rider dispatch</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-primary bg-primary/10 px-3 py-1 rounded-full">
            {filteredDeliveries.length} order{filteredDeliveries.length === 1 ? '' : 's'}
          </span>
          {onRefresh && (
            <button
              onClick={onRefresh}
              className="p-2 rounded-full hover:bg-surface-container text-on-surface-variant transition-colors cursor-pointer"
              title="Refresh queue"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>
            </button>
          )}
        </div>
      </div>

      {/* Search and Priority Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 bg-white p-3 rounded-2xl border border-outline-variant/20 shadow-sm">
        <div className="relative flex-1">
          <svg className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input
            type="text"
            placeholder="Search by order ID, customer, address, or item..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-surface-container-low border border-outline-variant/30 text-sm font-body text-on-surface outline-none focus:ring-2 focus:ring-primary/20 transition-all"
          />
        </div>

        <div className="flex gap-1 overflow-x-auto no-scrollbar">
          {['all', 'high', 'medium', 'low'].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPriorityFilter(p)}
              className={`px-3 py-1.5 rounded-xl font-body text-xs font-bold capitalize transition-all whitespace-nowrap cursor-pointer ${
                priorityFilter === p
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {p === 'all' ? 'All Priority' : `${p}`}
            </button>
          ))}
        </div>
      </div>

      {/* Orders List */}
      {deliveries.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center bg-white rounded-3xl border border-outline-variant/20 p-8">
          <div className="w-12 h-12 rounded-full bg-secondary-container/20 text-primary flex items-center justify-center mb-3">
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="3" width="15" height="13"></rect><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon><circle cx="5.5" cy="18.5" r="2.5"></circle><circle cx="18.5" cy="18.5" r="2.5"></circle></svg>
          </div>
          <p className="font-body font-bold text-on-surface">{emptyText}</p>
          <p className="text-xs text-on-surface-variant mt-1">New incoming orders will appear here automatically.</p>
        </div>
      ) : filteredDeliveries.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center bg-white rounded-3xl border border-outline-variant/20 p-6">
          <p className="font-body font-bold text-on-surface">No matching orders found</p>
          <p className="text-xs text-on-surface-variant mt-1">Try changing your search terms or priority filter.</p>
          <button
            onClick={() => { setSearch(''); setPriorityFilter('all'); }}
            className="mt-3 text-xs font-bold text-primary hover:underline cursor-pointer"
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredDeliveries.map((d) => (
            <OrderRow
              key={d.id}
              delivery={d}
              riders={riders}
              isSelected={selectedId === d.id}
              onSelect={onSelectDelivery}
              onDispatch={onAssignRider}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default OrderQueueTab;
