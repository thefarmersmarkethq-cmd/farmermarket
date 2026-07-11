/**
 * EmptyState — Reusable empty-state placeholder for lists and dashboards.
 *
 * Props:
 *   icon      — If provided, renders as emoji text. When omitted, a default SVG inbox icon is shown.
 *   title     — Headline text (default: "Nothing here yet")
 *   message   — Secondary description
 *   action    — { label, onClick } optional CTA button
 *   compact   — Smaller variant for inline use
 */
import React from 'react';

const DefaultIcon = ({ large }) => (
  <svg className={`${large ? 'w-10 h-10' : 'w-8 h-8'} text-gray-400`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M22 12h-6l-2 3H10l-2-3H2" />
    <path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
  </svg>
);

const EmptyState = ({ icon, title = 'Nothing here yet', message, action, compact }) => {
  if (compact) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
        <span className="text-3xl mb-3 block">{icon || <DefaultIcon />}</span>
        <h3 className="text-base font-semibold text-gray-800">{title}</h3>
        {message && <p className="text-sm text-gray-500 mt-1 max-w-xs">{message}</p>}
        {action && (
          <button
            onClick={action.onClick}
            className="mt-4 px-5 py-2 bg-primary text-white rounded-full text-sm font-medium hover:bg-primary-dark transition-colors"
          >
            {action.label}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-16 md:py-24 px-6 text-center">
      <div className="w-20 h-20 rounded-full bg-gray-100 flex items-center justify-center mb-5">
        <span className="text-4xl">{icon || <DefaultIcon large />}</span>
      </div>
      <h2 className="text-xl md:text-2xl font-bold text-gray-800 mb-2">{title}</h2>
      {message && (
        <p className="text-gray-500 max-w-md text-sm md:text-base leading-relaxed">{message}</p>
      )}
      {action && (
        <button
          onClick={action.onClick}
          className="mt-6 px-6 py-3 bg-primary text-white rounded-full font-semibold hover:bg-primary-dark transition-colors shadow-soft"
        >
          {action.label}
        </button>
      )}
    </div>
  );
};

export default EmptyState;
