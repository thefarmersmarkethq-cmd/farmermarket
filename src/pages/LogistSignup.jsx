import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import Button from '../components/ui/Button';
import { usePageMeta } from '../hooks/usePageMeta';
import api from '../services/api';

const LogistSignup = () => {
  usePageMeta({
    title: 'Dispatch Registration',
    description: 'Create a Logistics Dispatch account to manage hubs, assign riders, and monitor active deliveries.',
    noindex: true,
  });
  const navigate = useNavigate();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!email || !firstName || !lastName || !password) return;

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await api.auth.register({
        email,
        password,
        full_name: `${firstName} ${lastName}`,
        role: 'logist', // Dispatch manager role
      });

      navigate('/otp-verification', {
        state: {
          email,
          role: 'logist',
          message: 'Dispatch Hub registered! Please enter the 6-digit verification code.',
        },
      });
    } catch (err) {
      setError(err.detail || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-[-20%] right-[-10%] w-[600px] h-[6000px] bg-secondary-container/5 rounded-full blur-3xl pointer-events-none rotate-45"></div>
      
      <motion.div 
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-lg bg-surface-container-lowest rounded-3xl shadow-level-2 p-10 relative z-10"
      >
        <div className="text-center mb-10">
          <Link to="/" className="inline-flex items-center gap-1 mb-6">
            <span className="font-display font-bold text-primary text-2xl tracking-tight">Farmers</span>
            <span className="font-display font-bold text-secondary-container text-2xl tracking-tight ml-1">Market</span>
          </Link>
          <h1 className="font-display font-bold text-3xl text-on-surface tracking-tight">Register Hub.</h1>
          <p className="font-body text-on-surface-variant mt-2 font-medium">Empower local deliveries with the Dispatch Portal.</p>
        </div>

        <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="font-body font-bold text-sm text-on-surface">First Name</label>
              <input 
                type="text" 
                required 
                placeholder="Manager First Name" 
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-white font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all placeholder:text-on-surface-variant/50" 
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-body font-bold text-sm text-on-surface">Last Name</label>
              <input 
                type="text" 
                required 
                placeholder="Manager Last Name" 
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-white font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all placeholder:text-on-surface-variant/50" 
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-body font-bold text-sm text-on-surface">Dispatch Email</label>
            <input 
              type="email" 
              required 
              placeholder="dispatch@farmconnect.ng" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-white font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all placeholder:text-on-surface-variant/50" 
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-body font-bold text-sm text-on-surface">Password</label>
            <input 
              type="password" 
              required 
              placeholder="Create a strong password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-white font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all placeholder:text-on-surface-variant/50" 
            />
          </div>

          {error && (
            <p className="text-error font-body text-xs font-bold text-center mt-1">{error}</p>
          )}

          <Button type="submit" variant="primary" size="lg" className="w-full mt-4 font-bold" disabled={loading}>
            {loading ? 'Registering...' : 'Create Dispatch Account'}
          </Button>
        </form>

        <p className="font-body text-sm text-on-surface-variant font-medium text-center mt-10">
          Already registered a hub? <Link to="/logist-login" className="text-primary font-bold hover:underline">Log in</Link>
        </p>
      </motion.div>
    </div>
  );
};

export default LogistSignup;
