import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import Button from '../components/ui/Button';
import { usePageMeta } from '../hooks/usePageMeta';
import useAuthStore from '../stores/useAuthStore';

const RiderLogin = () => {
  usePageMeta({
    title: 'Rider Partner Sign In - Farmers Market',
    description: 'Sign in to your Farmers Market Rider account to start accepting trips and delivering farm produce.',
    noindex: true,
  });

  const navigate = useNavigate();
  const location = useLocation();
  const loginAction = useAuthStore((s) => s.login);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [successMsg] = useState(location.state?.message || '');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await loginAction({ email, password }, 'rider');
      navigate('/dashboard/rider');
    } catch (err) {
      setError(err.detail || 'Login failed. Please check your rider credentials.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setEmail('rider@farmersmarketltd.com');
    setPassword('password123');
    setError('');
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 sm:p-6 relative overflow-hidden font-body">
      {/* Background Glow */}
      <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-secondary-container/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-5xl bg-surface-container-lowest rounded-3xl shadow-level-3 grid grid-cols-1 md:grid-cols-2 min-h-[580px] relative z-10 overflow-hidden border border-outline-variant/30"
      >
        {/* Left: Rider Branding Banner */}
        <div className="hidden md:flex flex-col justify-between p-10 lg:p-12 bg-primary text-white relative overflow-hidden">
          <div className="absolute inset-0 opacity-25 pointer-events-none">
            <img src="/hero_farm.png" alt="" className="w-full h-full object-cover grayscale brightness-40" />
          </div>

          <div className="relative z-10">
            <Link to="/" className="flex items-center gap-1 group">
              <span className="font-display font-bold text-white text-3xl tracking-tight">Farmers</span>
              <span className="font-display font-bold text-secondary-container text-3xl tracking-tight ml-2">Market</span>
            </Link>

            <div className="inline-flex items-center gap-2 mt-8 px-3.5 py-1.5 rounded-full bg-secondary-container/20 border border-secondary-container/30 text-secondary-container text-xs font-bold uppercase tracking-wider">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="1" y="3" width="15" height="13"></rect>
                <polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon>
                <circle cx="5.5" cy="18.5" r="2.5"></circle>
                <circle cx="18.5" cy="18.5" r="2.5"></circle>
              </svg>
              <span>Rider Partner Portal</span>
            </div>

            <h2 className="font-display font-bold text-4xl text-white mt-6 leading-tight tracking-tight">
              Earn on every<br />
              <span className="text-secondary-container underline decoration-secondary-container/30 underline-offset-8">
                delivery trip.
              </span>
            </h2>

            <p className="font-body font-medium text-white/80 mt-6 leading-relaxed text-sm max-w-sm">
              Deliver fresh agricultural produce directly from regional farm hubs to Nigerian doorsteps. Fast weekly payouts and flexible shifts.
            </p>
          </div>

          <div className="relative z-10 pt-8 border-t border-white/10 flex items-center justify-between text-xs text-white/70">
            <span>Turn-by-Turn Route Navigation</span>
            <span>Direct Delivery Compensation</span>
          </div>
        </div>

        {/* Right: Login Form */}
        <div className="p-8 sm:p-10 lg:p-12 flex flex-col justify-center bg-white">
          <div className="max-w-sm mx-auto w-full">
            <div className="flex items-center justify-between mb-2">
              <h1 className="font-display font-bold text-3xl text-on-surface tracking-tight">Rider Sign In</h1>
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="1" y="3" width="15" height="13"></rect>
                  <polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon>
                  <circle cx="5.5" cy="18.5" r="2.5"></circle>
                  <circle cx="18.5" cy="18.5" r="2.5"></circle>
                </svg>
              </div>
            </div>
            <p className="font-body text-xs sm:text-sm text-on-surface-variant font-medium">
              Access your deliveries and track your daily earnings.
            </p>

            {successMsg && (
              <div className="mt-4 p-3 bg-secondary-container/20 text-secondary text-xs rounded-xl font-bold">
                {successMsg}
              </div>
            )}

            {error && (
              <div className="mt-4 p-3 bg-error-container text-on-error-container text-xs rounded-xl font-bold">
                {error}
              </div>
            )}

            <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit}>
              <div className="flex flex-col gap-1.5">
                <label className="font-body font-bold text-xs text-on-surface-variant uppercase tracking-wider">
                  Rider Email
                </label>
                <input
                  type="email"
                  required
                  placeholder="rider@farmersmarketltd.com"
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(''); }}
                  className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-low font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center">
                  <label className="font-body font-bold text-xs text-on-surface-variant uppercase tracking-wider">
                    Password
                  </label>
                  <Link to="/forgot-password" className="text-xs text-primary font-bold hover:underline">
                    Forgot?
                  </Link>
                </div>
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(''); }}
                  className="w-full px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-low font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                />
              </div>

              <Button
                type="submit"
                variant="primary"
                size="md"
                className="w-full font-bold mt-2 py-3 shadow-md"
                disabled={loading}
              >
                {loading ? 'Signing In...' : 'Start Shift & Go Online'}
              </Button>
            </form>

            {/* Quick Demo Fill */}
            <div className="mt-4 p-3 rounded-xl bg-surface-container-low border border-outline-variant/30 flex items-center justify-between text-xs">
              <span className="text-on-surface-variant font-medium">Quick Demo Login:</span>
              <button
                type="button"
                onClick={fillDemo}
                className="text-primary font-bold hover:underline cursor-pointer"
              >
                Fill Rider Demo
              </button>
            </div>

            <p className="mt-6 text-center text-sm text-on-surface-variant font-medium">
              New to the rider team?{' '}
              <Link to="/rider-signup" className="text-primary font-bold underline underline-offset-2">Create a rider account</Link>
            </p>

            {/* Switch to Other Portals */}
            <div className="mt-8 pt-6 border-t border-outline-variant/20 space-y-2 text-center text-xs font-body">
              <p className="text-on-surface-variant">
                Are you a Dispatch Hub Manager?{' '}
                <Link to="/logist-login" className="text-primary font-bold hover:underline">
                  Dispatch Manager Login
                </Link>
              </p>
              <p className="text-on-surface-variant">
                Customer or Vendor?{' '}
                <Link to="/login" className="text-primary font-bold hover:underline">
                  Customer Sign In
                </Link>
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default RiderLogin;
