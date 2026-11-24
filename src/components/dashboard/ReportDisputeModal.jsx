import React, { useEffect, useState } from 'react';
import api from '../../services/api';
import useUIStore from '../../stores/useUIStore';

const DISPUTE_REASONS = [
  'Produce arrived spoiled or damaged',
  'Missing items or incorrect quantity',
  'Order not received / wrong address',
  'Quality not as described',
  'Other issue',
];

export default function ReportDisputeModal({ order, isOpen, onClose, onDisputeCreated }) {
  const showToast = useUIStore((s) => s.showToast);
  const [reason, setReason] = useState(DISPUTE_REASONS[0]);
  const [details, setDetails] = useState('');
  const [photo, setPhoto] = useState(null);
  const [createdDisputeId, setCreatedDisputeId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  useEffect(() => {
    setReason(DISPUTE_REASONS[0]); setDetails(''); setPhoto(null); setCreatedDisputeId(null); setError(null);
  }, [order?.id]);

  if (!isOpen || !order) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!details.trim()) {
      setError('Please provide a brief description of the issue.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      let disputeId = createdDisputeId;
      if (!disputeId) {
        const response = await api.disputes.create({ order_id: order.id, reason: reason + ' - ' + details.trim() });
        disputeId = response?.dispute?.id || response?.id;
        if (!disputeId) throw new Error('Report confirmation was not returned. Check with support before retrying.');
        setCreatedDisputeId(disputeId);
      }
      if (photo) await api.disputes.addEvidence(disputeId, { file: photo, description: 'Customer evidence for order ' + order.id });
      showToast('Dispute submitted successfully.', 'success');
      if (onDisputeCreated) {
        onDisputeCreated(order.id);
      }
      onClose();
    } catch (err) {
      console.error('Failed to submit dispute:', err);
      setError(err.detail || err.message || 'Failed to open dispute. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-level-2 border border-outline-variant/30 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h2 className="font-display font-bold text-xl text-on-surface">Report an Issue</h2>
            <p className="font-body text-xs text-on-surface-variant mt-0.5">Order #{order.id}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-on-surface-variant hover:text-on-surface p-1 rounded-full cursor-pointer"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="p-3 mb-4 rounded-xl bg-error/10 text-error text-xs font-medium border border-error/20">
            {error}
          </div>
        )}
        {createdDisputeId && error && <p className="mb-3 text-xs text-on-surface-variant">Report {createdDisputeId} was created. Retry to attach the photo.</p>}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label className="block font-body text-xs font-semibold text-on-surface mb-2">
              What went wrong?
            </label>
            <div className="space-y-2">
              {DISPUTE_REASONS.map((r) => (
                <label
                  key={r}
                  className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                    reason === r
                      ? 'border-primary bg-primary/5 text-primary font-medium'
                      : 'border-surface bg-surface/30 text-on-surface'
                  }`}
                >
                  <input
                    type="radio"
                    name="dispute_reason"
                    value={r}
                    checked={reason === r}
                    onChange={() => setReason(r)}
                    className="accent-primary"
                  />
                  <span className="font-body text-xs">{r}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="block font-body text-xs font-semibold text-on-surface mb-1.5">
              Explain the details *
            </label>
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Provide specific details so our dispute resolution team can assist promptly..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-surface bg-surface/20 font-body text-xs text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
              required
            />
          </div>

          <div>
            <label className="block font-body text-xs font-semibold text-on-surface mb-1.5">
              Photo evidence (optional, up to 5 MB)
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => {
                const file = event.target.files?.[0] || null;
                if (file && file.size > 5 * 1024 * 1024) { setError('Choose an image under 5 MB.'); event.target.value = ''; setPhoto(null); return; }
                setPhoto(file); setError(null);
              }}
              className="w-full rounded-xl border border-outline-variant p-3 text-xs"
            />
          </div>

          <div className="flex gap-2 justify-end mt-2 pt-3 border-t border-surface">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2.5 rounded-xl font-body text-xs font-semibold text-on-surface-variant hover:bg-surface transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-error text-white font-display text-xs font-bold shadow-xs hover:bg-error/90 active:scale-98 transition-all cursor-pointer disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : createdDisputeId ? 'Retry evidence upload' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
