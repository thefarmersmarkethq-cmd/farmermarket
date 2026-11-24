import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import Button from '../components/ui/Button';
import { Icons } from '../components/ui/Icons';
import { usePageMeta } from '../hooks/usePageMeta';
import api from '../services/api';

const inputClass = 'w-full min-w-0 px-4 py-3 rounded-xl border border-outline-variant bg-surface-container-low font-body text-base font-medium text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all placeholder:text-on-surface-variant/60 disabled:opacity-60';

const RiderSignup = () => {
  usePageMeta({
    title: 'Become a Rider Partner',
    description: 'Create your Farmers Market rider account and join the farm-to-door delivery team.',
    noindex: true,
  });
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  const submitting = useRef(false);
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', phone: '', password: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const update = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting.current) return;
    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();
    const email = form.email.trim();
    const phone = form.phone.trim().replace(/[\s()-]/g, '');
    if (!firstName || !lastName || !email || !phone || !form.password || !form.confirmPassword) {
      setError('Please complete all fields to create your rider account.');
      return;
    }
    if (!/^\+?\d{7,15}$/.test(phone)) {
      setError('Enter a valid phone number, for example 08012345678 or +2348012345678.');
      return;
    }
    if (form.password.length < 6) {
      setError('Use a password with at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Your passwords do not match. Please enter them again.');
      return;
    }
    if (navigator.onLine === false) {
      setError('You are offline. Reconnect to create your rider account.');
      return;
    }
    submitting.current = true;
    setLoading(true);
    setError('');
    try {
      await api.auth.register({ email, password: form.password, full_name: `${firstName} ${lastName}`, phone, role: 'rider' });
      navigate('/otp-verification', {
        replace: true,
        state: { email, role: 'rider', message: 'Rider account created. Verify your email to continue.' },
      });
    } catch (err) {
      const detail = err?.detail || err?.response?.data?.detail || err?.message;
      setError(typeof detail === 'string' ? detail : 'We could not create your rider account. Please try again.');
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-4 py-6 sm:p-6 relative overflow-hidden font-body">
      <div aria-hidden="true" className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-secondary-container/10 rounded-full blur-3xl pointer-events-none" />
      <div aria-hidden="true" className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl pointer-events-none" />
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.5 }}
        className="w-full max-w-5xl bg-surface-container-lowest rounded-3xl shadow-level-2 grid grid-cols-1 md:grid-cols-2 relative z-10 overflow-hidden border border-outline-variant/30"
      >
        <aside className="hidden md:flex flex-col justify-between p-10 lg:p-12 bg-primary text-white relative overflow-hidden">
          <div aria-hidden="true" className="absolute inset-0 opacity-25 pointer-events-none">
            <img src="/hero_farm.png" alt="" className="w-full h-full object-cover grayscale brightness-50" />
          </div>
          <div className="relative z-10">
            <Link to="/" aria-label="Farmers Market home" className="inline-flex flex-wrap items-center gap-x-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-secondary-container">
              <span className="font-display font-bold text-white text-3xl tracking-tight">Farmers</span>
              <span className="font-display font-bold text-secondary-container text-3xl tracking-tight">Market</span>
            </Link>
            <div className="inline-flex items-center gap-2 mt-10 px-3.5 py-2 rounded-full bg-secondary-container/20 border border-secondary-container/30 text-secondary-container text-sm font-bold">
              <span aria-hidden="true"><Icons.Truck /></span>
              Rider Partner Portal
            </div>
            <h2 className="font-display font-bold text-4xl text-white mt-7 leading-tight tracking-tight">
              Fresh produce.<br /><span className="text-secondary-container">A better route.</span>
            </h2>
            <p className="text-white/80 mt-6 leading-relaxed text-base max-w-sm">
              Be part of the journey from local farms to Nigerian doorsteps. Create your account and get ready to deliver with Farmers Market.
            </p>
            <div className="mt-10 space-y-6">
              <div className="flex gap-3">
                <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-secondary-container"><Icons.Truck /></span>
                <div><p className="font-bold text-base">Ride on your schedule</p><p className="mt-1 text-sm leading-relaxed text-white/75">Choose when you go online for deliveries.</p></div>
              </div>
              <div className="flex gap-3">
                <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-secondary-container"><Icons.Package /></span>
                <div><p className="font-bold text-base">Keep every trip in view</p><p className="mt-1 text-sm leading-relaxed text-white/75">Manage pickups and drop-offs from your rider portal.</p></div>
              </div>
              <div className="flex gap-3">
                <span aria-hidden="true" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-secondary-container"><Icons.Wallet /></span>
                <div><p className="font-bold text-base">Follow your earnings</p><p className="mt-1 text-sm leading-relaxed text-white/75">See delivery earnings in your dashboard.</p></div>
              </div>
            </div>
          </div>
          <p className="relative z-10 mt-12 pt-6 border-t border-white/15 text-sm leading-relaxed text-white/70">Local farms. Fresh deliveries. One connected community.</p>
        </aside>

        <section aria-labelledby="rider-signup-title" className="p-6 sm:p-10 lg:p-12 bg-white">
          <div className="max-w-sm mx-auto w-full">
            <Link to="/" aria-label="Farmers Market home" className="md:hidden inline-flex flex-wrap gap-x-2 mb-7 font-display font-bold text-2xl tracking-tight">
              <span className="text-primary">Farmers</span><span className="text-secondary">Market</span>
            </Link>
            <div className="flex items-center gap-2 text-secondary text-sm font-bold mb-3 md:hidden"><span aria-hidden="true"><Icons.Truck /></span>Rider Partner Portal</div>
            <h1 id="rider-signup-title" className="font-display font-bold text-3xl text-on-surface tracking-tight leading-tight">Become a rider partner</h1>
            <p className="text-base text-on-surface-variant mt-3 leading-relaxed">Create your account. We will help you verify your email next.</p>

            {error && <div role="alert" className="mt-5 p-4 bg-error-container text-on-error-container text-sm rounded-xl font-semibold leading-relaxed">{error}</div>}

            <form className="mt-7" onSubmit={handleSubmit} aria-busy={loading}>
              <fieldset disabled={loading} className="min-w-0 flex flex-col gap-4">
                <legend className="sr-only">Rider account details</legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label htmlFor="rider-first-name" className="font-bold text-sm text-on-surface">First name</label>
                    <input id="rider-first-name" name="firstName" type="text" autoComplete="given-name" required maxLength={100} placeholder="First name" value={form.firstName} onChange={update} className={inputClass} />
                  </div>
                  <div className="flex flex-col gap-1.5 min-w-0">
                    <label htmlFor="rider-last-name" className="font-bold text-sm text-on-surface">Last name</label>
                    <input id="rider-last-name" name="lastName" type="text" autoComplete="family-name" required maxLength={100} placeholder="Last name" value={form.lastName} onChange={update} className={inputClass} />
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="rider-email" className="font-bold text-sm text-on-surface">Email address</label>
                  <input id="rider-email" name="email" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required placeholder="you@example.com" value={form.email} onChange={update} className={inputClass} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="rider-phone" className="font-bold text-sm text-on-surface">Phone number</label>
                  <input id="rider-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" required maxLength={24} placeholder="08012345678" value={form.phone} onChange={update} className={inputClass} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="rider-password" className="font-bold text-sm text-on-surface">Password</label>
                  <div className="relative">
                    <input id="rider-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required minLength={6} aria-describedby="rider-password-hint" value={form.password} onChange={update} placeholder="Create a password" className={`${inputClass} pr-20`} />
                    <button type="button" onClick={() => setShowPassword((visible) => !visible)} aria-controls="rider-password rider-confirm-password" aria-pressed={showPassword} className="absolute right-1 top-1/2 -translate-y-1/2 px-3 min-h-[44px] min-w-[44px] text-sm font-bold text-primary rounded-lg focus-visible:ring-2 focus-visible:ring-primary/30">{showPassword ? 'Hide' : 'Show'}</button>
                  </div>
                  <p id="rider-password-hint" className="text-sm text-on-surface-variant">Use at least 6 characters.</p>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="rider-confirm-password" className="font-bold text-sm text-on-surface">Confirm password</label>
                  <input id="rider-confirm-password" name="confirmPassword" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required minLength={6} placeholder="Re-enter your password" value={form.confirmPassword} onChange={update} className={inputClass} />
                </div>
                <Button type="submit" variant="primary" size="md" className="w-full font-bold mt-2 disabled:opacity-60 disabled:cursor-wait disabled:transform-none" disabled={loading}>
                  {loading ? 'Creating your account...' : 'Create rider account'}
                </Button>
              </fieldset>
            </form>
            <p className="mt-4 text-sm leading-relaxed text-on-surface-variant">Learn how we handle your information in our <Link to="/privacy" className="text-primary font-bold underline underline-offset-2">Privacy Policy</Link>.</p>
            <p className="mt-6 pt-6 border-t border-outline-variant/30 text-center text-sm text-on-surface-variant">Already a rider? <Link to="/rider-login" className="text-primary font-bold underline underline-offset-2">Sign in</Link></p>
            <p className="mt-3 text-center text-sm text-on-surface-variant">Managing a dispatch hub? <Link to="/logist-signup" className="text-primary font-bold hover:underline">Register your hub</Link></p>
          </div>
        </section>
      </motion.div>
    </main>
  );
};

export default RiderSignup;
