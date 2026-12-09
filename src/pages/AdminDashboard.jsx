import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Icons } from '../components/ui/Icons';
import { formatCurrency } from '../utils/format';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import ErrorState from '../components/ui/ErrorState';
import DashboardLayout from '../components/dashboard/DashboardLayout';
import AdminHomeTab from '../components/dashboard/admin/AdminHomeTab';
import AdminVendorsTab from '../components/dashboard/admin/AdminVendorsTab';
import AdminProductsTab from '../components/dashboard/admin/AdminProductsTab';
import AdminOrdersTab from '../components/dashboard/admin/AdminOrdersTab';
import AdminWalletsTab from '../components/dashboard/admin/AdminWalletsTab';
import AdminUsersTab from '../components/dashboard/admin/AdminUsersTab';
import AdminReportsTab from '../components/dashboard/admin/AdminReportsTab';
import AdminSettingsTab from '../components/dashboard/admin/AdminSettingsTab';
import AdminLogisticsTab from '../components/dashboard/admin/AdminLogisticsTab';
import useUIStore from '../stores/useUIStore';
import useAuthStore from '../stores/useAuthStore';
import useAdminStore from '../stores/useAdminStore';
import useLogisticsStore from '../stores/useLogisticsStore';

const ADMIN_BASE = '/dashboard/admin';
const TABS = [
  { id: 'home', label: 'Dashboard', slug: '', icon: Icons.Chart },
  { id: 'vendors', label: 'Vendors', slug: 'vendors', icon: Icons.Vendors },
  { id: 'products', label: 'Products', slug: 'products', icon: Icons.Package },
  { id: 'orders', label: 'Orders', slug: 'orders', icon: Icons.Truck },
  { id: 'wallets', label: 'Wallets', slug: 'wallets', icon: Icons.Wallet },
  { id: 'users', label: 'Users', slug: 'users', icon: Icons.Users },
  { id: 'reports', label: 'Reports', slug: 'reports', icon: Icons.FileText },
  { id: 'settings', label: 'Settings', slug: 'settings', icon: Icons.Settings },
  { id: 'logistics', label: 'Logistics', slug: 'logistics', icon: Icons.Navigation },
];

const getTabFromPath = (pathname) => {
  if (pathname === ADMIN_BASE || pathname === `${ADMIN_BASE}/`) return 'home';
  const prefix = `${ADMIN_BASE}/`;
  if (!pathname.startsWith(prefix)) return null;
  const slug = pathname.slice(prefix.length);
  return TABS.find((t) => t.slug === slug)?.id ?? null;
};

const getPathForTab = (tabId) => {
  const tab = TABS.find((t) => t.id === tabId);
  return tab ? (tab.slug ? `${ADMIN_BASE}/${tab.slug}` : ADMIN_BASE) : null;
};

const AdminDashboard = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const showToast = useUIStore((s) => s.showToast);
  const logoutAction = useAuthStore((s) => s.logout);

  const {
    vendors, products, categories, orders, transactions, users, kpiData,
    platformFees, signupBonus, farmerRewardsRate, gatewayMode,
    deliveryBaseFee, deliveryExpressFee,
    loading, error,
    fetchAll,
    approveVendor, suspendVendor, updateVendor,
    approveProduct, rejectProduct, removeProduct, updateProduct,
    addCategory, removeCategory,
    issueRefund, resolveDispute,
    setPlatformFees, setSignupBonus, setFarmerRewardsRate,
    setGatewayMode, setDeliveryBaseFee, setDeliveryExpressFee,
    updateUser, inviteUser, savePlatformConfig,
  } = useAdminStore();

  const {
    activeDeliveries, hubs, riders,
    loading: logisticsLoading, error: logisticsError,
    fetchLogisticsData,
    markDelivered, addHub, removeHub,
    addRider, updateRider, removeRider, assignRider,
  } = useLogisticsStore();

  // --- Modal State ---
  const [editingVendor, setEditingVendor] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [newCategory, setNewCategory] = useState('');
  const [trackingOrder, setTrackingOrder] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  // Bug 4 fix: invite email state (was hardcoded to operator@farmersmarketltd.com)
  const [inviteEmail, setInviteEmail] = useState('');
  const [showInviteModal, setShowInviteModal] = useState(false);

  // --- Sub-tab State ---
  const [settingsTab, setSettingsTab] = useState('general');
  const [reportsTab, setReportsTab] = useState('revenue');

  const activeTab = getTabFromPath(location.pathname);

  const currentPageTitle = {
    home: 'Console',
    vendors: 'Vendors Control',
    products: 'Catalog Quality',
    orders: 'Orders Logistics',
    wallets: 'Wallets & Fees',
    users: 'User Directory',
    reports: 'Financial Reports',
    settings: 'Configurations',
    logistics: 'Logistics Control',
  }[activeTab || 'home'];

  useDocumentTitle(currentPageTitle ? `Admin | ${currentPageTitle}` : 'Admin Dashboard');

  useEffect(() => {
    if (!activeTab) { navigate(ADMIN_BASE, { replace: true }); return; }
  }, [activeTab, navigate]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]); // fetchAll is a stable Zustand action reference

  // Fetch logistics data only when the logistics tab is active (lazy load)
  useEffect(() => {
    if (activeTab === 'logistics') {
      fetchLogisticsData();
    }
  }, [activeTab, fetchLogisticsData]);

  const handleTabChange = (tabId) => {
    const path = getPathForTab(tabId);
    if (path) navigate(path);
  };

  const handleLogout = async () => { await logoutAction(); navigate('/admin-login'); };

  const handleApproveVendor = async (id) => {
    const ok = await approveVendor(id);
    showToast(ok ? 'Vendor approved.' : 'Failed to approve vendor.', ok ? 'success' : 'error');
  };
  const handleSuspendVendor = async (id) => {
    const ok = await suspendVendor(id);
    showToast(ok ? 'Vendor suspended.' : 'Failed to suspend vendor.', ok ? 'warning' : 'error');
  };
  const handleSaveVendorInfo = async (e) => {
    e.preventDefault();
    const result = await updateVendor(editingVendor);
    setEditingVendor(null);
    showToast(result.ok ? 'Vendor info updated.' : result.error, result.ok ? 'success' : 'error');
  };
  const handleApproveProduct = async (id) => {
    const ok = await approveProduct(id);
    showToast(ok ? 'Product published to the marketplace.' : 'Failed to publish product.', ok ? 'success' : 'error');
  };
  const handleRejectProduct = async (id) => {
    const ok = await rejectProduct(id);
    showToast(ok ? 'Product rejected.' : 'Failed to reject product.', ok ? 'warning' : 'error');
  };
  const handleSaveProduct = async (e) => {
    e.preventDefault();
    const result = await updateProduct(editingProduct);
    setEditingProduct(null);
    showToast(result.ok ? 'Product updated.' : result.error, result.ok ? 'success' : 'error');
  };
  const handleRemoveProduct = async (id) => {
    const ok = await removeProduct(id);
    showToast(ok ? 'Product removed.' : 'Failed to remove product.', ok ? 'warning' : 'error');
  };
  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    // Bug 5 fix: must await — addCategory is async and the duplicate-check returns a bool
    const ok = await addCategory(newCategory.trim());
    if (!ok) { showToast('Category already exists.', 'error'); return; }
    setNewCategory('');
    showToast('Category added.');
  };
  // Bug 11 fix: removeCategory now returns true/false; show error toast on failure
  const handleRemoveCategory = async (cat) => {
    const ok = await removeCategory(cat);
    showToast(
      ok ? `Category "${cat}" deleted.` : `Failed to delete category "${cat}".`,
      ok ? 'warning' : 'error'
    );
  };
  const handleResolveDispute = async (id, outcome, notes) => {
    const ok = await resolveDispute(id, outcome, notes);
    showToast(ok ? `Dispute on ${id} resolved.` : 'Failed to resolve dispute.', ok ? 'success' : 'error');
  };
  const handleIssueRefund = async (orderId, amount, customerName) => {
    const ok = await issueRefund(orderId, amount);
    showToast(ok ? `Refund of ${formatCurrency(amount)} logged.` : 'Failed to issue refund.', ok ? 'success' : 'error');
  };
  const handleSaveUser = async (e) => {
    e.preventDefault();
    const result = await updateUser(editingUser);
    setEditingUser(null);
    showToast(result.ok ? 'User permissions updated.' : result.error, result.ok ? 'success' : 'error');
  };
  // Bug 4 fix: invite uses the inviteEmail state instead of a hardcoded address
  const handleInviteUser = async () => {
    if (!inviteEmail.trim()) {
      showToast('Please enter an email address to invite.', 'error');
      return;
    }
    showToast('Inviting operator...', 'info');
    const result = await inviteUser(inviteEmail.trim(), 'admin');
    if (result.ok) {
      showToast('Operator invited successfully.', 'success');
      setInviteEmail('');
      setShowInviteModal(false);
    } else {
      showToast(result.error || 'Failed to send invite.', 'error');
    }
  };

  const handleSaveSettings = async () => {
    showToast('Saving all configuration...', 'info');
    const result = await savePlatformConfig();
    showToast(result.ok ? 'All configuration updates saved.' : result.error, result.ok ? 'success' : 'error');
  };

  const handleSaveSignupBonus = async () => {
    showToast('Saving signup bonus...', 'info');
    const result = await savePlatformConfig();
    showToast(result.ok ? 'Signup bonus amount updated.' : result.error, result.ok ? 'success' : 'error');
  };

  const handleSaveFarmerRewardsRate = async () => {
    showToast('Saving reward rate...', 'info');
    const result = await savePlatformConfig();
    showToast(result.ok ? 'Farmer reward rate updated.' : result.error, result.ok ? 'success' : 'error');
  };

  // ── Logistics handlers ──────────────────────────────────────────────────
  const handleMarkDelivered = async (orderId) => {
    const result = await markDelivered(orderId);
    showToast(result.ok ? 'Order marked as delivered.' : result.error, result.ok ? 'success' : 'error');
  };

  const handleAddHub = async (hub) => {
    const result = await addHub(hub);
    showToast(result.ok ? `Hub "${hub.name}" added.` : result.error, result.ok ? 'success' : 'error');
  };

  const handleRemoveHub = async (name) => {
    const result = await removeHub(name);
    showToast(result.ok ? `Hub "${name}" removed.` : result.error, result.ok ? 'warning' : 'error');
  };

  const handleAddRider = async (rider) => {
    const result = await addRider(rider);
    showToast(result.ok ? `Rider "${rider.name}" added.` : result.error, result.ok ? 'success' : 'error');
  };

  const handleUpdateRider = async (rider) => {
    const result = await updateRider(rider);
    showToast(result.ok ? 'Rider updated.' : result.error, result.ok ? 'success' : 'error');
  };

  const handleRemoveRider = async (id) => {
    const result = await removeRider(id);
    showToast(result.ok ? 'Rider removed.' : result.error, result.ok ? 'warning' : 'error');
  };

  const handleAssignRider = async (riderId, orderId) => {
    const result = await assignRider(riderId, orderId);
    showToast(result.ok ? 'Rider assigned to order.' : result.error, result.ok ? 'success' : 'error');
  };

  const tabComponents = {
    home: <AdminHomeTab orders={orders} vendors={vendors} users={users} platformFees={platformFees} signupBonus={signupBonus} farmerRewardsRate={farmerRewardsRate} kpiData={kpiData} onNavigate={handleTabChange} loading={loading} error={error} onRetry={fetchAll} />,
    vendors: <AdminVendorsTab vendors={vendors} editingVendor={editingVendor} setEditingVendor={setEditingVendor} onApprove={handleApproveVendor} onSuspend={handleSuspendVendor} onSaveVendorInfo={handleSaveVendorInfo} loading={loading} error={error} onRetry={fetchAll} />,
    products: <AdminProductsTab products={products} categories={categories} newCategory={newCategory} setNewCategory={setNewCategory} editingProduct={editingProduct} setEditingProduct={setEditingProduct} onApproveProduct={handleApproveProduct} onRejectProduct={handleRejectProduct} onRemoveProduct={handleRemoveProduct} onAddCategory={handleAddCategory} onRemoveCategory={handleRemoveCategory} onSaveProduct={handleSaveProduct} loading={loading} error={error} onRetry={fetchAll} />,
    orders: <AdminOrdersTab orders={orders} trackingOrder={trackingOrder} setTrackingOrder={setTrackingOrder} onResolveDispute={handleResolveDispute} onIssueRefund={handleIssueRefund} loading={loading} fetchError={error} onRetry={fetchAll} />,
    wallets: <AdminWalletsTab transactions={transactions} signupBonus={signupBonus} setSignupBonus={setSignupBonus} farmerRewardsRate={farmerRewardsRate} setFarmerRewardsRate={setFarmerRewardsRate} onShowToast={showToast} onSaveSignupBonus={handleSaveSignupBonus} onSaveFarmerRewardsRate={handleSaveFarmerRewardsRate} loading={loading} error={error} onRetry={fetchAll} />,
    users: <AdminUsersTab users={users} editingUser={editingUser} setEditingUser={setEditingUser} onSaveUser={handleSaveUser} onShowToast={showToast} onInviteUser={handleInviteUser} inviteEmail={inviteEmail} setInviteEmail={setInviteEmail} showInviteModal={showInviteModal} setShowInviteModal={setShowInviteModal} loading={loading} error={error} onRetry={fetchAll} />,
    reports: <AdminReportsTab reportsTab={reportsTab} setReportsTab={setReportsTab} vendors={vendors} onShowToast={showToast} loading={loading} error={error} onRetry={fetchAll} />,
    settings: <AdminSettingsTab settingsTab={settingsTab} setSettingsTab={setSettingsTab} platformFees={platformFees} setPlatformFees={setPlatformFees} deliveryBaseFee={deliveryBaseFee} setDeliveryBaseFee={setDeliveryBaseFee} deliveryExpressFee={deliveryExpressFee} setDeliveryExpressFee={setDeliveryExpressFee} gatewayMode={gatewayMode} setGatewayMode={setGatewayMode} users={users} onShowToast={showToast} onSaveSettings={handleSaveSettings} error={error} />,
    logistics: <AdminLogisticsTab activeDeliveries={activeDeliveries} hubs={hubs} riders={riders} loading={logisticsLoading} error={logisticsError} onRetry={fetchLogisticsData} onMarkDelivered={handleMarkDelivered} onAddHub={handleAddHub} onRemoveHub={handleRemoveHub} onAddRider={handleAddRider} onUpdateRider={handleUpdateRider} onRemoveRider={handleRemoveRider} onAssignRider={handleAssignRider} />,
  };


  return (
    <DashboardLayout
      role="admin"
      activeTab={activeTab || 'home'}
      onTabChange={handleTabChange}
      onLogout={handleLogout}
      tabs={TABS}
      title={currentPageTitle}
      loading={loading}
      sidebarFooter="Admin Console"
      avatarInitials="AD"
      mobileNavId="admin-mobile-nav"
    >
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
    </DashboardLayout>
  );
};

export default AdminDashboard;
