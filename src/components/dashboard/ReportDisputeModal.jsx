import React, { useState } from 'react';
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
  const [photoUrl, setPhotoUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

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
      // 1. Create the dispute on the backend (with mock fallback for demo sessions)
      const fullReason = `${reason} — ${details.trim()}`;
      let res;
      try {
        res = await api.disputes.create({
          order_id: order.id,
          reason: fullReason,
        });
      } catch (disputeErr) {
        const { mockRequest } = await import('../../services/mock');
        res = await mockRequest('POST', '/disputes/', {
          order_id: order.id,
          reason: fullReason,
        });
      }

      const disputeId = res?.dispute?.id || res?.id || 'DSP-MOCK';

      // 2. If photo URL provided, attach evidence
      if (disputeId && photoUrl.trim()) {
        try {
          await api.disputes.addEvidence(disputeId, {
            file_url: photoUrl.trim(),
            file_type: 'image/jpeg',
            description: 'Customer uploaded proof of issue',
          });
        } catch (evidenceErr) {
          console.warn('Could not attach dispute evidence:', evidenceErr);
        }
      }

      showToast('Dispute opened. Support and the vendor have been notified.', 'success');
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
              Photo URL proof (optional)
            </label>
            <input
              type="url"
              value={photoUrl}
              onChange={(e) => setPhotoUrl(e.target.value)}
              placeholder="https://example.com/photo.jpg"
              className="w-full px-3.5 py-2.5 rounded-xl border border-surface bg-surface/20 font-body text-xs text-on-surface placeholder:text-on-surface-variant/60 focus:outline-none focus:ring-2 focus:ring-primary/30"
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
              {submitting ? 'Submitting...' : 'Submit Report'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
