/**
 * DashboardLayout — Shared layout for Admin, Vendor, and Customer dashboards.
 *
 * Extracts the duplicated sidebar / navbar / mobile drawer / toast pattern from:
 * - AdminDashboard (lines 264–425)
 * - VendorDashboard (lines 311–501)
 * - CustomerDashboard (lines 40–74) — uses Sidebar + DashNavbar separately
 *
 * Props:
 *   role          - 'admin' | 'vendor' | 'customer'
 *   activeTab     - current tab id
 *   onTabChange   - fn(tabId) to navigate
 *   onLogout      - fn()
 *   tabs          - array of { id, label, slug, icon }
 *   title         - current page title string
 *   loading       - boolean (shows spinner while true)
 *   children      - rendered in <main> area
 *   sidebarFooter - optional string for the subtitle under brand ("Admin Console", etc.)
 *   avatarInitials - initials for the navbar avatar
 *   mobileNavId   - unique id for aria-controls on mobile drawer
 *   customMobileHeader - optional element for mobile header (customer's brand)
 */
import React from 'react';
import BottomNav from './BottomNav';
import useUIStore from '../../stores/useUIStore';
import useCartStore from '../../stores/useCartStore';
import { Icons } from '../ui/Icons';

const DashboardLayout = ({
  role = 'admin',
  onTabChange,
  activeTab,
  onLogout,
  tabs = [],
  title = 'Dashboard',
  loading = false,
  children,
  sidebarFooter = 'Dashboard',
  avatarInitials = 'AD',
  mobileNavId = 'dashboard-mobile-nav',
}) => {
  const {
    isCollapsed,
    toggleSidebar,
    setMobileMenuOpen,
    mobileMenuOpen,
    closeMobileMenu,
  } = useUIStore();

  const getCartCount = useCartStore((s) => s.getCartCount);
  const setIsCartOpen = useCartStore((s) => s.setIsCartOpen);
  const cartCount = getCartCount();

  return (
    <div className="bg-background min-h-screen pb-20 md:pb-0">
      {/* ===== Desktop Sidebar ===== */}
      <aside
        className={`fixed left-0 top-0 h-screen bg-primary pt-8 hidden md:flex flex-col z-50 transition-all duration-300 ease-in-out border-r border-white/5 shadow-level-1 ${
          isCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        {/* Collapse Toggle */}
        <button
          onClick={toggleSidebar}
          className="absolute -right-3 top-10 w-6 h-6 rounded-full bg-secondary-container text-primary flex items-center justify-center shadow-md border border-white/10 active:scale-90 transition-all cursor-pointer z-50"
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!isCollapsed}
        >
          <svg
            className={`w-4 h-4 transition-transform duration-300 ${isCollapsed ? '' : 'rotate-180'}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
          >
            <polyline points="9 18 15 12 9 6"></polyline>
          </svg>
        </button>

        {/* Branding */}
        <div className={`px-6 mb-12 flex flex-col overflow-hidden transition-all duration-300 ${isCollapsed ? 'items-center' : ''}`}>
          <div className="flex items-center gap-1">
            <div className="w-8 h-8 rounded-lg bg-secondary-container flex-shrink-0 flex items-center justify-center text-primary font-display font-bold text-lg shadow-sm">
              F
            </div>
            <div className={`transition-all duration-300 overflow-hidden ${isCollapsed ? 'w-0 opacity-0' : 'w-auto opacity-100'}`}>
              <span className="font-display font-bold text-white text-xl tracking-tighter ml-1">Farmers</span>
              <span className="font-display font-bold text-secondary-container text-xl tracking-tighter ml-1">Market</span>
            </div>
          </div>
          <p className={`font-body text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] mt-2 whitespace-nowrap transition-all duration-300 ${isCollapsed ? 'opacity-0' : 'opacity-100'}`}>
            {sidebarFooter}
          </p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 flex flex-col gap-2 overflow-y-auto no-scrollbar">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            const IconComponent = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                title={isCollapsed ? tab.label : ''}
                aria-current={isActive ? 'page' : undefined}
                className={`flex items-center rounded-2xl font-body text-sm font-bold transition-all duration-200 text-left outline-none group relative overflow-hidden cursor-pointer ${
                  isCollapsed ? 'justify-center py-4 px-0' : 'px-4 py-3.5 gap-4'
                } ${
                  isActive
                    ? 'bg-secondary-container text-primary shadow-lg shadow-secondary-container/10'
                    : 'text-white/50 hover:bg-white/5 hover:text-white'
                }`}
              >
                <div className={`transition-colors flex-shrink-0 ${isActive ? 'text-primary' : 'text-white/30 group-hover:text-secondary-container'}`}>
                  {IconComponent ? <IconComponent /> : null}
                </div>
                <span className={`transition-all duration-300 whitespace-nowrap ${isCollapsed ? 'w-0 opacity-0 overflow-hidden' : 'w-auto opacity-100'}`}>
                  {tab.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Logout */}
        <div className={`px-4 pb-8 mt-auto pt-8 border-t border-white/5 transition-all duration-300 overflow-hidden ${isCollapsed ? 'items-center' : ''}`}>
          <button
            onClick={onLogout}
            className={`w-full flex items-center rounded-2xl font-body text-sm font-bold text-white/40 hover:text-error hover:bg-error/5 transition-all duration-200 outline-none cursor-pointer group ${
              isCollapsed ? 'justify-center py-4 px-0' : 'px-4 py-3.5 gap-4'
            }`}
          >
            <div className="text-white/20 group-hover:text-error transition-colors flex-shrink-0">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                <polyline points="16 17 21 12 16 7"></polyline>
                <line x1="21" y1="12" x2="9" y2="12"></line>
              </svg>
            </div>
            <span className={`transition-all duration-300 whitespace-nowrap ${isCollapsed ? 'w-0 opacity-0 overflow-hidden' : 'w-auto opacity-100'}`}>
              Log Out
            </span>
          </button>
        </div>
      </aside>

      {/* ===== Mobile Drawer ===== */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[60] md:hidden">
          <div
            className="absolute inset-0 bg-black/60 transition-opacity"
            onClick={closeMobileMenu}
          ></div>
          <div
            id={mobileNavId}
            className="absolute top-0 left-0 bottom-0 w-[75%] max-w-xs bg-primary p-8 flex flex-col animate-in slide-in-from-left duration-300 shadow-2xl"
          >
            <div className="flex justify-between items-center mb-12">
              <span className="font-display font-bold text-white text-xl tracking-tight">Ops Center</span>
              <button
                className="text-white/40 p-2 cursor-pointer"
                onClick={closeMobileMenu}
                aria-label="Close menu"
              >
                <Icons.X />
              </button>
            </div>
            <nav className="flex flex-col gap-6 overflow-y-auto no-scrollbar">
              {tabs.map((tab) => {
                const IconComponent = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => { onTabChange(tab.id); closeMobileMenu(); }}
                    aria-current={activeTab === tab.id ? 'page' : undefined}
                    className={`flex items-center gap-4 font-body text-lg font-bold transition-colors text-left cursor-pointer ${
                      activeTab === tab.id ? 'text-secondary-container' : 'text-white/60 hover:text-white'
                    }`}
                  >
                    {IconComponent ? <IconComponent /> : null} {tab.label}
                  </button>
                );
              })}
            </nav>
            <div className="mt-auto pt-8 border-t border-white/5">
              <button
                onClick={onLogout}
                className="flex items-center gap-4 font-body text-lg font-bold text-white/40 hover:text-error transition-colors cursor-pointer text-left w-full"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="16 17 21 12 16 7"></polyline>
                  <line x1="21" y1="12" x2="9" y2="12"></line>
                </svg>
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== Main Content Area ===== */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Navbar */}
        <header
          className={`h-16 bg-primary border-b border-white/10 px-6 flex items-center justify-between sticky top-0 z-30 transition-all duration-300 shadow-sm ${
            isCollapsed ? 'ml-0 md:ml-20' : 'ml-0 md:ml-64'
          }`}
        >
          <div className="flex items-center gap-4 relative z-10">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden text-white p-1 -ml-2 outline-none cursor-pointer"
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              aria-controls={mobileNavId}
            >
              <Icons.Menu />
            </button>
            <h1 className="font-display font-bold text-xl text-white hidden md:block tracking-tight">
              {title}
            </h1>
          </div>

          <div className="md:hidden flex items-center justify-center flex-1">
            <span className="font-display font-bold text-white text-xl tracking-tighter">Farmers</span>
            <span className="font-display font-bold text-secondary-container text-xl tracking-tighter ml-1">Market</span>
          </div>

          <div className="flex items-center gap-2 md:gap-4 relative z-10">
            {role === 'customer' && (
              <button
                onClick={() => setIsCartOpen(true)}
                className="relative p-2 text-white/70 hover:text-white transition-colors cursor-pointer rounded-full hover:bg-white/5 flex items-center justify-center min-h-[40px] min-w-[40px]"
                aria-label="Open cart"
              >
                <Icons.Cart />
                {cartCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4.5 h-4.5 bg-error text-white text-[9px] font-bold rounded-full flex items-center justify-center shadow-sm">
                    {cartCount}
                  </span>
                )}
              </button>
            )}
            <div className="w-8 h-8 rounded-full bg-secondary-container text-primary flex items-center justify-center font-display font-bold text-[10px] shadow-sm">
              {avatarInitials}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main
          className={`flex-1 transition-all duration-300 ${
            isCollapsed ? 'ml-0 md:ml-20' : 'ml-0 md:ml-64'
          } px-4 py-8 md:px-8 max-w-container-max mx-auto`}
        >
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="flex flex-col items-center gap-4">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
                <p className="font-body text-sm text-on-surface-variant font-medium">Loading platform data...</p>
              </div>
            </div>
          ) : (
            <div className="transition-opacity duration-150 opacity-100">
              {children}
            </div>
          )}
        </main>
      </div>

      {/* ===== Bottom Navigation (Mobile) ===== */}
      <BottomNav activeTab={activeTab || 'home'} onChangeTab={onTabChange} role={role} />

    </div>
  );
};

export default DashboardLayout;
