import React, { useEffect, useState, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';

import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import Hero from './sections/Hero';
import HowItWorks from './sections/HowItWorks';
import Products from './sections/Products';
import Delivery from './sections/Delivery';
import Testimonials from './sections/Testimonials.jsx';
import CTA from './sections/CTA';

// Import UI elements for loaders and online/offline checks
import LoadingScreen from './components/ui/LoadingScreen';
import ToastNotification from './components/dashboard/ToastNotification';

// R1: Use the secure session utility instead of raw localStorage reads.
// Manually editing the JSON in DevTools will fail the signature check.
import { getSession } from './utils/session';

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
const NotFound = React.lazy(() => import('./pages/NotFound'));
const About = React.lazy(() => import('./pages/About'));
const Contact = React.lazy(() => import('./pages/Contact'));
const TermsOfService = React.lazy(() => import('./pages/TermsOfService'));
const PrivacyPolicy = React.lazy(() => import('./pages/PrivacyPolicy'));

// Lazy load named CustomerProvider
const CustomerProviderLazy = React.lazy(() =>
  import('./context/CustomerContext').then((module) => ({ default: module.CustomerProvider }))
);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

const AdminRoute = ({ children }) => {
  const session = getSession();
  if (!session.isAuthenticated) return <Navigate to="/admin-login" />;
  if (session.role !== 'admin') return <Unauthorised />;
  return children;
};

const VendorRoute = ({ children }) => {
  const session = getSession();
  if (!session.isAuthenticated) return <Navigate to="/vendor-login" />;
  if (session.role !== 'vendor') return <Unauthorised />;
  return children;
};

const CustomerRoute = ({ children }) => {
  const session = getSession();
  if (!session.isAuthenticated) return <Navigate to="/login" />;
  if (session.role !== 'customer') return <Unauthorised />;
  return children;
};

const LandingPage = () => (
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

function App() {
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const handleOnline = () => {
      setToast({ message: 'Your internet connection was restored.', variant: 'success' });
    };
    const handleOffline = () => {
      setToast({ message: 'You are currently offline. Checkouts and updates may fail.', variant: 'warning' });
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return (
    <Router>
      <ScrollToTop />
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<Login />} />
          <Route path="/vendor-login" element={<VendorLogin />} />
          <Route path="/admin-login" element={<AdminLogin />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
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
              <CustomerRoute>
                <CustomerProviderLazy>
                  <CustomerDashboard />
                </CustomerProviderLazy>
              </CustomerRoute>
            }
          />
          <Route
            path="/dashboard/vendor/*"
            element={
              <VendorRoute>
                <VendorDashboard />
              </VendorRoute>
            }
          />
          <Route
            path="/dashboard/admin/*"
            element={
              <AdminRoute>
                <AdminDashboard />
              </AdminRoute>
            }
          />
          <Route path="/unauthorised" element={<Unauthorised />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>

      {toast && (
        <ToastNotification
          message={toast.message}
          variant={toast.variant}
          onClose={() => setToast(null)}
        />
      )}
    </Router>
  );
}

export default App;
