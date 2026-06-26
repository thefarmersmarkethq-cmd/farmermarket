import React from 'react';

const LoadingScreen = () => {
  return (
    <div className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-background text-on-surface">
      <div className="relative flex items-center justify-center">
        {/* Outer pulsating ring */}
        <div className="absolute w-24 h-24 rounded-full border-4 border-secondary-container/20 animate-ping duration-1000"></div>
        {/* Spinning loading circle */}
        <div className="w-16 h-16 rounded-full border-4 border-t-secondary-container border-r-transparent border-b-transparent border-l-transparent animate-spin"></div>
        {/* Inner brand emblem/dot */}
        <div className="absolute w-8 h-8 rounded-xl bg-secondary-container flex items-center justify-center text-primary font-display font-black text-sm shadow-sm select-none">
          F
        </div>
      </div>
      <div className="mt-6 flex flex-col items-center gap-1.5 animate-pulse">
        <h3 className="font-display font-bold text-lg text-on-surface tracking-tight">Connecting to Co-op</h3>
        <p className="font-body text-xs text-on-surface-variant font-medium">Harvesting fresh resources...</p>
      </div>
    </div>
  );
};

export default LoadingScreen;
