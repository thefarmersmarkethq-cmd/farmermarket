import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Icons } from '../components/ui/Icons';
import { formatCurrency } from '../utils/format';
import { generateId } from '../utils/format';
import { clearSession } from '../utils/session';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { INITIAL_PAYMENTS } from '../data/mockData';
import BottomNav from '../components/dashboard/BottomNav';
import ToastNotification from '../components/dashboard/ToastNotification';
import AdminHomeTab from '../components/dashboard/admin/AdminHomeTab';
import AdminVendorsTab from '../components/dashboard/admin/AdminVendorsTab';
import AdminProductsTab from '../components/dashboard/admin/AdminProductsTab';
import AdminOrdersTab from '../components/dashboard/admin/AdminOrdersTab';
import AdminWalletsTab from '../components/dashboard/admin/AdminWalletsTab';
import AdminUsersTab from '../components/dashboard/admin/AdminUsersTab';
import AdminReportsTab from '../components/dashboard/admin/AdminReportsTab';
import AdminSettingsTab from '../components/dashboard/admin/AdminSettingsTab';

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
  const [showContent, setShowContent] = useState(true);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [toast, setToast] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // --- Data State ---
  const [vendors, setVendors] = useState([
    { id: 'VND-001', name: 'Baba G. Farms', location: 'Ogun State', productsCount: 12, rating: 4.8, status: 'Active', contact: 'baba@farm.ng', performance: 98 },
    { id: 'VND-002', name: 'Benue Growers Co.', location: 'Benue State', productsCount: 8, rating: 4.5, status: 'Pending Approval', contact: 'benue@growers.ng', performance: 92 },
    { id: 'VND-003', name: 'Kano Onion Traders', location: 'Kano State', productsCount: 15, rating: 4.2, status: 'Suspended', contact: 'kano@onions.ng', performance: 75 },
    { id: 'VND-004', name: 'Kogi Fisheries', location: 'Kogi State', productsCount: 6, rating: 4.9, status: 'Active', contact: 'kogi@fish.ng', performance: 99 },
  ]);
  const [products, setProducts] = useState([
    { id: 'rice', name: 'Local Rice', category: 'Grains', priceValue: 480, stock: 240, status: 'Approved', origin: 'Ogun State', vendor: 'Baba G. Farms', image: '/product_rice.png' },
    { id: 'tomatoes', name: 'Fresh Tomatoes', category: 'Vegetables', priceValue: 320, stock: 150, status: 'Pending Approval', origin: 'Kaduna State', vendor: 'Kaduna Farms', image: '/product_tomatoes.png' },
    { id: 'catfish', name: 'Catfish', category: 'Protein', priceValue: 1200, stock: 48, status: 'Approved', origin: 'Kogi State', vendor: 'Kogi Fisheries', image: '/product_catfish.png' },
    { id: 'yam', name: 'Sweet Yam', category: 'Tubers', priceValue: 280, stock: 0, status: 'Out of Stock', origin: 'Benue State', vendor: 'Benue Growers Co.', image: '/product_yam.png' },
  ]);
  const [categories, setCategories] = useState(['Grains', 'Vegetables', 'Protein', 'Tubers', 'Fruits', 'Oil']);
  const [orders, setOrders] = useState([
    { id: '#FC-0892', customer: 'Amara Adebayo', items: '5kg Rice + 3kg Tomatoes', totalValue: 4200, status: 'Delivered', date: 'Nov 12', deliveryHub: 'Lekki drop-off', paymentStatus: 'Paid', disputeStatus: 'None' },
    { id: '#FC-0901', customer: 'Chinedu Okeke', items: '10kg Yam + 2kg Catfish', totalValue: 8500, status: 'In Transit', date: 'Nov 18', deliveryHub: 'Lagos distribution hub', paymentStatus: 'Paid', disputeStatus: 'None' },
    { id: '#FC-0915', customer: 'Kemi Lawal', items: '20kg Local Rice', totalValue: 9600, status: 'Processing', date: 'Nov 22', deliveryHub: 'Ikeja hub', paymentStatus: 'Paid', disputeStatus: 'Open Dispute' },
  ]);
  const [transactions, setTransactions] = useState([
    { id: 'TRX-101', user: 'Amara Adebayo', type: 'Purchase', amount: -4200, date: 'Nov 12', status: 'Success' },
    { id: 'TRX-102', user: 'Chinedu Okeke', type: 'Purchase', amount: -8500, date: 'Nov 18', status: 'Success' },
    { id: 'TRX-103', user: 'Kemi Lawal', type: 'Purchase', amount: -9600, date: 'Nov 22', status: 'Success' },
    { id: 'TRX-104', user: 'Baba G. Farms', type: 'Payout', amount: 15000, date: 'Nov 15', status: 'Success' },
  ]);
  const [users, setUsers] = useState([
    { id: 'USR-001', name: 'Amara Adebayo', email: 'amara@example.com', role: 'customer', status: 'Active', permissions: 'Buy, Top-up' },
    { id: 'USR-002', name: 'Chinedu Okeke', email: 'chinedu@example.com', role: 'customer', status: 'Active', permissions: 'Buy, Top-up' },
    { id: 'USR-003', name: 'Sarah J.', email: 'sarah@farmersmarket.ng', role: 'admin', status: 'Active', permissions: 'Fulfillment Supervisor' },
    { id: 'USR-004', name: 'Adebayo O.', email: 'adebayo@farmersmarket.ng', role: 'admin', status: 'Active', permissions: 'Super Admin' },
  ]);

  // --- Config State ---
  const [platformFees, setPlatformFees] = useState(5);
  const [signupBonus, setSignupBonus] = useState(500);
  const [farmerRewardsRate, setFarmerRewardsRate] = useState(2);
  const [gatewayMode, setGatewayMode] = useState('Sandbox');
  const [deliveryBaseFee, setDeliveryBaseFee] = useState(850);
  const [deliveryExpressFee, setDeliveryExpressFee] = useState(1500);

  // --- Modal State ---
  const [editingVendor, setEditingVendor] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [newCategory, setNewCategory] = useState('');
  const [trackingOrder, setTrackingOrder] = useState(null);
  const [editingUser, setEditingUser] = useState(null);

  // --- Sub-tab State ---
  const [settingsTab, setSettingsTab] = useState('general');
  const [reportsTab, setReportsTab] = useState('revenue');

  const activeTab = getTabFromPath(location.pathname);

  // Memoized page title for Admin Dashboard
  const currentPageTitle = {
    home: 'Console',
    vendors: 'Vendors Control',
    products: 'Catalog Quality',
    orders: 'Orders Logistics',
    wallets: 'Wallets & Fees',
    users: 'User Directory',
    reports: 'Financial Reports',
    settings: 'Configurations',
  }[activeTab || 'home'];

  useDocumentTitle(currentPageTitle ? `Admin | ${currentPageTitle}` : 'Admin Dashboard');

  const showToast = (message, variant = 'success') => setToast({ message, variant });

  useEffect(() => {
    if (!activeTab) { navigate(ADMIN_BASE, { replace: true }); return; }
    setShowContent(false);
    setMobileMenuOpen(false);
    const t = setTimeout(() => setShowContent(true), 100);
    return () => clearTimeout(t);
  }, [activeTab, navigate]);

  const handleTabChange = (tabId) => {
    const path = getPathForTab(tabId);
    if (path) navigate(path);
  };

  const handleLogout = () => { clearSession(); navigate('/admin-login'); };

  // --- Handlers ---
  const handleApproveVendor = (id) => { setVendors((p) => p.map((v) => v.id === id ? { ...v, status: 'Active' } : v)); showToast(`Vendor ${id} approved.`); };
  const handleSuspendVendor = (id) => { setVendors((p) => p.map((v) => v.id === id ? { ...v, status: 'Suspended' } : v)); showToast(`Vendor ${id} suspended.`, 'warning'); };
  const handleSaveVendorInfo = (e) => { e.preventDefault(); setVendors((p) => p.map((v) => v.id === editingVendor.id ? editingVendor : v)); setEditingVendor(null); showToast('Vendor info updated.'); };
  const handleApproveProduct = (id) => { setProducts((p) => p.map((pr) => pr.id === id ? { ...pr, status: 'Approved' } : pr)); showToast('Product approved.'); };
  const handleRejectProduct = (id) => { setProducts((p) => p.map((pr) => pr.id === id ? { ...pr, status: 'Rejected' } : pr)); showToast('Product rejected.', 'warning'); };
  const handleSaveProduct = (e) => { e.preventDefault(); setProducts((p) => p.map((pr) => pr.id === editingProduct.id ? editingProduct : pr)); setEditingProduct(null); showToast('Product updated.'); };
  const handleRemoveProduct = (id) => { setProducts((p) => p.filter((pr) => pr.id !== id)); showToast('Product removed.', 'warning'); };
  const handleAddCategory = (e) => { e.preventDefault(); if (!newCategory.trim()) return; if (categories.includes(newCategory.trim())) { showToast('Category already exists.', 'error'); return; } setCategories((p) => [...p, newCategory.trim()]); setNewCategory(''); showToast('Category added.'); };
  const handleRemoveCategory = (cat) => { setCategories((p) => p.filter((c) => c !== cat)); showToast(`Category ${cat} deleted.`, 'warning'); };
  const handleResolveDispute = (id, outcome, notes) => {
    setOrders((p) => p.map((o) => {
      if (o.id === id) {
        let paymentStatus = o.paymentStatus;
        let status = o.status;
        if (outcome === 'refund') {
          paymentStatus = 'Refunded';
          status = 'Cancelled';
          setTransactions((prev) => [
            { id: generateId('TRX'), user: o.customer, type: 'Refund (Dispute)', amount: o.totalValue, date: 'Just now', status: 'Success' },
            ...prev
          ]);
        }
        return { ...o, disputeStatus: 'Resolved', paymentStatus, status, disputeResolutionNotes: notes };
      }
      return o;
    }));
    showToast(`Dispute on ${id} resolved: ${outcome === 'refund' ? 'Customer Refunded' : 'Vendor Paid'}.`);
  };
  const handleIssueRefund = (orderId, amount, customerName) => {
    setTransactions((p) => [{ id: generateId('TRX'), user: customerName, type: 'Refund', amount, date: 'Just now', status: 'Success' }, ...p]);
    setOrders((p) => p.map((o) => o.id === orderId ? { ...o, paymentStatus: 'Refunded', status: 'Cancelled' } : o));
    showToast(`Refund of ${formatCurrency(amount)} logged.`);
  };
  const handleSaveUser = (e) => { e.preventDefault(); setUsers((p) => p.map((u) => u.id === editingUser.id ? editingUser : u)); setEditingUser(null); showToast('User permissions updated.'); };

  return (
    <div className="bg-background min-h-screen pb-20 md:pb-0">

      {/* Desktop Sidebar */}
      <aside className={`fixed left-0 top-0 h-screen bg-primary pt-8 hidden md:flex flex-col z-50 transition-all duration-300 ease-in-out border-r border-white/5 shadow-level-1 ${isCollapsed ? 'w-20' : 'w-64'}`}>
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="absolute -right-3 top-10 w-6 h-6 rounded-full bg-secondary-container text-primary flex items-center justify-center shadow-md border border-white/10 active:scale-90 transition-all cursor-pointer z-50"
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!isCollapsed}
        >
          <svg className={`w-4 h-4 transition-transform duration-300 ${isCollapsed ? '' : 'rotate-180'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polyline points="9 18 15 12 9 6"></polyline></svg>
        </button>

        <div className={`px-6 mb-12 flex flex-col overflow-hidden transition-all duration-300 ${isCollapsed ? 'items-center' : ''}`}>
          <div className="flex items-center gap-1">
            <div className="w-8 h-8 rounded-lg bg-secondary-container flex-shrink-0 flex items-center justify-center text-primary font-display font-bold text-lg shadow-sm">F</div>
            <div className={`transition-all duration-300 overflow-hidden ${isCollapsed ? 'w-0 opacity-0' : 'w-auto opacity-100'}`}>
              <span className="font-display font-bold text-white text-xl tracking-tighter ml-1">Farmers</span>
              <span className="font-display font-bold text-secondary-container text-xl tracking-tighter ml-1">Market</span>
            </div>
          </div>
          <p className={`font-body text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] mt-2 whitespace-nowrap transition-all duration-300 ${isCollapsed ? 'opacity-0' : 'opacity-100'}`}>
            Admin Console
          </p>
        </div>

        <nav className="flex-1 px-3 flex flex-col gap-2 overflow-y-auto no-scrollbar">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => handleTabChange(tab.id)}
                title={isCollapsed ? tab.label : ''}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center rounded-2xl font-body text-sm font-bold transition-all duration-200 text-left outline-none group relative overflow-hidden cursor-pointer ${isCollapsed ? 'justify-center py-4 px-0' : 'px-4 py-3.5 gap-4'} ${isActive ? 'bg-secondary-container text-primary shadow-lg shadow-secondary-container/10' : 'text-white/50 hover:bg-white/5 hover:text-white'}`}
              >
                <div className={`transition-colors flex-shrink-0 ${isActive ? 'text-primary' : 'text-white/30 group-hover:text-secondary-container'}`}>
                  <tab.icon />
                </div>
                <span className={`transition-all duration-300 whitespace-nowrap ${isCollapsed ? 'w-0 opacity-0 overflow-hidden' : 'w-auto opacity-100'}`}>{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className={`px-4 pb-8 mt-auto pt-8 border-t border-white/5 transition-all duration-300 overflow-hidden ${isCollapsed ? 'items-center' : ''}`}>
          <button
            onClick={handleLogout}
            className={`w-full flex items-center rounded-2xl font-body text-sm font-bold text-white/40 hover:text-error hover:bg-error/5 transition-all duration-200 outline-none cursor-pointer group ${isCollapsed ? 'justify-center py-4 px-0' : 'px-4 py-3.5 gap-4'}`}
          >
            <div className="text-white/20 group-hover:text-error transition-colors flex-shrink-0">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                <polyline points="16 17 21 12 16 7"></polyline>
                <line x1="21" y1="12" x2="9" y2="12"></line>
              </svg>
            </div>
            <span className={`transition-all duration-300 whitespace-nowrap ${isCollapsed ? 'w-0 opacity-0 overflow-hidden' : 'w-auto opacity-100'}`}>Log Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[60] md:hidden">
          <div className="absolute inset-0 bg-black/60 transition-opacity" onClick={() => setMobileMenuOpen(false)}></div>
          <div id="admin-mobile-nav" className="absolute top-0 left-0 bottom-0 w-[75%] max-w-xs bg-primary p-8 flex flex-col animate-in slide-in-from-left duration-300 shadow-2xl">
            <div className="flex justify-between items-center mb-12">
              <span className="font-display font-bold text-white text-xl tracking-tight">Ops Center</span>
              <button className="text-white/40 p-2 cursor-pointer" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu">
                <Icons.X />
              </button>
            </div>
            <nav className="flex flex-col gap-6 overflow-y-auto no-scrollbar">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => handleTabChange(tab.id)}
                  aria-current={activeTab === tab.id ? 'page' : undefined}
                  className={`flex items-center gap-4 font-body text-lg font-bold transition-colors text-left cursor-pointer ${activeTab === tab.id ? 'text-secondary-container' : 'text-white/60 hover:text-white'}`}
                >
                  <tab.icon /> {tab.label}
                </button>
              ))}
            </nav>
            <div className="mt-auto pt-8 border-t border-white/5">
              <button onClick={handleLogout} className="flex items-center gap-4 font-body text-lg font-bold text-white/40 hover:text-error transition-colors cursor-pointer text-left w-full">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Navbar */}
        <header className={`h-16 bg-primary border-b border-white/10 px-6 flex items-center justify-between sticky top-0 z-30 transition-all duration-300 shadow-sm ${isCollapsed ? 'ml-0 md:ml-20' : 'ml-0 md:ml-64'}`}>
          <div className="flex items-center gap-4 relative z-10">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden text-white p-1 -ml-2 outline-none cursor-pointer"
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              aria-controls="admin-mobile-nav"
            >
              <Icons.Menu />
            </button>
            <h1 className="font-display font-bold text-xl text-white hidden md:block tracking-tight">
              {TABS.find((t) => t.id === activeTab)?.label || 'Console'}
            </h1>
          </div>
          <div className="md:hidden flex items-center justify-center flex-1">
            <span className="font-display font-bold text-white text-xl tracking-tighter">Farmers</span>
            <span className="font-display font-bold text-secondary-container text-xl tracking-tighter ml-1">Market</span>
          </div>
          <div className="flex items-center gap-2 md:gap-4 relative z-10">
            <div className="w-8 h-8 rounded-full bg-secondary-container text-primary flex items-center justify-center font-display font-bold text-[10px] shadow-sm">OP</div>
          </div>
        </header>

        <main className={`flex-1 transition-all duration-300 ${isCollapsed ? 'ml-0 md:ml-20' : 'ml-0 md:ml-64'} px-4 py-8 md:px-8 max-w-container-max mx-auto`}>
          <div className={`transition-opacity duration-150 ${showContent ? 'opacity-100' : 'opacity-0'}`}>
            {activeTab === 'home' && (
              <AdminHomeTab orders={orders} vendors={vendors} users={users} platformFees={platformFees} signupBonus={signupBonus} farmerRewardsRate={farmerRewardsRate} onNavigate={handleTabChange} />
            )}
            {activeTab === 'vendors' && (
              <AdminVendorsTab vendors={vendors} editingVendor={editingVendor} setEditingVendor={setEditingVendor} onApprove={handleApproveVendor} onSuspend={handleSuspendVendor} onSaveVendorInfo={handleSaveVendorInfo} />
            )}
            {activeTab === 'products' && (
              <AdminProductsTab products={products} categories={categories} newCategory={newCategory} setNewCategory={setNewCategory} editingProduct={editingProduct} setEditingProduct={setEditingProduct} onApproveProduct={handleApproveProduct} onRejectProduct={handleRejectProduct} onRemoveProduct={handleRemoveProduct} onAddCategory={handleAddCategory} onRemoveCategory={handleRemoveCategory} onSaveProduct={handleSaveProduct} />
            )}
            {activeTab === 'orders' && (
              <AdminOrdersTab orders={orders} trackingOrder={trackingOrder} setTrackingOrder={setTrackingOrder} onResolveDispute={handleResolveDispute} onIssueRefund={handleIssueRefund} />
            )}
            {activeTab === 'wallets' && (
              <AdminWalletsTab transactions={transactions} signupBonus={signupBonus} setSignupBonus={setSignupBonus} farmerRewardsRate={farmerRewardsRate} setFarmerRewardsRate={setFarmerRewardsRate} onShowToast={showToast} />
            )}
            {activeTab === 'users' && (
              <AdminUsersTab users={users} editingUser={editingUser} setEditingUser={setEditingUser} onSaveUser={handleSaveUser} onShowToast={showToast} />
            )}
            {activeTab === 'reports' && (
              <AdminReportsTab reportsTab={reportsTab} setReportsTab={setReportsTab} vendors={vendors} onShowToast={showToast} />
            )}
            {activeTab === 'settings' && (
              <AdminSettingsTab settingsTab={settingsTab} setSettingsTab={setSettingsTab} platformFees={platformFees} setPlatformFees={setPlatformFees} deliveryBaseFee={deliveryBaseFee} setDeliveryBaseFee={setDeliveryBaseFee} deliveryExpressFee={deliveryExpressFee} setDeliveryExpressFee={setDeliveryExpressFee} gatewayMode={gatewayMode} setGatewayMode={setGatewayMode} users={users} onShowToast={showToast} />
            )}
          </div>
        </main>
      </div>

      <BottomNav activeTab={activeTab || 'home'} onChangeTab={handleTabChange} role="admin" />
      {toast && <ToastNotification message={toast.message} variant={toast.variant} onClose={() => setToast(null)} />}
    </div>
  );
};

export default AdminDashboard;