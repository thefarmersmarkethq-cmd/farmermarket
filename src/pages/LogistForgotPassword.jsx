import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Button from '../components/ui/Button';
import { usePageMeta } from '../hooks/usePageMeta';
import useUIStore from '../stores/useUIStore';
import api from '../services/api';

const LogistForgotPassword = () => {
  usePageMeta({
    title: 'Dispatch Password Reset',
    description: 'Request a password reset for your Farmers Market Dispatch account.',
    noindex: true,
  });
  const navigate = useNavigate();
  const showToast = useUIStore((s) => s.showToast);
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [devOtp, setDevOtp] = useState('');

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!email) return;

    setIsLoading(true);
    setError('');

    try {
      const res = await api.auth.forgotPassword({ email });
      if (res?.otp_code) {
        setDevOtp(res.otp_code);
        showToast('Email disabled. Your reset code is shown below.', 'success');
      } else {
        showToast('Reset code sent! Check your inbox.', 'success');
        navigate('/logist-reset-password', { state: { email } });
      }
    } catch (err) {
      const detail = err.detail || err.message || 'Something went wrong. Please try again.';
      setError(detail);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-secondary-container/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl pointer-events-none"></div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-level-2 p-10 relative z-10"
      >
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-1 mb-6">
            <span className="font-display font-bold text-primary text-2xl tracking-tight">Farmers</span>
            <span className="font-display font-bold text-secondary-container text-2xl tracking-tight ml-1">Market</span>
          </Link>
          <h1 className="font-display font-bold text-3xl text-on-surface tracking-tight">Forgot Password?</h1>
          <p className="font-body text-on-surface-variant mt-2 font-medium">
            Enter your dispatch email and we'll send you a 6-digit reset code.
          </p>
        </div>

        <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-1.5">
            <label className="font-body font-bold text-sm text-on-surface">Dispatch Email Address</label>
            <input
              type="email"
              required
              placeholder="dispatch@farmersmarketltd.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-white font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all placeholder:text-on-surface-variant/50 disabled:opacity-60"
            />
          </div>

          {error && (
            <p className="text-error font-body text-xs font-bold text-center animate-pulse">{error}</p>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full mt-4 font-bold"
            disabled={isLoading}
          >
            {isLoading ? 'Sending Code...' : 'Send Reset Code'}
          </Button>
        </form>

        {devOtp && (
          <div className="mt-6 p-5 bg-amber-50 border border-amber-200 rounded-2xl text-center">
            <p className="font-body text-xs font-bold text-amber-700 uppercase tracking-widest mb-3">
               Email Disabled — Your Reset Code
            </p>
            <p className="font-display font-black text-4xl tracking-[0.2em] text-on-surface mb-4">
              {devOtp}
            </p>
            <p className="font-body text-xs text-amber-600 mb-4">
              Copy this code — it expires in 15 minutes.
            </p>
            <Button
              type="button"
              variant="primary"
              size="md"
              className="w-full font-bold"
              onClick={() => navigate('/logist-reset-password', { state: { email } })}
            >
              Proceed to Reset Password →
            </Button>
          </div>
        )}

        <p className="font-body text-sm text-on-surface-variant font-medium text-center mt-10">
          Remembered your password?{' '}
          <Link to="/logist-login" className="text-primary font-bold hover:underline">Log in</Link>
        </p>
      </motion.div>
    </div>
  );
};

export default LogistForgotPassword;
