import React from 'react';

const VARIANTS = {
  success: 'bg-primary border-secondary-container',
  error: 'bg-error border-error-container',
  warning: 'bg-secondary text-white border-secondary-fixed-dim',
  info: 'bg-primary-container text-on-primary-container border-primary',
};

const ToastNotification = ({ message, variant = 'success', onClose }) => {
  return (
    <div
      className={`w-full px-4 py-3 shadow-card rounded-xl border-l-4 text-white font-body text-sm flex justify-between items-start gap-3 animate-in fade-in slide-in-from-bottom-5 duration-300 ${VARIANTS[variant] || VARIANTS.success}`}
    >
      <p className="flex-1 mt-0.5 leading-snug">{message}</p>
      <button onClick={onClose} className="text-white/60 hover:text-white mt-0.5 outline-none focus-visible:ring-2 rounded-sm shrink-0 cursor-pointer">
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
      </button>
    </div>
  );
};

export default ToastNotification;
