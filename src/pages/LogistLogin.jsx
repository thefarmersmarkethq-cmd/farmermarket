import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import Button from '../components/ui/Button';
import { usePageMeta } from '../hooks/usePageMeta';
import useAuthStore from '../stores/useAuthStore';

const LogistLogin = () => {
  usePageMeta({
    title: 'Dispatch Sign In',
    description: 'Sign in to your Farmers Market Dispatch account to manage deliveries and logistics operations.',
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
      await loginAction({ email, password }, 'logist');
      navigate('/dashboard/logist');
    } catch (err) {
      setError(err.detail || 'Login failed. Please check your dispatch credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-secondary-container/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl pointer-events-none"></div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-5xl bg-surface-container-lowest rounded-3xl shadow-level-2 grid grid-cols-1 md:grid-cols-2 min-h-[600px] relative z-10"
      >
        {/* Left: Branding & Visual */}
        <div className="hidden md:flex flex-col justify-between p-10 lg:p-12 bg-primary relative overflow-hidden rounded-l-3xl">
          <div className="absolute inset-0 opacity-20 pointer-events-none">
             <img src="/hero_farm.png" alt="" className="w-full h-full object-cover grayscale brightness-50" />
          </div>
          <div className="relative z-10">
            <Link to="/" className="flex items-center gap-1 group">
              <span className="font-display font-bold text-white text-3xl tracking-tight">Farmers</span>
              <span className="font-display font-bold text-secondary-container text-3xl tracking-tight ml-2">Market</span>
            </Link>
            <h2 className="font-display font-bold text-4xl text-white mt-12 leading-tight tracking-tight">
              Manage the<br />
              <span className="text-secondary-container underline decoration-secondary-container/30 underline-offset-8">last mile.</span>
            </h2>
            <p className="font-body font-medium text-white/70 mt-6 leading-relaxed max-w-sm">
              Log in to the Logistics Dispatch Portal to assign riders, monitor active deliveries, and ensure every harvest reaches its destination.
            </p>
          </div>
          
          <div className="relative z-10">
            <div className="flex -space-x-3 mb-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="w-10 h-10 rounded-full border-2 border-primary bg-surface-container flex items-center justify-center font-display font-bold text-primary text-[10px]">
                  Rider
                </div>
              ))}
            </div>
            <p className="font-body text-white/50 text-sm italic font-medium">Empowering local fleets.</p>
          </div>
        </div>

        {/* Right: Form Area */}
        <div className="p-8 md:p-10 lg:p-14 flex flex-col justify-center overflow-y-auto no-scrollbar">
          <div className="max-w-sm mx-auto w-full py-4">
            <h1 className="font-display font-bold text-3xl text-on-surface tracking-tight">Dispatch Login.</h1>
            <p className="font-body text-on-surface-variant mt-2 font-medium">Enter your credentials to access the portal.</p>

            <form className="mt-8 flex flex-col gap-5" onSubmit={handleSubmit}>
              <div className="flex flex-col gap-1.5">
                <label className="font-body font-bold text-sm text-on-surface">Email Address</label>
                <input 
                  type="email" 
                  required
                  placeholder="dispatch@farmconnect.ng" 
                  value={email}
                  onChange={(e) => { setEmail(e.target.value); setError(''); }}
                  className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-white font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all placeholder:text-on-surface-variant/50"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between items-center">
                  <label className="font-body font-bold text-sm text-on-surface">Password</label>
                  <Link to="/logist-forgot-password" className="font-body text-xs text-primary font-bold hover:underline">Forgot?</Link>
                </div>
                <input 
                  type="password" 
                  required
                  placeholder="••••••••" 
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setError(''); }}
                  className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-white font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all placeholder:text-on-surface-variant/50"
                />
              </div>

              {successMsg && !error && (
                <p className="text-primary font-body text-xs font-bold text-center mt-1 bg-primary/5 p-2 rounded-xl">{successMsg}</p>
              )}
              {error && (
                <p className="text-error font-body text-xs font-bold text-center mt-1">{error}</p>
              )}

              <Button type="submit" variant="primary" size="lg" className="w-full mt-4 font-bold" disabled={loading}>
                {loading ? 'Authenticating...' : 'Enter Dispatch Portal'}
              </Button>
            </form>

            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-outline-variant"></div></div>
              <div className="relative flex justify-center text-xs uppercase tracking-widest"><span className="bg-surface-container-lowest px-4 text-on-surface-variant font-bold font-body">or continue with</span></div>
            </div>

            <p className="font-body text-sm text-on-surface-variant font-medium text-center mt-12">
              Are you a delivery driver? <Link to="/rider-login" className="text-secondary font-bold hover:underline">Rider Partner Login</Link>
            </p>
            <p className="font-body text-sm text-on-surface-variant font-medium text-center mt-2">
              New dispatch hub? <Link to="/logist-signup" className="text-primary font-bold hover:underline">Register Hub</Link>
            </p>
            <p className="font-body text-sm text-on-surface-variant font-medium text-center mt-2">
              System Admin? <Link to="/admin-login" className="text-primary font-bold hover:underline font-display">System Console Login</Link>
            </p>
            <p className="font-body text-sm text-on-surface-variant font-medium text-center mt-6">
              Back to main site? <Link to="/" className="text-primary font-bold hover:underline">Go Home</Link>
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default LogistLogin;
