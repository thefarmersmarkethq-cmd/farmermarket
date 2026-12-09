import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import Button from '../components/ui/Button';
import { usePageMeta } from '../hooks/usePageMeta';
import useUIStore from '../stores/useUIStore';
import api from '../services/api';

const OtpVerification = () => {
  usePageMeta({
    title: 'Verify OTP',
    description: 'Enter the 6-digit one-time password sent to your email to verify your Farmers Market account.',
    noindex: true,
  });
  const navigate = useNavigate();
  const location = useLocation();

  // 6-digit OTP state
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [devCode, setDevCode] = useState(null);
  const showToast = useUIStore((s) => s.showToast);

  // Top-level refs for 6 digits (Rules of Hooks compliant)
  const inputRef0 = useRef(null);
  const inputRef1 = useRef(null);
  const inputRef2 = useRef(null);
  const inputRef3 = useRef(null);
  const inputRef4 = useRef(null);
  const inputRef5 = useRef(null);
  const inputRefs = [inputRef0, inputRef1, inputRef2, inputRef3, inputRef4, inputRef5];

  const emailLink = new URLSearchParams(location.search);
  const email = location.state?.email || emailLink.get('email') || '';
  const role = location.state?.role || emailLink.get('role') || 'customer';
  const openedFromEmail = !location.state?.email && Boolean(emailLink.get('email'));
  const registrationMessage = location.state?.message || '';
  const isRider = ['rider', 'driver', 'courier'].includes(role);
  const signupRoute = isRider ? '/rider-signup' : role === 'logist' ? '/logist-signup' : ['vendor', 'farmer'].includes(role) ? '/farmer/signup' : '/signup';

  const requestOtp = async (isResend = false) => {
    if (!email) return;
    try {
      const res = await api.auth.sendOtp({ email });
      if (res?.otp_code) {
        setDevCode(res.otp_code);
      }
      if (isResend) {
        showToast('New verification code sent to your email.', 'success');
      }
      return true;
    } catch (err) {
      const detail = err.detail || err.response?.data?.detail || err.message || 'Unable to send a verification code. Please try Resend Code.';
      setError(typeof detail === 'string' ? detail : 'Unable to send a verification code. Please try again.');
      return false;
    }
  };

  useEffect(() => {
    inputRefs[0].current?.focus();
    // An email link carries an existing challenge. Opening it must not rotate the code.
    if (email && !openedFromEmail) {
      requestOtp(false);
    }
  }, [email, openedFromEmail]);

  const handleChange = (index, value) => {
    if (isNaN(Number(value))) return;

    const newOtp = [...otp];
    newOtp[index] = value.substring(value.length - 1);
    setOtp(newOtp);
    setError('');

    if (value && index < 5) {
      inputRefs[index + 1].current?.focus();
    }
  };

  const handleKeyDown = (index, event) => {
    if (event.key === 'Backspace') {
      if (!otp[index] && index > 0) {
        inputRefs[index - 1].current?.focus();
      }
    } else if (event.key === 'ArrowLeft' && index > 0) {
      inputRefs[index - 1].current?.focus();
    } else if (event.key === 'ArrowRight' && index < 5) {
      inputRefs[index + 1].current?.focus();
    }
  };

  const handlePaste = (event) => {
    event.preventDefault();
    const pastedData = event.clipboardData.getData('text/plain').replace(/\D/g, '').slice(0, 6);
    if (!pastedData) return;

    const newOtp = [...otp];
    for (let i = 0; i < pastedData.length; i++) {
      newOtp[i] = pastedData[i];
    }
    setOtp(newOtp);
    setError('');

    const targetIndex = Math.min(pastedData.length, 5);
    inputRefs[targetIndex].current?.focus();
  };

  const handleAutoFillDevCode = () => {
    if (!devCode) return;
    const digits = devCode.split('').slice(0, 6);
    while (digits.length < 6) digits.push('');
    setOtp(digits);
    setError('');
    inputRefs[5].current?.focus();
  };

  const handleVerify = async (event) => {
    event.preventDefault();
    const code = otp.join('');

    if (code.length < 6) {
      setError('Please enter all 6 digits.');
      return;
    }

    if (!email) {
      setError('No email address found. Please return to sign up and try again.');
      return;
    }

    setIsVerifying(true);
    try {
      const verified = await api.auth.verifyOtp({ email, otp_code: code });

      // Prefer the database role returned after verification over URL/UI hints.
      const verifiedRole = verified?.role || role;
      const verifiedRider = ['rider', 'driver', 'courier'].includes(verifiedRole);
      const isLogist = verifiedRole === 'logist';
      const isVendor = verifiedRole === 'vendor' || verifiedRole === 'farmer';
      
      const targetRoute = verifiedRider ? '/rider-login' : isLogist ? '/logist-login' : isVendor ? '/farmer/login' : verifiedRole === 'admin' ? '/admin-login' : '/login';
      const successMessage = verifiedRider
        ? 'Rider email verified! Sign in to your rider portal to continue.'
        : isLogist
        ? 'Dispatch account verified! You can now log in.'
        : isVendor
        ? 'Email verified! Your vendor account is pending admin approval. You can now log in.'
        : 'Email verified successfully! You can now log in.';

      showToast('Email verified successfully!', 'success');
      navigate(targetRoute, { replace: true, state: { message: successMessage } });
    } catch (err) {
      const detail = err.response?.data?.detail || err.detail || err.message || 'Verification failed. Please check the code.';
      setError(detail);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (!email) {
      showToast('No email address found.', 'error');
      return;
    }

    setIsResending(true);
    try {
      const sent = await requestOtp(true);
      if (sent) {
        setOtp(['', '', '', '', '', '']);
        setError('');
        inputRefs[0].current?.focus();
      }
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      <div className="absolute top-[-20%] right-[-10%] w-[600px] h-[600px] bg-secondary-container/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-[-20%] left-[-10%] w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl pointer-events-none"></div>

      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md bg-surface-container-lowest rounded-3xl shadow-level-2 p-6 sm:p-10 relative z-10"
      >
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-1 mb-6">
            <span className="font-display font-bold text-primary text-2xl tracking-tight">Farmers</span>
            <span className="font-display font-bold text-secondary-container text-2xl tracking-tight ml-1">Market</span>
          </Link>
          <h1 className="font-display font-bold text-3xl text-on-surface tracking-tight">Verify Account</h1>
          <p className="font-body text-on-surface-variant mt-2 font-medium text-sm sm:text-base">
            We've sent a 6-digit verification code to <span className="text-on-surface font-semibold break-all">{email || 'your email'}</span>.
          </p>
          {registrationMessage && (
            <div className="mt-3 text-xs font-bold text-primary bg-primary/5 py-2 px-3 rounded-xl text-center border border-primary/10">
              {registrationMessage}
            </div>
          )}

          {devCode && (
            <div className="mt-3 flex items-center justify-between gap-2 p-2.5 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-800 dark:text-amber-300">
              <span className="font-semibold">Dev code: <code className="font-bold tracking-widest">{devCode}</code></span>
              <button
                type="button"
                onClick={handleAutoFillDevCode}
                className="font-bold underline cursor-pointer hover:text-amber-900"
              >
                Auto-fill
              </button>
            </div>
          )}
        </div>

        <form onSubmit={handleVerify} className="flex flex-col gap-6">
          <div className="flex justify-center gap-2 sm:gap-3" onPaste={handlePaste}>
            {otp.map((digit, index) => (
              <input
                key={index}
                ref={inputRefs[index]}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                className="w-11 h-14 sm:w-13 sm:h-16 text-center font-display font-bold text-xl sm:text-2xl border border-outline-variant bg-white rounded-2xl outline-none focus:ring-2 focus:ring-secondary-container/20 focus:border-primary transition-all text-on-surface"
              />
            ))}
          </div>

          {error && (
            <p className="text-error font-body text-xs font-bold text-center mt-1 animate-pulse">{error}</p>
          )}

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full mt-2 font-bold cursor-pointer"
            disabled={isVerifying}
          >
            {isVerifying ? 'Verifying...' : 'Verify & Continue'}
          </Button>
        </form>

        <div className="text-center mt-8">
          <p className="font-body text-sm text-on-surface-variant font-semibold">
            Didn't receive the code?{' '}
            <button
              onClick={handleResend}
              type="button"
              disabled={isResending}
              className="text-primary font-bold hover:underline cursor-pointer disabled:opacity-50"
            >
              {isResending ? 'Sending...' : 'Resend Code'}
            </button>
          </p>
          <div className="mt-4">
            <Link
              to={signupRoute}
              className="font-body text-xs text-on-surface-variant hover:text-on-surface font-semibold underline"
            >
              Wrong email? Return to sign up
            </Link>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default OtpVerification;
