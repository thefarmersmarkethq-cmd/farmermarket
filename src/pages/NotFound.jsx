import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { usePageMeta } from '../hooks/usePageMeta';

const NotFound = () => {
  usePageMeta({
    title: 'Page Not Found',
    description: 'The page you are looking for has moved or been removed.',
    noindex: true,
  });
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background orbs */}
      <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-secondary-container/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 max-w-md w-full text-center"
      >
        {/* Logo */}
        <Link to="/" className="inline-flex items-center gap-1 mb-12 group">
          <span className="font-display font-bold text-primary text-2xl tracking-tight group-hover:opacity-80 transition-opacity">Farmers</span>
          <span className="font-display font-bold text-secondary-container text-2xl tracking-tight ml-1 group-hover:opacity-80 transition-opacity">Market</span>
        </Link>

        {/* 404 display */}
        <div className="mb-8">
          <p className="font-display font-bold text-[120px] leading-none text-primary/10 select-none tracking-tight">
            404
          </p>
          <h1 className="font-display font-bold text-3xl text-on-surface tracking-tight -mt-4">
            Page Not Found
          </h1>
          <p className="font-body text-on-surface-variant mt-3 font-medium leading-relaxed">
            Looks like this harvest doesn't exist. The page you're looking for
            may have moved or been removed.
          </p>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full border-2 border-outline-variant font-body text-sm font-bold text-on-surface hover:bg-surface-container transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/20 cursor-pointer"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="15 18 9 12 15 6" />
            </svg>
            Go Back
          </button>
          <Link
            to="/"
            className="inline-flex items-center justify-center px-6 py-3 rounded-full bg-primary text-white font-body text-sm font-bold hover:bg-primary/90 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/20"
          >
            Back to Home
          </Link>
        </div>

        <p className="font-body text-xs text-on-surface-variant/50 mt-10 font-medium">
          Error 404 · Farmers Market Nigeria
        </p>
      </motion.div>
    </div>
  );
};

export default NotFound;
