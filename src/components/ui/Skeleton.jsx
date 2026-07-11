/**
 * Skeleton — Base skeleton component for loading placeholders.
 *
 * Usage:
 *   <Skeleton className="h-4 w-full" />
 *   <Skeleton variant="card" />
 *   <Skeleton variant="text" count={3} />
 */
import React from 'react';

const Skeleton = ({ className = '', variant, count = 1 }) => {
  const baseClass = 'bg-surface-container-high animate-pulse rounded-xl';

  if (variant === 'card') {
    return (
      <div className="bg-white rounded-2xl overflow-hidden shadow-soft">
        <div className={`${baseClass} aspect-square w-full rounded-none`} />
        <div className="p-4 flex flex-col gap-3">
          <div className={`${baseClass} h-3 w-16`} />
          <div className={`${baseClass} h-4 w-3/4`} />
          <div className={`${baseClass} h-3 w-1/2`} />
          <div className={`${baseClass} h-8 w-full mt-2`} />
        </div>
      </div>
    );
  }

  if (variant === 'product-grid') {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {Array.from({ length: count || 8 }).map((_, i) => (
          <Skeleton key={i} variant="card" />
        ))}
      </div>
    );
  }

  if (variant === 'order-row') {
    return (
      <div className="bg-white/80 rounded-[2rem] p-5 shadow-level-1 flex flex-col md:flex-row md:items-center gap-5 border border-white">
        <div className="flex items-center gap-5 w-full md:flex-1">
          <div className={`${baseClass} w-16 h-16 rounded-2xl`} />
          <div className="flex-1 flex flex-col gap-2">
            <div className={`${baseClass} h-4 w-48`} />
            <div className={`${baseClass} h-3 w-32`} />
          </div>
        </div>
        <div className="flex items-center gap-6 justify-end w-full md:w-auto">
          <div className={`${baseClass} h-6 w-20 rounded-full`} />
          <div className={`${baseClass} h-5 w-24`} />
        </div>
      </div>
    );
  }

  if (variant === 'stats-grid') {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {Array.from({ length: count || 4 }).map((_, i) => (
          <div key={i} className="bg-white/60 rounded-3xl p-6 shadow-level-1 border border-white">
            <div className={`${baseClass} h-3 w-20 mb-4`} />
            <div className={`${baseClass} h-8 w-24`} />
          </div>
        ))}
      </div>
    );
  }

  // Default: render `count` text-like skeleton lines
  if (count > 1) {
    return (
      <div className="flex flex-col gap-2">
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className={`${baseClass} ${className || 'h-4 w-full'}`}
            style={{ width: `${70 + (i * 7) % 30}%` }}
          />
        ))}
      </div>
    );
  }

  return <div className={`${baseClass} ${className}`} />;
};

export default Skeleton;
