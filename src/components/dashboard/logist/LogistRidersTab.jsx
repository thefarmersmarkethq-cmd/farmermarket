import React, { useState, useMemo } from 'react';

const statusPill = (status) => {
  const map = {
    online: 'bg-secondary-container text-on-secondary-container',
    on_delivery: 'bg-primary-container text-on-primary-container',
    offline: 'bg-surface-container-high text-on-surface-variant',
    maintenance: 'bg-error-container text-on-error-container',
  };
  return `text-[11px] font-body font-bold px-2.5 py-1 rounded-full ${map[status] || map.offline}`;
};

const kycBadge = (status) => {
  switch (status) {
    case 'Verified':
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
          <svg className="w-3 h-3 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>
          KYC Verified
        </span>
      );
    case 'Pending Verification':
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
          Needs KYC Review
        </span>
      );
    case 'Rejected':
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200">
          <svg className="w-3 h-3 text-red-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
          KYC Rejected
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-surface-container text-on-surface-variant">
          KYC Unsubmitted
        </span>
      );
  }
};

const RiderKYCModal = ({ rider, onVerify, onClose }) => {
  const [reason, setReason] = useState('');
  const [showRejectBox, setShowRejectBox] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  const handleAction = async (status) => {
    setSubmitting(true);
    try {
      if (onVerify) {
        await onVerify(rider.id, { status, reason });
      }
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  const isVerified = rider.verification_status === 'Verified';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200" onClick={onClose}>
      <div className="bg-white w-full max-w-2xl max-h-[90vh] rounded-3xl p-6 font-body shadow-2xl border border-outline-variant/30 flex flex-col overflow-hidden" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-outline-variant/20">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-display font-bold text-xl text-on-surface">{rider.name}</h3>
              {kycBadge(rider.verification_status)}
            </div>
            <p className="text-xs text-on-surface-variant mt-0.5">
              Courier Onboarding & Document Verification · ID: {rider.id}
            </p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-full text-on-surface-variant hover:bg-surface-container cursor-pointer transition-colors">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
          {/* Rider Meta Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-surface-container-low p-4 rounded-2xl border border-outline-variant/20 text-xs">
            <div>
              <p className="text-on-surface-variant font-medium">Vehicle Type</p>
              <p className="font-bold text-on-surface capitalize mt-0.5">{rider.vehicle || 'Motorcycle'}</p>
            </div>
            <div>
              <p className="text-on-surface-variant font-medium">Plate Number</p>
              <p className="font-bold text-on-surface mt-0.5">{rider.vehicle_plate || 'Not Provided'}</p>
            </div>
            <div>
              <p className="text-on-surface-variant font-medium">Phone</p>
              <p className="font-bold text-on-surface mt-0.5">{rider.phone || '—'}</p>
            </div>
            <div>
              <p className="text-on-surface-variant font-medium">Emergency Contact</p>
              <p className="font-bold text-on-surface mt-0.5">{rider.emergency_contact || 'None registered'}</p>
            </div>
          </div>

          {/* Verification Documents Gallery */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h4 className="font-display font-bold text-sm text-on-surface">Onboarding Verification Photos</h4>
              <span className="text-[11px] text-on-surface-variant">Click any image to enlarge</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Driver's License */}
              <div className="flex flex-col border border-outline-variant/30 rounded-2xl p-2.5 bg-surface-container-lowest hover:border-primary/40 transition-colors">
                <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-primary shrink-0"></span>
                  Driver's License
                </span>
                {rider.license_url ? (
                  <div
                    onClick={() => setSelectedPhoto(rider.license_url)}
                    className="relative aspect-video sm:aspect-square rounded-xl overflow-hidden bg-black/5 cursor-pointer group"
                  >
                    <img src={rider.license_url} alt="Driver's License" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs font-bold transition-opacity">
                      Enlarge Photo
                    </div>
                  </div>
                ) : (
                  <div className="aspect-video sm:aspect-square rounded-xl bg-surface-container flex flex-col items-center justify-center text-on-surface-variant/60 text-xs text-center p-3">
                    <svg className="w-7 h-7 mb-1 opacity-40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
                    <span>Not submitted</span>
                  </div>
                )}
              </div>

              {/* Delivery Vehicle */}
              <div className="flex flex-col border border-outline-variant/30 rounded-2xl p-2.5 bg-surface-container-lowest hover:border-primary/40 transition-colors">
                <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-secondary shrink-0"></span>
                  Delivery Vehicle
                </span>
                {rider.vehicle_photo_url ? (
                  <div
                    onClick={() => setSelectedPhoto(rider.vehicle_photo_url)}
                    className="relative aspect-video sm:aspect-square rounded-xl overflow-hidden bg-black/5 cursor-pointer group"
                  >
                    <img src={rider.vehicle_photo_url} alt="Delivery Vehicle" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs font-bold transition-opacity">
                      Enlarge Photo
                    </div>
                  </div>
                ) : (
                  <div className="aspect-video sm:aspect-square rounded-xl bg-surface-container flex flex-col items-center justify-center text-on-surface-variant/60 text-xs text-center p-3">
                    <svg className="w-7 h-7 mb-1 opacity-40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
                    <span>Not submitted</span>
                  </div>
                )}
              </div>

              {/* Face Biometric Selfie */}
              <div className="flex flex-col border border-outline-variant/30 rounded-2xl p-2.5 bg-surface-container-lowest hover:border-primary/40 transition-colors">
                <span className="text-[11px] font-bold text-on-surface-variant uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-accent shrink-0"></span>
                  Facial Selfie
                </span>
                {rider.face_photo_url ? (
                  <div
                    onClick={() => setSelectedPhoto(rider.face_photo_url)}
                    className="relative aspect-video sm:aspect-square rounded-xl overflow-hidden bg-black/5 cursor-pointer group"
                  >
                    <img src={rider.face_photo_url} alt="Facial Selfie" className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                    <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white text-xs font-bold transition-opacity">
                      Enlarge Photo
                    </div>
                  </div>
                ) : (
                  <div className="aspect-video sm:aspect-square rounded-xl bg-surface-container flex flex-col items-center justify-center text-on-surface-variant/60 text-xs text-center p-3">
                    <svg className="w-7 h-7 mb-1 opacity-40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="7" r="4"/><path d="M5.5 21v-2a6.5 6.5 0 0 1 13 0v2"/></svg>
                    <span>Not submitted</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Rejection Form Box */}
          {showRejectBox && (
            <div className="bg-red-50/70 p-4 rounded-2xl border border-red-200 text-xs animate-in fade-in">
              <label className="font-bold text-red-900 block mb-1">Reason for Rejection</label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={2}
                placeholder="e.g. License photo is unreadable; please re-upload a clear picture."
                className="w-full p-2.5 rounded-xl border border-red-300 bg-white text-on-surface outline-none focus:ring-2 focus:ring-red-500 font-medium"
              />
              <div className="flex justify-end gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => setShowRejectBox(false)}
                  className="px-3 py-1.5 rounded-lg border border-red-300 text-red-700 font-bold hover:bg-red-100 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleAction('Rejected')}
                  className="px-4 py-1.5 rounded-lg bg-red-600 text-white font-bold hover:bg-red-700 disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  {submitting ? 'Rejecting…' : 'Confirm Rejection'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="pt-4 border-t border-outline-variant/20 flex items-center justify-between gap-3">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-full border border-outline-variant text-on-surface-variant font-bold text-xs hover:bg-surface-container cursor-pointer"
          >
            Close
          </button>

          <div className="flex items-center gap-2">
            {!showRejectBox && (
              <button
                type="button"
                onClick={() => setShowRejectBox(true)}
                className="px-4 py-2.5 rounded-full border border-red-200 text-red-600 hover:bg-red-50 font-bold text-xs cursor-pointer transition-colors"
              >
                Reject Documents
              </button>
            )}
            <button
              type="button"
              disabled={submitting || isVerified}
              onClick={() => handleAction('Verified')}
              className={`px-5 py-2.5 rounded-full font-bold text-xs transition-all shadow-sm cursor-pointer flex items-center gap-1.5 ${
                isVerified
                  ? 'bg-emerald-100 text-emerald-800 cursor-default opacity-90'
                  : 'bg-primary text-white hover:bg-primary-container hover:text-on-primary-container'
              }`}
            >
              {isVerified ? (
                <>
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  <span>Courier Verified</span>
                </>
              ) : submitting ? (
                <span>Approving…</span>
              ) : (
                <>
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                  <span>Approve & Verify Courier</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Full Image Preview Modal */}
        {selectedPhoto && (
          <div className="fixed inset-0 z-60 bg-black/80 flex items-center justify-center p-4 cursor-pointer" onClick={() => setSelectedPhoto(null)}>
            <div className="max-w-3xl max-h-[85vh] bg-transparent relative" onClick={(e) => e.stopPropagation()}>
              <img src={selectedPhoto} alt="Document Zoom" className="max-w-full max-h-[85vh] rounded-2xl object-contain shadow-2xl" />
              <button
                onClick={() => setSelectedPhoto(null)}
                className="absolute top-2 right-2 p-2 rounded-full bg-black/60 text-white hover:bg-black cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const RiderFormModal = ({ hubs, initial, onSave, onDelete, onClose }) => {
  const [form, setForm] = useState(
    initial || { name: '', phone: '', vehicle: 'Motorcycle', hub_id: hubs[0]?.id || '', status: 'online' }
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const update = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-0 sm:p-4 animate-in fade-in duration-200" onClick={onClose}>
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 font-body shadow-level-3 border border-outline-variant/30" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-bold text-xl text-on-surface">{initial ? 'Edit Rider' : 'Add New Rider'}</h3>
          <button onClick={onClose} className="p-1 rounded-full text-on-surface-variant hover:bg-surface-container cursor-pointer">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
        </div>

        <div className="space-y-3.5">
          <div>
            <label className="text-xs font-body font-bold text-on-surface-variant uppercase tracking-wider">Rider Name</label>
            <input
              value={form.name}
              onChange={(e) => update('name', e.target.value)}
              placeholder="e.g. Babatunde Alabi"
              className="mt-1 w-full px-4 py-3 rounded-xl border border-outline-variant/40 bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary text-sm font-semibold"
            />
          </div>

          <div>
            <label className="text-xs font-body font-bold text-on-surface-variant uppercase tracking-wider">Phone Number</label>
            <input
              value={form.phone}
              onChange={(e) => update('phone', e.target.value)}
              placeholder="e.g. +234 802 345 6789"
              className="mt-1 w-full px-4 py-3 rounded-xl border border-outline-variant/40 bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary text-sm font-semibold"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-body font-bold text-on-surface-variant uppercase tracking-wider">Vehicle Type</label>
              <select
                value={form.vehicle}
                onChange={(e) => update('vehicle', e.target.value)}
                className="mt-1 w-full px-3 py-3 rounded-xl border border-outline-variant/40 bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary text-sm font-semibold cursor-pointer"
              >
                <option>Motorcycle</option>
                <option>Van</option>
                <option>Bicycle</option>
                <option>Truck</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-body font-bold text-on-surface-variant uppercase tracking-wider">Status</label>
              <select
                value={form.status}
                onChange={(e) => update('status', e.target.value)}
                className="mt-1 w-full px-3 py-3 rounded-xl border border-outline-variant/40 bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary text-sm font-semibold cursor-pointer"
              >
                <option value="online">Available</option>
                <option value="on_delivery">On Delivery</option>
                <option value="offline">Offline</option>
                <option value="maintenance">Maintenance</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-body font-bold text-on-surface-variant uppercase tracking-wider">Assigned Regional Hub</label>
            <select
              value={form.hub_id}
              onChange={(e) => update('hub_id', e.target.value)}
              className="mt-1 w-full px-3 py-3 rounded-xl border border-outline-variant/40 bg-surface-container-lowest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary text-sm font-semibold cursor-pointer"
            >
              {hubs.map((h) => (
                <option key={h.id} value={h.id}>{h.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-2 mt-6">
          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 py-3 rounded-full border border-outline-variant/40 text-on-surface-variant font-bold text-xs hover:bg-surface-container cursor-pointer transition-all">
              Cancel
            </button>
            <button
              onClick={() => onSave(form)}
              disabled={!form.name || !form.phone}
              className="flex-1 py-3 rounded-full bg-primary text-white font-bold text-xs hover:bg-primary-container hover:text-on-primary-container disabled:opacity-40 cursor-pointer transition-all shadow-sm"
            >
              {initial ? 'Save Changes' : 'Create Rider'}
            </button>
          </div>

          {initial && onDelete && (
            <div className="pt-2 border-t border-outline-variant/20 mt-2 text-center">
              {confirmDelete ? (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-error font-bold">Are you sure?</span>
                  <div className="flex gap-2">
                    <button onClick={() => setConfirmDelete(false)} className="px-3 py-1 text-xs font-bold rounded-lg bg-surface-container text-on-surface-variant cursor-pointer">
                      No
                    </button>
                    <button onClick={() => onDelete(initial.id)} className="px-3 py-1 text-xs font-bold rounded-lg bg-error text-white cursor-pointer">
                      Yes, Delete
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="text-xs text-error font-bold hover:underline cursor-pointer"
                >
                  Remove Rider from Fleet
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const LogistRidersTab = ({
  riders = [],
  hubs = [],
  loading,
  error,
  onAddRider,
  onUpdateRider,
  onDeleteRider,
  onVerifyKYC,
  onRetry,
  readOnly = false,
}) => {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [kycRider, setKycRider] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const handleOpenForm = (rider = null) => {
    setEditing(rider);
    setFormOpen(true);
  };

  const handleSave = (form) => {
    const hub = hubs.find((h) => h.id === form.hub_id);
    const payload = { ...form, hub: hub?.name || '', hub_name: hub?.name || '', hub_id: form.hub_id };
    if (editing) onUpdateRider(editing.id, payload);
    else onAddRider(payload);
    setFormOpen(false);
    setEditing(null);
  };

  const handleDelete = (id) => {
    if (onDeleteRider) onDeleteRider(id);
    setFormOpen(false);
    setEditing(null);
  };

  const filteredRiders = useMemo(() => {
    return riders.filter((r) => {
      const matchesSearch =
        !search ||
        (r.name && r.name.toLowerCase().includes(search.toLowerCase())) ||
        (r.vehicle && r.vehicle.toLowerCase().includes(search.toLowerCase())) ||
        (r.hub_name && r.hub_name.toLowerCase().includes(search.toLowerCase())) ||
        (r.vehicle_plate && r.vehicle_plate.toLowerCase().includes(search.toLowerCase())) ||
        (r.phone && r.phone.includes(search));

      const matchesStatus =
        statusFilter === 'all'
          ? true
          : statusFilter === 'kyc_pending'
          ? r.verification_status === 'Pending Verification'
          : statusFilter === 'kyc_verified'
          ? r.verification_status === 'Verified'
          : r.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [riders, search, statusFilter]);

  const pendingKYCCount = useMemo(() => {
    return riders.filter((r) => r.verification_status === 'Pending Verification').length;
  }, [riders]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-on-surface-variant font-body">
        <span className="w-8 h-8 rounded-full border-2 border-outline-variant border-t-primary animate-spin" />
        <p className="mt-3 text-sm font-medium">Loading fleet riders…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center font-body bg-white rounded-3xl p-8 border border-outline-variant/20">
        <p className="text-error font-bold">Could not load fleet</p>
        <p className="text-sm text-on-surface-variant mt-1">{error}</p>
        {onRetry && (
          <button onClick={onRetry} className="mt-4 px-5 py-2.5 rounded-full bg-primary text-white font-bold text-xs cursor-pointer">
            Retry
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4 font-body">
      {/* Fleet Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-display font-bold text-lg text-on-surface">Fleet Directory</h3>
          <p className="text-xs text-on-surface-variant">Manage drivers, motorcycles, and logistics verification</p>
        </div>
        {!readOnly && (
          <button
            onClick={() => handleOpenForm()}
            className="px-5 py-2.5 rounded-full bg-primary text-white font-bold text-xs hover:bg-primary-container hover:text-on-primary-container transition-all flex items-center gap-2 cursor-pointer self-start sm:self-auto shadow-sm"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Add New Rider
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 bg-white p-3 rounded-2xl border border-outline-variant/20 shadow-sm">
        <div className="relative flex-1">
          <svg className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input
            type="text"
            placeholder="Search riders by name, vehicle, plate, hub, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-surface-container-low border border-outline-variant/30 text-sm font-body text-on-surface outline-none focus:ring-2 focus:ring-primary/20 transition-all"
          />
        </div>

        <div className="flex gap-1 overflow-x-auto no-scrollbar">
          {[
            { id: 'all', label: 'All Fleet' },
            { id: 'kyc_pending', label: `Needs Review (${pendingKYCCount})` },
            { id: 'kyc_verified', label: 'Verified' },
            { id: 'online', label: 'Available' },
            { id: 'on_delivery', label: 'On Delivery' },
            { id: 'offline', label: 'Offline' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Riders Grid */}
      {riders.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center bg-white rounded-3xl border border-outline-variant/20 p-8">
          <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-3">
            <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="7" r="4"></circle><path d="M5.5 21v-2a6.5 6.5 0 0 1 13 0v2"></path></svg>
          </div>
          <p className="font-bold text-on-surface">No riders registered in the fleet yet.</p>
          {!readOnly && (
            <button
              onClick={() => handleOpenForm()}
              className="mt-4 px-5 py-2 rounded-full bg-primary text-white font-bold text-xs cursor-pointer"
            >
              Register First Rider
            </button>
          )}
        </div>
      ) : filteredRiders.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center bg-white rounded-3xl border border-outline-variant/20 p-6">
          <p className="font-bold text-on-surface">No riders match your filter</p>
          <button
            onClick={() => { setSearch(''); setStatusFilter('all'); }}
            className="mt-2 text-xs font-bold text-primary hover:underline cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {filteredRiders.map((rider) => (
            <div key={rider.id} className="p-4 rounded-2xl border border-outline-variant/20 bg-white shadow-level-1 hover:shadow-level-2 transition-all flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-primary text-white flex items-center justify-center font-display font-bold text-base shrink-0 shadow-sm">
                      {rider.name?.charAt(0).toUpperCase() || 'R'}
                    </div>
                    <div className="min-w-0">
                      <p className="font-display font-bold text-on-surface truncate text-base">{rider.name}</p>
                      <p className="text-xs text-on-surface-variant font-medium mt-0.5">
                        {rider.vehicle} {rider.vehicle_plate ? `(${rider.vehicle_plate})` : ''} · {rider.hub_name || rider.hub || 'Central Hub'}
                      </p>
                    </div>
                  </div>
                  <span className={statusPill(rider.status)}>
                    {rider.status === 'online' ? 'Available' : rider.status === 'on_delivery' ? 'On Delivery' : rider.status === 'maintenance' ? 'Maintenance' : 'Offline'}
                  </span>
                </div>

                {/* Badges strip */}
                <div className="mt-3 flex items-center gap-2 flex-wrap">
                  {kycBadge(rider.verification_status)}
                  {rider.emergency_contact && (
                    <span className="text-[10px] text-on-surface-variant font-medium">
                      ICE: {rider.emergency_contact}
                    </span>
                  )}
                </div>
              </div>

              {/* Actions Footer */}
              <div className="flex items-center justify-between mt-4 pt-3 border-t border-outline-variant/10">
                <span className="text-xs text-on-surface-variant font-medium">
                  {rider.phone || 'No phone'}
                </span>
                <div className="flex items-center gap-1.5">
                  {/* Review KYC Button */}
                  <button
                    onClick={() => setKycRider(rider)}
                    className="px-2.5 py-1.5 rounded-xl bg-surface-container text-on-surface-variant hover:text-primary hover:bg-primary/10 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer"
                    title="Review Courier KYC Documents"
                  >
                    <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></svg>
                    <span>KYC Docs</span>
                  </button>

                  {rider.phone && (
                    <a
                      href={`tel:${rider.phone}`}
                      className="p-2 rounded-xl bg-surface-container text-on-surface-variant hover:text-primary hover:bg-primary/10 transition-colors flex items-center gap-1 text-xs font-bold"
                      aria-label="Call Rider"
                      title="Call Rider"
                    >
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                      <span>Call</span>
                    </a>
                  )}
                  {!readOnly && (
                    <button
                      onClick={() => handleOpenForm(rider)}
                      className="p-2 rounded-xl bg-surface-container text-on-surface-variant hover:text-primary hover:bg-primary/10 transition-colors flex items-center gap-1 text-xs font-bold cursor-pointer"
                      aria-label="Edit Rider"
                      title="Edit Rider"
                    >
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                      <span>Edit</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit/Create Form Modal */}
      {formOpen && (
        <RiderFormModal
          hubs={hubs}
          initial={editing}
          onSave={handleSave}
          onDelete={handleDelete}
          onClose={() => { setFormOpen(false); setEditing(null); }}
        />
      )}

      {/* KYC Review Modal */}
      {kycRider && (
        <RiderKYCModal
          rider={kycRider}
          onVerify={onVerifyKYC}
          onClose={() => setKycRider(null)}
        />
      )}
    </div>
  );
};

export default LogistRidersTab;
