import React, { useState, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import Button from '../components/ui/Button';
import { usePageMeta } from '../hooks/usePageMeta';
import useUIStore from '../stores/useUIStore';
import api from '../services/api';

const EyeIcon = ({ open }) =>
  open ? (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );

const OtpInput = ({ otp, onChange, onKeyDown, inputRefs }) => (
  <div className="flex justify-center gap-3">
    {otp.map((digit, index) => (
      <input
        key={index}
        ref={inputRefs[index]}
        id={`otp-digit-${index}`}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={1}
        value={digit}
        onChange={(e) => onChange(index, e.target.value)}
        onKeyDown={(e) => onKeyDown(index, e)}
        className="w-12 h-14 text-center font-display font-bold text-xl border border-outline-variant bg-white rounded-2xl outline-none focus:ring-2 focus:ring-secondary-container/20 focus:border-primary transition-all text-on-surface"
      />
    ))}
  </div>
);

const ResetPassword = () => {
  usePageMeta({
    title: 'Reset Password',
    description: 'Set a new password for your Farmers Market account.',
    noindex: true,
  });
  const navigate = useNavigate();
  const location = useLocation();
  const showToast = useUIStore((s) => s.showToast);

  const emailFromState = location.state?.email || '';
  const [email, setEmail] = useState(emailFromState);

  // OTP state (6 digits)
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  // OTP input refs — must be declared at top level (Rules of Hooks: no hooks in loops)
  const inputRef0 = useRef(null);
  const inputRef1 = useRef(null);
  const inputRef2 = useRef(null);
  const inputRef3 = useRef(null);
  const inputRef4 = useRef(null);
  const inputRef5 = useRef(null);
  const inputRefs = [inputRef0, inputRef1, inputRef2, inputRef3, inputRef4, inputRef5];

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const [error, setError] = useState('');
  const [isResending, setIsResending] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  // ── OTP helpers ──────────────────────────────────────────────────────────
  const handleOtpChange = (index, value) => {
    if (isNaN(Number(value))) return;
    const next = [...otp];
    next[index] = value.substring(value.length - 1);
    setOtp(next);
    setError('');
    if (value && index < 5) inputRefs[index + 1].current?.focus();
  };

  const handleOtpKeyDown = (index, event) => {
    if (event.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs[index - 1].current?.focus();
    }
  };

  // ── Resend ───────────────────────────────────────────────────────────────
  const handleResend = async () => {
    if (!email) {
      setError('Please enter your email address below first.');
      return;
    }
    setIsResending(true);
    try {
      await api.auth.forgotPassword({ email });
      setOtp(['', '', '', '', '', '']);
      setError('');
      inputRefs[0].current?.focus();
      showToast('New reset code sent to your email.', 'success');
    } catch (err) {
      showToast('Failed to resend code. Please try again.', 'error');
    } finally {
      setIsResending(false);
    }
  };

  // ── Submit ───────────────────────────────────────────────────────────────
  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    const code = otp.join('');
    if (code.length < 6) {
      setError('Please enter all 6 digits of your reset code.');
      return;
    }
    if (!email) {
      setError('Please enter your email address.');
      return;
    }
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      await api.auth.resetPassword({ email, otp_code: code, new_password: newPassword });
      setSuccess(true);
      showToast('Password updated successfully!', 'success');
      setTimeout(() => navigate('/login', { replace: true }), 2500);
    } catch (err) {
      const detail = err.detail || err.message || 'Reset failed. Please try again.';
      setError(detail);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-secondary-container/5 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-level-2 p-10 relative z-10"
      >
        {/* Logo */}
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-1 mb-6">
            <span className="font-display font-bold text-primary text-2xl tracking-tight">Farmers</span>
            <span className="font-display font-bold text-secondary-container text-2xl tracking-tight ml-1">Market</span>
          </Link>
          <h1 className="font-display font-bold text-3xl text-on-surface tracking-tight">Set New Password</h1>
          <p className="font-body text-on-surface-variant mt-2 font-medium">
            Enter the 6-digit code from your email, then choose a new password.
          </p>
        </div>

        <AnimatePresence mode="wait">
          {success ? (
            /* ── Success state ── */
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-4"
            >
              <div className="w-16 h-16 bg-secondary-container/20 text-primary rounded-full flex items-center justify-center mx-auto mb-6">
                <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <p className="font-body font-bold text-lg text-on-surface">Password Updated!</p>
              <p className="font-body text-sm text-on-surface-variant mt-2 mb-8 leading-relaxed">
                Redirecting you to the login page…
              </p>
            </motion.div>
          ) : (
            /* ── Form ── */
            <motion.form
              key="form"
              onSubmit={handleSubmit}
              className="flex flex-col gap-6"
              initial={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {/* Email field — pre-filled if navigated from ForgotPassword */}
              {!emailFromState && (
                <div className="flex flex-col gap-1.5">
                  <label className="font-body font-bold text-sm text-on-surface">Email Address</label>
                  <input
                    id="reset-email"
                    type="email"
                    required
                    placeholder="amara@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-5 py-3.5 rounded-xl border border-outline-variant bg-white font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all placeholder:text-on-surface-variant/50"
                  />
                </div>
              )}

              {/* OTP */}
              <div className="flex flex-col gap-2">
                <label className="font-body font-bold text-sm text-on-surface text-center">
                  6-Digit Reset Code
                  {emailFromState && (
                    <span className="ml-1 font-normal text-on-surface-variant">
                      — sent to <strong className="text-on-surface">{emailFromState}</strong>
                    </span>
                  )}
                </label>
                <OtpInput
                  otp={otp}
                  onChange={handleOtpChange}
                  onKeyDown={handleOtpKeyDown}
                  inputRefs={inputRefs}
                />
                <div className="text-center mt-1">
                  <button
                    type="button"
                    onClick={handleResend}
                    disabled={isResending}
                    className="font-body text-xs text-primary font-bold hover:underline cursor-pointer disabled:opacity-50"
                  >
                    {isResending ? 'Sending…' : 'Resend code'}
                  </button>
                </div>
              </div>

              {/* New password */}
              <div className="flex flex-col gap-1.5">
                <label className="font-body font-bold text-sm text-on-surface">New Password</label>
                <div className="relative">
                  <input
                    id="reset-new-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    placeholder="At least 6 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full px-5 py-3.5 pr-12 rounded-xl border border-outline-variant bg-white font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all placeholder:text-on-surface-variant/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface transition-colors"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    <EyeIcon open={showPassword} />
                  </button>
                </div>
              </div>

              {/* Confirm password */}
              <div className="flex flex-col gap-1.5">
                <label className="font-body font-bold text-sm text-on-surface">Confirm New Password</label>
                <div className="relative">
                  <input
                    id="reset-confirm-password"
                    type={showConfirm ? 'text' : 'password'}
                    required
                    placeholder="Repeat your new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full px-5 py-3.5 pr-12 rounded-xl border border-outline-variant bg-white font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all placeholder:text-on-surface-variant/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface transition-colors"
                    aria-label={showConfirm ? 'Hide password' : 'Show password'}
                  >
                    <EyeIcon open={showConfirm} />
                  </button>
                </div>
              </div>

              {/* Error */}
              {error && (
                <p className="text-error font-body text-xs font-bold text-center animate-pulse">{error}</p>
              )}

              <Button
                type="submit"
                variant="primary"
                size="lg"
                className="w-full font-bold"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Updating Password…' : 'Reset Password'}
              </Button>
            </motion.form>
          )}
        </AnimatePresence>

        <p className="font-body text-sm text-on-surface-variant font-medium text-center mt-8">
          <Link to="/forgot-password" className="text-primary font-bold hover:underline">← Back</Link>
          {' '}·{' '}
          <Link to="/login" className="text-primary font-bold hover:underline">Log in</Link>
        </p>
      </motion.div>
    </div>
  );
};

export default ResetPassword;
