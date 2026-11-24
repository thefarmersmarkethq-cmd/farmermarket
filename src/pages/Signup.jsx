import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import Button from '../components/ui/Button';
import { usePageMeta } from '../hooks/usePageMeta';
import api from '../services/api';

const Signup = ({ farmerPortal = false }) => {
  usePageMeta({
    title: 'Sign Up',
    description: 'Create your Farmers Market account.',
    noindex: true,
  });
  const navigate = useNavigate();
  const [accountType, setAccountType] = useState('individual');
  const [businessName, setBusinessName] = useState('');
  const [businessPhone, setBusinessPhone] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!email || !firstName || !lastName || !password) return;

    // Fix #6 — validate password length before hitting the API
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (!farmerPortal && accountType === 'business' && (!businessName.trim() || !businessPhone.trim())) {
      setError('Enter your business name and phone number.');
      return;
    }
    setLoading(true);
    setError('');

    try {
      const apiRole = farmerPortal ? 'vendor' : 'customer';
      await api.auth.register({
        email,
        password,
        full_name: `${firstName} ${lastName}`,
        role: apiRole,
        ...(!farmerPortal && {
          account_type: accountType,
          ...(accountType === 'business' && { business_name: businessName.trim(), business_phone: businessPhone.trim() }),
        }),
      });

      // Navigate to OTP verification page to verify user
      navigate('/otp-verification', {
        state: {
          email,
          role: apiRole,
          message: 'Account created! Please enter the 6-digit verification code sent to your email.',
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
          <h1 className="font-display font-bold text-3xl text-on-surface tracking-tight">{farmerPortal ? 'Join the farmer portal.' : 'Start buying fresh.'}</h1>
          <p className="font-body text-on-surface-variant mt-2 font-medium">Connecting farms to urban Nigerian tables.</p>
        </div>

        {!farmerPortal && <>
        <p className="font-body font-bold text-sm mb-2">I am buying as</p>
        <div className="grid grid-cols-2 p-1 bg-surface-container rounded-2xl mb-8 relative">
          <div 
            className="absolute top-1 bottom-1 bg-surface-container-lowest rounded-xl shadow-sm transition-transform duration-300 ease-out"
            style={{ 
              width: 'calc(50% - 4px)',
              transform: accountType === 'individual' ? 'translateX(0)' : 'translateX(calc(100% + 4px))'
            }}
          ></div>
          <button 
            type="button"
            onClick={() => setAccountType('individual')}
            aria-pressed={accountType === 'individual'}
            className={`relative z-10 py-3.5 font-body text-sm font-bold cursor-pointer ${accountType === 'individual' ? 'text-on-surface' : 'text-on-surface-variant'}`}
          >
            An individual
          </button>
          <button 
            type="button"
            onClick={() => setAccountType('business')}
            aria-pressed={accountType === 'business'}
            className={`relative z-10 py-3.5 font-body text-sm font-bold cursor-pointer ${accountType === 'business' ? 'text-on-surface' : 'text-on-surface-variant'}`}
          >
            A business
          </button>
        </div>
        </>}

        <form className="flex flex-col gap-5" onSubmit={handleSubmit}>
          {!farmerPortal && accountType === 'business' && <>
            <label className="font-body font-bold text-sm">Business name
              <input required maxLength={200} value={businessName} onChange={(e) => setBusinessName(e.target.value)} className="mt-2 w-full px-5 py-3.5 rounded-xl border border-outline-variant" />
            </label>
            <label className="font-body font-bold text-sm">Business phone
              <input required type="tel" maxLength={30} value={businessPhone} onChange={(e) => setBusinessPhone(e.target.value)} className="mt-2 w-full px-5 py-3.5 rounded-xl border border-outline-variant" />
            </label>
          </>}
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="font-body font-bold text-sm text-on-surface">First Name</label>
              <input 
                type="text" 
                required 
                placeholder="Amara" 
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
                placeholder="Bayo" 
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-white font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all placeholder:text-on-surface-variant/50" 
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="font-body font-bold text-sm text-on-surface">Email Address</label>
            <input 
              type="email" 
              required 
              placeholder="amara@example.com" 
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

          <p className="font-body text-xs text-on-surface-variant font-medium leading-relaxed mt-2 italic px-2">
            By signing up, you agree to our <Link to="/terms" className="text-primary font-bold underline cursor-pointer">Terms</Link> and that you are located in Nigeria.
          </p>

          <Button type="submit" variant="primary" size="lg" className="w-full mt-4 font-bold" disabled={loading}>
            {loading ? 'Creating Account...' : 'Create Account'}
          </Button>
        </form>

        <p className="font-body text-sm text-on-surface-variant font-medium text-center mt-10">
          Already have an account? <Link to={farmerPortal ? '/farmer/login' : '/login'} className="text-primary font-bold hover:underline">Log in</Link>
        </p>
      </motion.div>
    </div>
  );
};

export default Signup;
