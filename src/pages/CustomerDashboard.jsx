import React, { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import DashboardLayout from '../components/dashboard/DashboardLayout';
import CartDrawer from '../components/dashboard/CartDrawer';
import ProductDetailsModal from '../components/dashboard/ProductDetailsModal';
import HomeTab from '../components/dashboard/HomeTab';
import BrowseTab from '../components/dashboard/BrowseTab';
import OrdersTab from '../components/dashboard/OrdersTab';
import WalletTab from '../components/dashboard/WalletTab';
import WishlistTab from '../components/dashboard/WishlistTab';
import AccountTab from '../components/dashboard/AccountTab';
import useProductStore from '../stores/useProductStore';
import useOrderStore from '../stores/useOrderStore';
import useWalletStore from '../stores/useWalletStore';
import useUIStore from '../stores/useUIStore';
import useAuthStore from '../stores/useAuthStore';
import useCartStore from '../stores/useCartStore';
import { Icons } from '../components/ui/Icons';

const CUSTOMER_DASHBOARD_BASE = '/dashboard/customer';
const TABS = [
  { id: 'home', label: 'Home', slug: '', icon: Icons.Chart },
  { id: 'browse', label: 'Marketplace', slug: 'browse', icon: Icons.Store },
  { id: 'orders', label: 'My Orders', slug: 'orders', icon: Icons.Truck },
  { id: 'wallet', label: 'Wallet', slug: 'wallet', icon: Icons.Wallet },
  { id: 'wishlist', label: 'Saved Items', slug: 'wishlist', icon: Icons.Heart },
  { id: 'account', label: 'Settings', slug: 'account', icon: Icons.Settings },
];

const getTabFromPath = (pathname) => {
  if (pathname === CUSTOMER_DASHBOARD_BASE || pathname === `${CUSTOMER_DASHBOARD_BASE}/`) return 'home';
  const prefix = `${CUSTOMER_DASHBOARD_BASE}/`;
  if (!pathname.startsWith(prefix)) return null;
  const slug = pathname.slice(prefix.length);
  if (slug === 'savings') return 'wallet';
  return TABS.find((t) => t.slug === slug)?.id ?? null;
};

const getPathForTab = (tabId) => {
  const tab = TABS.find((t) => t.id === tabId);
  return tab ? (tab.slug ? `${CUSTOMER_DASHBOARD_BASE}/${tab.slug}` : CUSTOMER_DASHBOARD_BASE) : null;
};

const CustomerDashboard = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const fetchProducts = useProductStore((s) => s.fetchProducts);
  const fetchCustomerOrders = useOrderStore((s) => s.fetchCustomerOrders);
  const fetchWalletData = useWalletStore((s) => s.fetchWalletData);
  const setLoading = useUIStore((s) => s.setLoading);
  const loading = useUIStore((s) => s.loading);
  const logoutAction = useAuthStore((s) => s.logout);

  const activeTab = getTabFromPath(location.pathname);

  const currentPageTitle = {
    home: 'Home',
    browse: 'Marketplace',
    orders: 'My Orders',
    wallet: 'Market Wallet',
    wishlist: 'Saved Items',
    account: 'Settings',
  }[activeTab || 'home'];

  // Fetch customer data on mount
  useEffect(() => {
    useCartStore.getState().restoreCheckout();
    setLoading(true);
    Promise.all([
      fetchProducts(),
      fetchCustomerOrders(),
      fetchWalletData(),
    ]).finally(() => setLoading(false));
  }, [fetchProducts, fetchCustomerOrders, fetchWalletData, setLoading]);

  // Handle tab changes via URL
  useEffect(() => {
    if (location.pathname === `${CUSTOMER_DASHBOARD_BASE}/savings`) {
      navigate(`${CUSTOMER_DASHBOARD_BASE}/wallet#savings`, { replace: true });
      return;
    }
    if (!activeTab) {
      navigate(CUSTOMER_DASHBOARD_BASE, { replace: true });
      return;
    }
  }, [activeTab, navigate, location.pathname]);

  const handleTabChange = (tabId) => {
    const path = getPathForTab(tabId);
    if (!path || path === location.pathname) return;
    navigate(path);
  };

  const handleLogout = async () => {
    await logoutAction();
    navigate('/login');
  };

  const tabComponents = {
    home: <HomeTab onNavigate={handleTabChange} />,
    browse: <BrowseTab onNavigate={handleTabChange} />,
    orders: <OrdersTab onNavigate={handleTabChange} />,
    wallet: <WalletTab />,
    wishlist: <WishlistTab onNavigate={handleTabChange} />,
    account: <AccountTab />,
  };

  return (
    <>
      <DashboardLayout
        role="customer"
        activeTab={activeTab || 'home'}
        onTabChange={handleTabChange}
        onLogout={handleLogout}
        tabs={TABS}
        title={currentPageTitle}
        loading={loading}
        sidebarFooter="Customer Panel"
        avatarInitials="CU"
        mobileNavId="customer-mobile-nav"
      >
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab || 'home'}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.15 }}
          >
            {tabComponents[activeTab] || tabComponents.home}
          </motion.div>
        </AnimatePresence>
      </DashboardLayout>

      <CartDrawer />
      <ProductDetailsModal />
    </>
  );
};

export default CustomerDashboard;
