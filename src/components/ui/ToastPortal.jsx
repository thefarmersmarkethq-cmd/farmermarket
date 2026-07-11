/**
 * ToastPortal — Single toast renderer for the entire app.
 *
 * Place once in App.jsx. All components call `useUIStore.getState().showToast()`
 * or `useUIStore().showToast()` to trigger a notification.
 * This eliminates the 4 independent toast systems previously in:
 *   - App.jsx
 *   - CustomerContext
 *   - AdminDashboard
 *   - VendorDashboard
 */
import React from 'react';
import useUIStore from '../../stores/useUIStore';
import ToastNotification from '../dashboard/ToastNotification';

const ToastPortal = () => {
  const queue = useUIStore((s) => s.toastQueue);
  const dismissToast = useUIStore((s) => s.dismissToast);

  if (queue.length === 0) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-auto md:right-6 md:w-80 z-[200] flex flex-col-reverse gap-2 pointer-events-none">
      {queue.map((t, i) => (
        <div key={t.id} className="pointer-events-auto transition-all duration-300" style={{ zIndex: queue.length - i }}>
          <ToastNotification
            message={t.message}
            variant={t.variant}
            onClose={() => dismissToast(t.id)}
          />
        </div>
      ))}
    </div>
  );
};

export default ToastPortal;
