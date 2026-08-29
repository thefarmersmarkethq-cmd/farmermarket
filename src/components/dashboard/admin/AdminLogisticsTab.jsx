import React, { useState } from 'react';
import Button from '../../ui/Button';
import Skeleton from '../../ui/Skeleton';
import EmptyState from '../../ui/EmptyState';
import ErrorState from '../../ui/ErrorState';
import { formatCurrency } from '../../../utils/format';

// ─────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────

const renderBadge = (status) => {
  let classes = '';
  if (['Active', 'Delivered', 'On Delivery'].includes(status))
    classes = 'bg-primary/10 text-primary';
  else if (['In Transit', 'Processing', 'Out for Delivery'].includes(status))
    classes = 'bg-secondary/15 text-secondary';
  else if (['Off Duty', 'Delayed', 'Cancelled'].includes(status))
    classes = 'bg-error/10 text-error';
  else classes = 'bg-surface-container text-on-surface-variant';
  return (
    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${classes}`}>
      {status}
    </span>
  );
};

const elapsed = (dispatchedAt) => {
  if (!dispatchedAt) return '—';
  const diff = Date.now() - new Date(dispatchedAt).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m ago`;
};

const SECTIONS = [
  { id: 'board', label: '🗺️ Delivery Board' },
  { id: 'hubs',  label: '🏢 Hubs & Zones' },
  { id: 'riders', label: '🏍️ Riders' },
];

// ─────────────────────────────────────────────────────────────────
// Sub-section: Live Delivery Board
// ─────────────────────────────────────────────────────────────────

const DeliveryBoard = ({ deliveries, riders, onMarkDelivered, onAssignRider, loading, error, onRetry }) => {
  const [hubFilter, setHubFilter] = useState('all');
  const [assigningOrder, setAssigningOrder] = useState(null);
  const [selectedRider, setSelectedRider] = useState('');

  if (loading) return <div className="flex flex-col gap-4"><Skeleton variant="order-row" count={4} /></div>;
  if (error) return <ErrorState variant="server" title="Failed to load deliveries" message={error} onRetry={onRetry} />;

  const hubs = ['all', ...new Set(deliveries.map((d) => d.deliveryHub).filter(Boolean))];
  const filtered = hubFilter === 'all' ? deliveries : deliveries.filter((d) => d.deliveryHub === hubFilter);

  const handleAssign = () => {
    if (!selectedRider || !assigningOrder) return;
    onAssignRider(selectedRider, assigningOrder.id);
    setAssigningOrder(null);
    setSelectedRider('');
  };

  return (
    <div className="flex flex-col gap-6">
      {/* KPI strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        {[
          { label: 'Active Deliveries', value: deliveries.length, color: 'text-primary' },
          { label: 'Delivery Hubs', value: hubs.length - 1, color: 'text-secondary' },
          { label: 'Riders On Duty', value: riders.filter((r) => r.status === 'Active' || r.status === 'On Delivery').length, color: 'text-on-surface' },
        ].map((kpi) => (
          <div key={kpi.label} className="bg-background border border-outline-variant/20 rounded-2xl p-5 flex flex-col gap-1">
            <p className={`font-display font-bold text-3xl ${kpi.color}`}>{kpi.value}</p>
            <p className="font-body text-xs text-on-surface-variant font-semibold">{kpi.label}</p>
          </div>
        ))}
      </div>

      {/* Hub filter pills */}
      {hubs.length > 1 && (
        <div className="flex gap-2 flex-wrap">
          {hubs.map((hub) => (
            <button
              key={hub}
              onClick={() => setHubFilter(hub)}
              className={`px-4 py-1.5 rounded-full font-body text-xs font-bold transition-all cursor-pointer ${
                hubFilter === hub
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-surface-container text-on-surface-variant hover:bg-outline-variant/20'
              }`}
            >
              {hub === 'all' ? 'All Hubs' : hub}
            </button>
          ))}
        </div>
      )}

      {/* Delivery cards */}
      {filtered.length === 0 ? (
        <EmptyState
          icon="🎉"
          title="No active deliveries"
          message="All current orders have been delivered or none are in transit."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((delivery) => (
            <div
              key={delivery.id}
              className="bg-white border border-outline-variant/20 rounded-2xl p-5 flex flex-col gap-3 shadow-level-1 hover:shadow-level-2 transition-shadow"
            >
              {/* Header */}
              <div className="flex justify-between items-start gap-2">
                <div className="min-w-0">
                  <p className="font-body font-bold text-sm text-on-surface truncate">{delivery.id}</p>
                  <p className="font-body text-xs text-on-surface-variant font-medium truncate">{delivery.customer}</p>
                </div>
                {renderBadge(delivery.status)}
              </div>

              {/* Details */}
              <div className="flex flex-col gap-1.5 border-t border-outline-variant/10 pt-3">
                <div className="flex items-start gap-2">
                  <span className="text-on-surface-variant mt-0.5">
                    <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"></polygon></svg>
                  </span>
                  <p className="font-body text-xs text-on-surface font-semibold leading-tight">{delivery.deliveryAddress}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-on-surface-variant">
                    <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                  </span>
                  <p className="font-body text-xs text-on-surface-variant font-medium">Dispatched {elapsed(delivery.dispatchedAt)}</p>
                </div>
                {delivery.assignedRider ? (
                  <div className="flex items-center gap-2">
                    <span className="text-on-surface-variant">
                      <svg className="w-3.5 h-3.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="18.5" cy="17.5" r="3.5"></circle><circle cx="5.5" cy="17.5" r="3.5"></circle><circle cx="15" cy="5" r="1"></circle><path d="M12 17.5V14l-3-3 4-3 2 3h2"></path></svg>
                    </span>
                    <p className="font-body text-xs font-semibold text-primary">{delivery.assignedRider}</p>
                  </div>
                ) : (
                  <p className="font-body text-[10px] text-on-surface-variant/70 italic">No rider assigned</p>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-1">
                {riders.length > 0 && (
                  <Button
                    variant="ghost"
                    size="xs"
                    className="!px-3 !bg-secondary/5 hover:!bg-secondary/15 !text-secondary font-bold flex-1"
                    onClick={() => setAssigningOrder(delivery)}
                  >
                    Assign Rider
                  </Button>
                )}
                <Button
                  variant="primary"
                  size="xs"
                  className="!px-3 font-bold flex-1"
                  onClick={() => onMarkDelivered(delivery.id)}
                >
                  ✓ Delivered
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Assign Rider Modal */}
      {assigningOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="w-full max-w-sm bg-white rounded-3xl p-6 md:p-8 shadow-level-3 border border-outline-variant/30 text-left animate-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-5">
              <h3 className="font-display font-bold text-lg text-on-surface">Assign Rider</h3>
              <button onClick={() => setAssigningOrder(null)} className="text-on-surface-variant hover:text-on-surface p-1 cursor-pointer" aria-label="Close">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>
            <p className="font-body text-xs text-on-surface-variant font-semibold mb-4">Order: <span className="text-on-surface">{assigningOrder.id}</span></p>
            <div className="flex flex-col gap-3">
              <select
                value={selectedRider}
                onChange={(e) => setSelectedRider(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-background font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 cursor-pointer"
                aria-label="Select rider"
              >
                <option value="">Select a rider…</option>
                {riders
                  .filter((r) => r.status === 'Active')
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} — {r.hub}
                    </option>
                  ))}
              </select>
              <div className="flex justify-end gap-3 mt-2">
                <Button variant="ghost" size="md" onClick={() => setAssigningOrder(null)}>Cancel</Button>
                <Button variant="primary" size="md" onClick={handleAssign} disabled={!selectedRider}>Assign</Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────
// Sub-section: Hubs & Zones
// ─────────────────────────────────────────────────────────────────

const EMPTY_HUB = { name: '', capacity: '', eta: '', zone: '' };

const HubsPanel = ({ hubs, onAddHub, onRemoveHub }) => {
  const [form, setForm] = useState(EMPTY_HUB);
  const [showForm, setShowForm] = useState(false);
  const [formError, setFormError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setFormError('Hub name is required.'); return; }
    onAddHub({ ...form, name: form.name.trim(), capacity: Number(form.capacity) || 50 });
    setForm(EMPTY_HUB);
    setShowForm(false);
    setFormError('');
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <p className="font-body font-bold text-sm text-on-surface">Delivery Hubs</p>
          <p className="font-body text-xs text-on-surface-variant font-medium mt-0.5">Manage regional dispatch hubs and their configurations</p>
        </div>
        <Button variant="primary" size="sm" onClick={() => { setShowForm((v) => !v); setFormError(''); }}>
          {showForm ? 'Cancel' : '+ Add Hub'}
        </Button>
      </div>

      {/* Add Hub Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-background border border-outline-variant/30 rounded-2xl p-5 flex flex-col gap-3 animate-in fade-in duration-200">
          <p className="font-body font-bold text-sm text-on-surface mb-1">New Hub</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { key: 'name', label: 'Hub Name *', placeholder: 'e.g. Lagos Island' },
              { key: 'zone', label: 'Zone', placeholder: 'e.g. South West' },
              { key: 'eta', label: 'Est. Delivery Time', placeholder: 'e.g. 2–4 hrs' },
              { key: 'capacity', label: 'Daily Capacity', placeholder: 'e.g. 50', type: 'number' },
            ].map(({ key, label, placeholder, type = 'text' }) => (
              <div key={key} className="flex flex-col gap-1">
                <label className="font-body font-bold text-xs text-on-surface-variant uppercase tracking-wider">{label}</label>
                <input
                  type={type}
                  value={form[key]}
                  onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                  placeholder={placeholder}
                  className="px-4 py-2.5 rounded-xl border border-outline-variant bg-white font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20"
                />
              </div>
            ))}
          </div>
          {formError && <p className="text-error font-body text-xs font-bold">{formError}</p>}
          <div className="flex justify-end gap-3 pt-1">
            <Button type="button" variant="ghost" size="sm" onClick={() => { setShowForm(false); setFormError(''); }}>Cancel</Button>
            <Button type="submit" variant="primary" size="sm">Add Hub</Button>
          </div>
        </form>
      )}

      {/* Hubs Grid */}
      {hubs.length === 0 ? (
        <EmptyState icon="🏢" title="No hubs configured" message="Add your first delivery hub to start managing zones." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {hubs.map((hub) => (
            <div key={hub.name} className="bg-white border border-outline-variant/20 rounded-2xl p-5 flex flex-col gap-3 shadow-level-1">
              <div className="flex justify-between items-start gap-2">
                <div className="min-w-0">
                  <p className="font-body font-bold text-sm text-on-surface truncate">{hub.name}</p>
                  {hub.zone && <p className="font-body text-xs text-on-surface-variant font-medium">{hub.zone}</p>}
                </div>
                <button
                  onClick={() => onRemoveHub(hub.name)}
                  className="text-on-surface-variant/40 hover:text-error transition-colors p-1 cursor-pointer flex-shrink-0"
                  aria-label={`Remove ${hub.name}`}
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 border-t border-outline-variant/10 pt-3">
                <div>
                  <p className="font-body text-[10px] text-on-surface-variant font-bold uppercase tracking-wider">Capacity</p>
                  <p className="font-body font-bold text-sm text-on-surface">{hub.capacity || '—'}/day</p>
                </div>
                <div>
                  <p className="font-body text-[10px] text-on-surface-variant font-bold uppercase tracking-wider">Est. Time</p>
                  <p className="font-body font-bold text-sm text-on-surface">{hub.eta || '—'}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────
// Sub-section: Rider Management
// ─────────────────────────────────────────────────────────────────

const EMPTY_RIDER = { name: '', phone: '', hub: '', status: 'Active' };

const RidersPanel = ({ riders, hubs, onAddRider, onUpdateRider, onRemoveRider }) => {
  const [form, setForm] = useState(EMPTY_RIDER);
  const [showForm, setShowForm] = useState(false);
  const [editingRider, setEditingRider] = useState(null);
  const [formError, setFormError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) { setFormError('Rider name is required.'); return; }
    if (!form.phone.trim()) { setFormError('Phone number is required.'); return; }
    if (editingRider) {
      onUpdateRider({ ...editingRider, ...form });
      setEditingRider(null);
    } else {
      onAddRider(form);
    }
    setForm(EMPTY_RIDER);
    setShowForm(false);
    setFormError('');
  };

  const openEdit = (rider) => {
    setEditingRider(rider);
    setForm({ name: rider.name, phone: rider.phone, hub: rider.hub, status: rider.status });
    setShowForm(true);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <p className="font-body font-bold text-sm text-on-surface">Rider Directory</p>
          <p className="font-body text-xs text-on-surface-variant font-medium mt-0.5">Add and manage delivery riders across all hubs</p>
        </div>
        <Button
          variant="primary"
          size="sm"
          onClick={() => { setShowForm((v) => !v); setEditingRider(null); setForm(EMPTY_RIDER); setFormError(''); }}
        >
          {showForm ? 'Cancel' : '+ Add Rider'}
        </Button>
      </div>

      {/* Add/Edit Rider Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-background border border-outline-variant/30 rounded-2xl p-5 flex flex-col gap-3 animate-in fade-in duration-200">
          <p className="font-body font-bold text-sm text-on-surface mb-1">{editingRider ? 'Edit Rider' : 'New Rider'}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="font-body font-bold text-xs text-on-surface-variant uppercase tracking-wider">Full Name *</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Emeka Okafor"
                className="px-4 py-2.5 rounded-xl border border-outline-variant bg-white font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-body font-bold text-xs text-on-surface-variant uppercase tracking-wider">Phone *</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="e.g. 0801 234 5678"
                className="px-4 py-2.5 rounded-xl border border-outline-variant bg-white font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-body font-bold text-xs text-on-surface-variant uppercase tracking-wider">Assigned Hub</label>
              <select
                value={form.hub}
                onChange={(e) => setForm((f) => ({ ...f, hub: e.target.value }))}
                className="px-4 py-2.5 rounded-xl border border-outline-variant bg-white font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 cursor-pointer"
              >
                <option value="">Select hub…</option>
                {hubs.map((h) => <option key={h.name} value={h.name}>{h.name}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="font-body font-bold text-xs text-on-surface-variant uppercase tracking-wider">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                className="px-4 py-2.5 rounded-xl border border-outline-variant bg-white font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 cursor-pointer"
              >
                <option value="Active">Active</option>
                <option value="Off Duty">Off Duty</option>
                <option value="On Delivery">On Delivery</option>
              </select>
            </div>
          </div>
          {formError && <p className="text-error font-body text-xs font-bold">{formError}</p>}
          <div className="flex justify-end gap-3 pt-1">
            <Button type="button" variant="ghost" size="sm" onClick={() => { setShowForm(false); setEditingRider(null); setFormError(''); }}>Cancel</Button>
            <Button type="submit" variant="primary" size="sm">{editingRider ? 'Save Changes' : 'Add Rider'}</Button>
          </div>
        </form>
      )}

      {/* Riders Table/Cards */}
      {riders.length === 0 ? (
        <EmptyState icon="🏍️" title="No riders registered" message="Add your first rider to enable delivery assignments." />
      ) : (
        <>
          {/* Mobile card view */}
          <div className="flex flex-col gap-3 md:hidden">
            {riders.map((rider) => (
              <div key={rider.id} className="bg-white border border-outline-variant/20 rounded-2xl p-4 flex flex-col gap-2 shadow-level-1">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-body font-bold text-sm text-on-surface">{rider.name}</p>
                    <p className="font-body text-xs text-on-surface-variant font-medium">{rider.phone}</p>
                  </div>
                  {renderBadge(rider.status)}
                </div>
                <div className="flex justify-between items-center text-xs text-on-surface-variant font-semibold border-t border-outline-variant/10 pt-2">
                  <span>Hub: <span className="text-on-surface">{rider.hub || '—'}</span></span>
                  {rider.assignedOrder && <span className="font-bold text-secondary">→ {rider.assignedOrder}</span>}
                </div>
                <div className="flex gap-2 pt-1">
                  <Button variant="ghost" size="xs" className="!px-3 font-bold flex-1" onClick={() => openEdit(rider)}>Edit</Button>
                  <Button variant="ghost" size="xs" className="!px-3 !bg-error/5 hover:!bg-error/15 !text-error font-bold flex-1" onClick={() => onRemoveRider(rider.id)}>Remove</Button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop table */}
          <div className="hidden md:block overflow-x-auto no-scrollbar">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-outline-variant/30 font-body text-xs text-on-surface-variant font-bold">
                  <th className="pb-3">Name</th>
                  <th className="pb-3">Phone</th>
                  <th className="pb-3">Hub</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3">Assigned Order</th>
                  <th className="pb-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {riders.map((rider) => (
                  <tr key={rider.id} className="border-b border-outline-variant/10 font-body text-sm hover:bg-background/40 transition-colors">
                    <td className="py-4 font-bold text-on-surface">{rider.name}</td>
                    <td className="py-4 text-on-surface-variant font-medium">{rider.phone}</td>
                    <td className="py-4 text-on-surface font-semibold">{rider.hub || '—'}</td>
                    <td className="py-4">{renderBadge(rider.status)}</td>
                    <td className="py-4 text-on-surface-variant font-medium">{rider.assignedOrder || '—'}</td>
                    <td className="py-4 text-right">
                      <div className="flex gap-2 justify-end">
                        <Button variant="ghost" size="xs" className="!px-3 font-bold" onClick={() => openEdit(rider)}>Edit</Button>
                        <Button variant="ghost" size="xs" className="!px-3 !bg-error/5 hover:!bg-error/15 !text-error font-bold" onClick={() => onRemoveRider(rider.id)}>Remove</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────
// Main Component: AdminLogisticsTab
// ─────────────────────────────────────────────────────────────────

const AdminLogisticsTab = ({
  activeDeliveries,
  hubs,
  riders,
  loading,
  error,
  onRetry,
  onMarkDelivered,
  onAddHub,
  onRemoveHub,
  onAddRider,
  onUpdateRider,
  onRemoveRider,
  onAssignRider,
}) => {
  const [activeSection, setActiveSection] = useState('board');

  if (loading) {
    return (
      <div className="animate-in fade-in duration-200 text-left bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
        <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-6">Logistics Control</h3>
        <div className="flex flex-col gap-4">
          <Skeleton variant="stats-grid" count={1} />
          <Skeleton variant="order-row" count={3} />
        </div>
      </div>
    );
  }

  if (error && activeSection === 'board') {
    return (
      <div className="animate-in fade-in duration-200">
        <ErrorState variant="server" title="Failed to load logistics data" message={error} onRetry={onRetry} />
      </div>
    );
  }

  return (
    <div className="animate-in fade-in duration-200 text-left bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
      {/* Tab Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="font-display font-bold text-xl text-on-surface tracking-tight">Logistics Control</h3>
          <p className="font-body text-xs text-on-surface-variant font-medium mt-0.5">
            Monitor deliveries, manage hubs and riders
          </p>
        </div>
        {/* Section switcher pills */}
        <div className="flex gap-2 flex-wrap">
          {SECTIONS.map((section) => (
            <button
              key={section.id}
              onClick={() => setActiveSection(section.id)}
              className={`px-4 py-2 rounded-xl font-body text-xs font-bold transition-all duration-200 cursor-pointer ${
                activeSection === section.id
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-surface-container text-on-surface-variant hover:bg-outline-variant/20'
              }`}
            >
              {section.label}
            </button>
          ))}
        </div>
      </div>

      {/* Section Content */}
      <div className="mt-2">
        {activeSection === 'board' && (
          <DeliveryBoard
            deliveries={activeDeliveries}
            riders={riders}
            onMarkDelivered={onMarkDelivered}
            onAssignRider={onAssignRider}
            loading={false}
            error={error}
            onRetry={onRetry}
          />
        )}
        {activeSection === 'hubs' && (
          <HubsPanel
            hubs={hubs}
            onAddHub={onAddHub}
            onRemoveHub={onRemoveHub}
          />
        )}
        {activeSection === 'riders' && (
          <RidersPanel
            riders={riders}
            hubs={hubs}
            onAddRider={onAddRider}
            onUpdateRider={onUpdateRider}
            onRemoveRider={onRemoveRider}
          />
        )}
      </div>
    </div>
  );
};

export default AdminLogisticsTab;
