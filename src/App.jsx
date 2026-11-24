import React, { useEffect, useState, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';

import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import Hero from './sections/Hero';
import HowItWorks from './sections/HowItWorks';
import Products from './sections/Products';
import Delivery from './sections/Delivery';
import Testimonials from './sections/Testimonials.jsx';
import CTA from './sections/CTA';

// Import UI elements for loaders
import LoadingScreen from './components/ui/LoadingScreen';
import ToastPortal from './components/ui/ToastPortal';

import useUIStore from './stores/useUIStore';
import useAuthStore from './stores/useAuthStore';
import { usePageMeta } from './hooks/usePageMeta';
import { processQueue } from './utils/offlineQueue';

// Lazy load secondary routes & pages to split chunks
const CustomerDashboard = React.lazy(() => import('./pages/CustomerDashboard'));
const VendorDashboard = React.lazy(() => import('./pages/VendorDashboard'));
const AdminDashboard = React.lazy(() => import('./pages/AdminDashboard'));
const Login = React.lazy(() => import('./pages/Login'));
const VendorLogin = React.lazy(() => import('./pages/VendorLogin'));
const AdminLogin = React.lazy(() => import('./pages/AdminLogin'));
const Signup = React.lazy(() => import('./pages/Signup'));
const Unauthorised = React.lazy(() => import('./pages/Unauthorised'));
const ForgotPassword = React.lazy(() => import('./pages/ForgotPassword'));
const OtpVerification = React.lazy(() => import('./pages/OtpVerification'));
const ResetPassword = React.lazy(() => import('./pages/ResetPassword'));
const NotFound = React.lazy(() => import('./pages/NotFound'));
const About = React.lazy(() => import('./pages/About'));
const Contact = React.lazy(() => import('./pages/Contact'));
const TermsOfService = React.lazy(() => import('./pages/TermsOfService'));
const PrivacyPolicy = React.lazy(() => import('./pages/PrivacyPolicy'));
const LogistLogin = React.lazy(() => import('./pages/LogistLogin'));
const RiderLogin = React.lazy(() => import('./pages/RiderLogin'));
const RiderSignup = React.lazy(() => import('./pages/RiderSignup'));
const LogistSignup = React.lazy(() => import('./pages/LogistSignup'));
const LogistForgotPassword = React.lazy(() => import('./pages/LogistForgotPassword'));
const LogistResetPassword = React.lazy(() => import('./pages/LogistResetPassword'));
const LogistDashboard = React.lazy(() => import('./pages/LogistDashboard'));
const RiderDashboard = React.lazy(() => import('./pages/RiderDashboard'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

/**
 * AuthGuard — Server-validated route guard
 *
 * Unlike the previous guards that only checked localStorage (client-side FNV hash),
 * this guard calls GET /auth/me on mount to validate the session against the backend.
 *
 * While validation is in progress, shows a loading spinner.
 * On 401/validation failure, redirects to the appropriate login page.
 */
export const AuthGuard = ({ children, requiredRole, loginPath }) => {
  usePageMeta({ title: 'Private Dashboard', noindex: true });
  const { isAuthenticated, role, isAuthLoading, offline } = useAuthStore();

  if (isAuthLoading) {
    return <LoadingScreen />;
  }

  if (!isAuthenticated || (offline && requiredRole !== 'customer')) {
    return <Navigate to={loginPath} replace />;
  }

  if (requiredRole) {
    const isAllowed = Array.isArray(requiredRole)
      ? requiredRole.includes(role)
      : role === requiredRole;
    if (!isAllowed) {
      return <Unauthorised />;
    }
  }

  return children;
};

const LandingPage = () => {
  usePageMeta({
    title: 'Fresh Food Direct From Nigerian Farms',
    description:
      'Buy fresh Nigerian farm produce at fair prices, on your terms. Farmers Market delivers direct from 500+ farms to your doorstep nationwide — no middlemen, no subscriptions.',
  });

  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <HowItWorks />
        <Products />
        <Delivery />
        <Testimonials />
        <CTA />
      </main>
      <Footer />
    </>
  );
};

/** Listen for auth:expired events and redirect to login */
function AuthExpiredHandler() {
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => {
    const handler = () => {
      const path = location.pathname;
      if (path.includes('/farmer/dashboard')) navigate('/farmer/login', { replace: true });
      else if (path.includes('/dashboard/admin')) navigate('/admin-login', { replace: true });
      else if (path.includes('/dashboard/rider')) navigate('/rider-login', { replace: true });
      else if (path.includes('/dashboard/logist')) navigate('/logist-login', { replace: true });
      else navigate('/login', { replace: true });
    };
    window.addEventListener('auth:expired', handler);
    return () => window.removeEventListener('auth:expired', handler);
  }, [navigate, location.pathname]);
  return null;
}

function App() {
  const showToast = useUIStore((s) => s.showToast);
  const checkAuth = useAuthStore((s) => s.checkAuth);
  const [authReady, setAuthReady] = useState(false);

  // On mount: validate session server-side via GET /auth/me
  useEffect(() => {
    checkAuth().finally(() => setAuthReady(true));
  }, [checkAuth]);

  // Online/offline detection toasts
  useEffect(() => {
    const handleOnline = () => {
      showToast('Your internet connection was restored.', 'success');
      // Replay any API calls queued while offline
      processQueue();
    };
    const handleOffline = () => {
      showToast('You are currently offline. Checkouts and updates may fail.', 'warning');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [showToast]);

  // Don't render routes until auth check is complete
  if (!authReady) {
    return <LoadingScreen />;
  }

  return (
    <Router>
      <ScrollToTop />
      <AuthExpiredHandler />
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/farmer/login" element={<VendorLogin />} />
          <Route path="/farmer/signup" element={<Signup farmerPortal />} />
          <Route path="/vendor-login" element={<Navigate to="/farmer/login" replace />} />
          <Route path="/dashboard/vendor/*" element={<Navigate to="/farmer/dashboard" replace />} />
          <Route path="/admin-login" element={<AdminLogin />} />
          <Route path="/logist-login" element={<LogistLogin />} />
          <Route path="/rider-login" element={<RiderLogin />} />
          <Route path="/rider-signup" element={<RiderSignup />} />
          <Route path="/logist-signup" element={<LogistSignup />} />
          <Route path="/logist-forgot-password" element={<LogistForgotPassword />} />
          <Route path="/logist-reset-password" element={<LogistResetPassword />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/otp-verification" element={<OtpVerification />} />
          <Route
            path="/about"
            element={
              <>
                <Navbar />
                <About />
                <Footer />
              </>
            }
          />
          <Route
            path="/contact"
            element={
              <>
                <Navbar />
                <Contact />
                <Footer />
              </>
            }
          />
          <Route
            path="/terms"
            element={
              <>
                <Navbar />
                <TermsOfService />
                <Footer />
              </>
            }
          />
          <Route
            path="/privacy"
            element={
              <>
                <Navbar />
                <PrivacyPolicy />
                <Footer />
              </>
            }
          />
          <Route
            path="/dashboard/customer/*"
            element={
              <AuthGuard requiredRole="customer" loginPath="/login">
                <CustomerDashboard />
              </AuthGuard>
            }
          />
          <Route
            path="/farmer/dashboard/*"
            element={
              <AuthGuard requiredRole="vendor" loginPath="/farmer/login">
                <VendorDashboard />
              </AuthGuard>
            }
          />
          <Route
            path="/dashboard/admin/*"
            element={
              <AuthGuard requiredRole="admin" loginPath="/admin-login">
                <AdminDashboard />
              </AuthGuard>
            }
          />
          <Route
            path="/dashboard/logist/*"
            element={
              <AuthGuard requiredRole="logist" loginPath="/logist-login">
                <LogistDashboard />
              </AuthGuard>
            }
          />
          <Route
            path="/dashboard/rider/*"
            element={
              <AuthGuard requiredRole={['logist', 'rider']} loginPath="/rider-login">
                <RiderDashboard />
              </AuthGuard>
            }
          />
          <Route path="/pricing" element={<Navigate to="/#pricing" replace />} />
          <Route path="/browse" element={<Navigate to="/dashboard/customer/browse" replace />} />
          <Route path="/marketplace" element={<Navigate to="/dashboard/customer/browse" replace />} />
          <Route path="/orders" element={<Navigate to="/dashboard/customer/orders" replace />} />
          <Route path="/wallet" element={<Navigate to="/dashboard/customer/wallet" replace />} />
          <Route path="/dashboard/wallet" element={<Navigate to="/dashboard/customer/wallet" replace />} />
          <Route path="/track" element={<Navigate to="/dashboard/customer/orders" replace />} />
          <Route path="/tracking" element={<Navigate to="/dashboard/customer/orders" replace />} />
          <Route path="/help" element={<Navigate to="/contact" replace />} />
          <Route path="/faq" element={<Navigate to="/about" replace />} />
          <Route path="/vendor" element={<Navigate to="/farmer/login" replace />} />
          <Route path="/admin" element={<Navigate to="/admin-login" replace />} />
          <Route path="/logistics" element={<Navigate to="/logist-login" replace />} />
          <Route path="/dispatch" element={<Navigate to="/logist-login" replace />} />
          <Route path="/rider" element={<Navigate to="/rider-login" replace />} />
          <Route path="/unauthorised" element={<Unauthorised />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>

      {/* Single Toast Portal for the entire app */}
      <ToastPortal />
    </Router>
  );
}

export default App;
