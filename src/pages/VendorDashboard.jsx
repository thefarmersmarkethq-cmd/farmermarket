import { usePageMeta } from '../hooks/usePageMeta';
import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import DashboardLayout from '../components/dashboard/DashboardLayout';
import ProductFormModal from '../components/dashboard/ProductFormModal';
import VendorHomeTab from '../components/dashboard/VendorHomeTab';
import VendorCatalogTab from '../components/dashboard/VendorCatalogTab';
import VendorOpsTab from '../components/dashboard/VendorOpsTab';
import VendorEarningsTab from '../components/dashboard/VendorEarningsTab';
import VendorSettingsTab from '../components/dashboard/VendorSettingsTab';
import { Icons } from '../components/ui/Icons';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useVendorOrdersWebSocket } from '../hooks/useWebSocket';
import ErrorState from '../components/ui/ErrorState';
import useUIStore from '../stores/useUIStore';
import useAuthStore from '../stores/useAuthStore';
import useVendorStore from '../stores/useVendorStore';


const VENDOR_DASHBOARD_BASE = '/farmer/dashboard';
const TABS = [
  { id: 'home', label: 'Dashboard', slug: '', icon: Icons.Chart },
  { id: 'catalog', label: 'Catalog', slug: 'catalog', icon: Icons.Package },
  { id: 'ops', label: 'Operations', slug: 'ops', icon: Icons.Truck },
  { id: 'earnings', label: 'Earnings', slug: 'earnings', icon: Icons.Earnings },
  { id: 'settings', label: 'Settings', slug: 'settings', icon: Icons.Settings },
];

const getTabFromPath = (pathname) => {
  if (pathname === VENDOR_DASHBOARD_BASE || pathname === `${VENDOR_DASHBOARD_BASE}/`) return 'home';
  const prefix = `${VENDOR_DASHBOARD_BASE}/`;
  if (!pathname.startsWith(prefix)) return null;
  const slug = pathname.slice(prefix.length);
  return TABS.find((tab) => tab.slug === slug)?.id ?? null;
};

const getPathForTab = (tabId) => {
  const tab = TABS.find((item) => item.id === tabId);
  return tab ? (tab.slug ? `${VENDOR_DASHBOARD_BASE}/${tab.slug}` : VENDOR_DASHBOARD_BASE) : null;
};

const formatCurrency = (amount) => `₦${amount.toLocaleString()}`;

const VendorDashboard = () => {
  usePageMeta({ title: 'Farmer Portal', noindex: true });
  const location = useLocation();
  const navigate = useNavigate();
  const showToast = useUIStore((s) => s.showToast);
  const logoutAction = useAuthStore((s) => s.logout);

  const {
    products, orders, vendorProfile, earningsSummary, payoutHistory, vendorSettings,
    loading, error,
    fetchAll,
    addProduct, updateProduct, deleteProduct,
    acceptOrder, rejectOrder, fulfillOrder,
    requestPayout, saveSettings,
  } = useVendorStore();

  // Modals
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);

  const activeTab = getTabFromPath(location.pathname);

  const currentPageTitle = {
    home: 'Overview',
    catalog: 'My Catalog',
    ops: 'Fulfillment',
    earnings: 'Earnings',
    settings: 'Farm Settings',
  }[activeTab || 'home'];

  useDocumentTitle(currentPageTitle ? `Vendor | ${currentPageTitle}` : 'Vendor Dashboard');

  useEffect(() => {
    if (!activeTab) { navigate(VENDOR_DASHBOARD_BASE, { replace: true }); return; }
  }, [activeTab, navigate]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]); // fetchAll is a stable Zustand action reference

  // Real-time sale alert listener
  useVendorOrdersWebSocket({
    onMessage: (msg) => {
      const isAlert =
        msg?.event === 'vendor_alert' ||
        msg?.type === 'vendor_alert' ||
        msg?.message?.toLowerCase().includes('sale');
      if (isAlert) {
        showToast('New order placed for your products!', 'success');
        fetchAll();
      }
    },
  });

  const handleTabChange = (tabId) => {
    const nextPath = getPathForTab(tabId);
    if (nextPath) navigate(nextPath);
  };

  const handleLogout = async () => { await logoutAction(); navigate('/farmer/login'); };

  const handleProductSubmit = async (product) => {
    const result = product.id
      ? await updateProduct(product)
      : await addProduct(product);
    if (result.ok) {
      showToast(`${result.name} submitted for super admin review.`, 'success');
    } else {
      showToast(result.error, 'error');
    }
  };

  const handleDeleteProduct = async (productId) => {
    const result = await deleteProduct(productId);
    showToast(result.ok ? 'Product removed from catalog.' : result.error, result.ok ? 'warning' : 'error');
  };

  const handleAcceptOrder = async (order) => {
    const result = await acceptOrder(order);
    showToast(result.ok ? `Order ${order.id} accepted. Dispatched to hub.` : result.error, result.ok ? 'success' : 'error');
  };

  const handleRejectOrder = async (order) => {
    const result = await rejectOrder(order);
    showToast(result.ok ? `Order ${order.id} rejected. Total refunded to customer.` : result.error, result.ok ? 'warning' : 'error');
  };

  const handleFulfillOrder = async (order) => {
    const result = await fulfillOrder(order);
    showToast(result.ok ? `Order ${order.id} marked as Delivered!` : result.error, result.ok ? 'success' : 'error');
  };

  const handleRequestPayout = async () => {
    const result = await requestPayout();
    showToast(result.ok ? 'Payout request submitted. Check the updated transaction status.' : result.error, result.ok ? 'success' : 'error');
  };

  const handleSaveSettings = async (settings) => {
    const result = await saveSettings(settings);
    showToast(
      result.ok ? 'Farm profile settings and payout configurations updated.' : result.error,
      result.ok ? 'success' : 'error'
    );
  };

  const mainPaddingBottom = 'pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-8';

  const tabComponents = {
    home: <VendorHomeTab products={products} orders={orders} formatCurrency={formatCurrency} handleTabChange={handleTabChange} earningsSummary={earningsSummary} loading={loading} error={error} onRetry={fetchAll} />,
    catalog: <VendorCatalogTab products={products} formatCurrency={formatCurrency} onCreateProductClick={() => { setEditingProduct(null); setIsFormOpen(true); }} onEditProductClick={(prod) => { setEditingProduct(prod); setIsFormOpen(true); }} onDeleteProductClick={handleDeleteProduct} loading={loading} error={error} onRetry={fetchAll} />,
    ops: <VendorOpsTab orders={orders} formatCurrency={formatCurrency} onAcceptOrder={handleAcceptOrder} onRejectOrder={handleRejectOrder} onFulfillOrder={handleFulfillOrder} loading={loading} error={error} onRetry={fetchAll} />,
    earnings: <VendorEarningsTab earningsSummary={earningsSummary} payoutHistory={payoutHistory} formatCurrency={formatCurrency} onRequestPayout={handleRequestPayout} loading={loading} error={error} onRetry={fetchAll} />,
    settings: <VendorSettingsTab vendorProfile={vendorSettings.vendorProfile} businessInfo={vendorSettings.businessInfo} bankDetails={vendorSettings.bankDetails} onSaveSettings={handleSaveSettings} showToast={showToast} error={error} />,
  };

  return (
    <>
      <DashboardLayout
        role="vendor"
        activeTab={activeTab || 'home'}
        onTabChange={handleTabChange}
        onLogout={handleLogout}
        tabs={TABS}
        title={currentPageTitle}
        loading={loading}
        sidebarFooter="Vendor Operations"
        avatarInitials="VP"
        mobileNavId="vendor-mobile-nav"
      >
        <div className={mainPaddingBottom}>
          {error ? (
            <ErrorState variant="server" message={error} onRetry={fetchAll} />
          ) : (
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
          )}
        </div>
      </DashboardLayout>

      <ProductFormModal
        isOpen={isFormOpen}
        onClose={() => { setIsFormOpen(false); setEditingProduct(null); }}
        product={editingProduct}
        onSubmit={handleProductSubmit}
      />
    </>
  );
};

export default VendorDashboard;
