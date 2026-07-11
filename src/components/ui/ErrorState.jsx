import React from 'react';
import Button from './Button';

const VARIANT_CONFIG = {
  network: {
    icon: (
      <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M1 1l22 22"></path><path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55"></path>
        <path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39"></path><path d="M10.71 5.05A16 16 0 0 1 22.56 9"></path>
        <path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88"></path><path d="M8.53 16.11a6 6 0 0 1 6.95 0"></path>
        <line x1="12" y1="20" x2="12.01" y2="20"></line>
      </svg>
    ),
    title: 'No internet connection',
    message: 'Check your connection and try again. Your data is safe.',
    circleBg: 'bg-error/10 text-error',
  },
  server: {
    icon: (
      <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="2" y="2" width="20" height="8" rx="2" ry="2"></rect><rect x="2" y="14" width="20" height="8" rx="2" ry="2"></rect>
        <line x1="6" y1="6" x2="6.01" y2="6"></line><line x1="6" y1="18" x2="6.01" y2="18"></line>
      </svg>
    ),
    title: 'Something went wrong',
    message: 'Our servers hit an issue. Please try again.',
    circleBg: 'bg-error/10 text-error',
  },
  auth: {
    icon: (
      <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
      </svg>
    ),
    title: 'Session expired',
    message: 'Your login session has ended. Please sign in again to continue.',
    circleBg: 'bg-secondary-container/20 text-primary',
  },
  'not-found': {
    icon: (
      <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line>
      </svg>
    ),
    title: 'Page not found',
    message: 'The page you are looking for does not exist or has been moved.',
    circleBg: 'bg-surface-container text-on-surface-variant',
  },
  'rate-limit': {
    icon: (
      <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline>
      </svg>
    ),
    title: 'Too many requests',
    message: 'You are moving a bit fast. Please wait a moment and try again.',
    circleBg: 'bg-surface-variant text-on-surface-variant',
  },
  generic: {
    icon: (
      <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line>
      </svg>
    ),
    title: 'An error occurred',
    message: 'Something unexpected happened. Please try again.',
    circleBg: 'bg-error/10 text-error',
  },
};

const ErrorState = ({ variant = 'generic', title, message, onRetry, action, compact }) => {
  const config = VARIANT_CONFIG[variant] || VARIANT_CONFIG.generic;
  const displayTitle = title || config.title;
  const displayMessage = message || config.message;

  if (compact) {
    return (
      <div className="flex flex-col items-center justify-center py-12 px-4 text-center animate-in fade-in duration-300">
        <div className={`w-14 h-14 rounded-full flex items-center justify-center mb-4 ${config.circleBg}`}>
          {config.icon}
        </div>
        <h3 className="font-display font-bold text-base text-on-surface">{displayTitle}</h3>
        <p className="font-body text-sm text-on-surface-variant mt-1 max-w-xs">{displayMessage}</p>
        <div className="flex gap-3 mt-4">
          {onRetry && (
            <button
              onClick={onRetry}
              className="px-5 py-2 rounded-full bg-primary text-white text-sm font-bold hover:bg-primary/90 active:scale-95 transition-all cursor-pointer"
            >
              Retry
            </button>
          )}
          {action && (
            <button
              onClick={action.onClick}
              className="px-5 py-2 rounded-full bg-secondary-container text-primary text-sm font-bold hover:bg-secondary-container/90 active:scale-95 transition-all cursor-pointer"
            >
              {action.label}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="flex flex-col items-center justify-center py-16 md:py-24 px-6 text-center animate-in fade-in slide-in-from-bottom-5 duration-300"
      role="alert"
    >
      <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-5 ${config.circleBg}`}>
        {config.icon}
      </div>
      <h2 className="font-display font-bold text-xl md:text-2xl text-on-surface mb-2 max-w-md">
        {displayTitle}
      </h2>
      <p className="font-body text-sm md:text-base text-on-surface-variant max-w-md leading-relaxed">
        {displayMessage}
      </p>
      <div className="flex gap-4 mt-8">
        {onRetry && (
          <button
            onClick={onRetry}
            className="px-6 py-3 rounded-full bg-primary text-white font-bold hover:bg-primary/90 active:scale-95 transition-all cursor-pointer shadow-soft"
          >
            Try Again
          </button>
        )}
        {action && (
          <button
            onClick={action.onClick}
            className="px-6 py-3 rounded-full bg-secondary-container text-primary font-bold hover:bg-secondary-container/90 active:scale-95 transition-all cursor-pointer shadow-soft"
          >
            {action.label}
          </button>
        )}
        {!onRetry && !action && (
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-3 rounded-full bg-primary text-white font-bold hover:bg-primary/90 active:scale-95 transition-all cursor-pointer shadow-soft"
          >
            Reload Page
          </button>
        )}
      </div>
    </div>
  );
};

export default ErrorState;
