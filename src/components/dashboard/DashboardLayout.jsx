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
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
  const navigate = useNavigate();
  const {
    isCollapsed,
    toggleSidebar,
    setMobileMenuOpen,
    mobileMenuOpen,
    closeMobileMenu,
  } = useUIStore();

  const notifications = useUIStore((s) => s.notifications || []);
  const markAllNotificationsRead = useUIStore((s) => s.markAllNotificationsRead);
  const markNotificationRead = useUIStore((s) => s.markNotificationRead);
  const dismissNotification = useUIStore((s) => s.dismissNotification);
  const fetchNotifications = useUIStore((s) => s.fetchNotifications);
  const unreadNotifsCount = useUIStore((s) => typeof s.unreadCount === 'number' ? s.unreadCount : s.notifications.filter((n) => !n.read).length);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const notifRef = useRef(null);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifMenu(false);
      }
    };
    if (showNotifMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showNotifMenu]);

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
          className={`h-14 md:h-16 bg-primary/95 backdrop-blur-xl border-b border-white/10 px-4 md:px-6 flex items-center justify-between sticky top-0 z-30 transition-all duration-300 shadow-sm pt-[env(safe-area-inset-top,0px)] ${
            isCollapsed ? 'ml-0 md:ml-20' : 'ml-0 md:ml-64'
          }`}
        >
          <div className="flex items-center gap-2 md:gap-4 relative z-10">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden text-white/80 hover:text-white p-2 -ml-2 outline-none cursor-pointer active-press rounded-full hover:bg-white/5"
              aria-label="Open navigation menu"
              aria-expanded={mobileMenuOpen}
              aria-controls={mobileNavId}
            >
              <Icons.Menu />
            </button>
            <div className="hidden md:flex items-center gap-2">
              <h1 className="font-display font-bold text-xl text-white tracking-tight">
                {title}
              </h1>
            </div>
            {/* Mobile Brand Mark */}
            <div className="flex md:hidden items-center gap-1.5">
              <div className="w-7 h-7 rounded-lg bg-secondary-container flex items-center justify-center text-primary font-display font-bold text-sm shadow-sm">
                F
              </div>
            </div>
          </div>

          {/* Centered Mobile App Screen Title Pill */}
          <div className="md:hidden flex items-center justify-center flex-1 mx-2">
            <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full border border-white/10 max-w-[180px]">
              <span className="w-1.5 h-1.5 rounded-full bg-secondary-container animate-pulse shrink-0"></span>
              <span className="font-display font-bold text-white text-xs tracking-tight truncate">{title}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-3 relative z-10">
            {/* Notification Bell with Dropdown Popover (All Roles) */}
            <div className="relative" ref={notifRef}>
              <button
                onClick={() => setShowNotifMenu((prev) => !prev)}
                className="relative p-2 text-white/80 hover:text-white transition-colors cursor-pointer rounded-full hover:bg-white/10 flex items-center justify-center min-h-[40px] min-w-[40px] active-press outline-none"
                aria-label="View notifications"
                aria-expanded={showNotifMenu}
              >
                <Icons.Bell />
                {unreadNotifsCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-secondary-container shadow-[0_0_6px_rgba(197,240,46,0.9)] animate-pulse" />
                )}
              </button>

              {showNotifMenu && (
                <div className="absolute right-0 mt-2 w-72 sm:w-84 bg-white rounded-3xl shadow-2xl border border-outline-variant/30 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200 text-on-surface">
                  <div className="p-3.5 border-b border-outline-variant/20 flex items-center justify-between bg-surface-container-low">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-xs sm:text-sm text-on-surface">Notifications</span>
                      {unreadNotifsCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-secondary-container text-primary font-bold text-[9px]">
                          {unreadNotifsCount} new
                        </span>
                      )}
                    </div>
                    {unreadNotifsCount > 0 && (
                      <button
                        type="button"
                        onClick={markAllNotificationsRead}
                        className="text-primary hover:underline text-[11px] font-bold cursor-pointer"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  <div className="max-h-72 overflow-y-auto no-scrollbar divide-y divide-outline-variant/10">
                    {notifications.length === 0 ? (
                      <p className="p-5 text-center text-xs font-medium text-on-surface-variant">
                        No notifications right now.
                      </p>
                    ) : (
                      notifications.map((n) => (
                        <div
                          key={n.id}
                          onClick={() => {
                            markNotificationRead(n.id);
                            setShowNotifMenu(false);
                            if (n.link) {
                              if (n.link.startsWith('http://') || n.link.startsWith('https://')) {
                                window.location.href = n.link;
                              } else {
                                navigate(n.link);
                              }
                            }
                          }}
                          className={`p-3 flex items-start gap-2.5 transition-colors cursor-pointer hover:bg-surface-container-highest/40 ${
                            n.read ? 'bg-white opacity-75' : 'bg-secondary-container/15'
                          }`}
                        >
                          <div
                            className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                              n.read ? 'bg-outline-variant' : 'bg-primary shadow-[0_0_4px_rgba(46,125,50,0.5)]'
                            }`}
                          />
                          <div className="flex-1 min-w-0">
                            {n.title && (
                              <p className="font-display text-xs font-bold text-on-surface mb-0.5">
                                {n.title}
                              </p>
                            )}
                            <p className="font-body text-xs font-medium text-on-surface leading-snug">
                              {n.message}
                            </p>
                            <span className="font-body text-[10px] text-on-surface-variant font-medium mt-1 block">
                              {n.time}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              dismissNotification(n.id);
                            }}
                            className="text-on-surface-variant/40 hover:text-error p-1 rounded transition-colors"
                            title="Dismiss notification"
                          >
                            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <line x1="18" y1="6" x2="6" y2="18" />
                              <line x1="6" y1="6" x2="18" y2="18" />
                            </svg>
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Cart Button (Customer Only) */}
            {role === 'customer' && (
              <button
                onClick={() => setIsCartOpen(true)}
                className="relative p-2 text-white/80 hover:text-white transition-colors cursor-pointer rounded-full hover:bg-white/10 flex items-center justify-center min-h-[40px] min-w-[40px] active-press"
                aria-label="Open cart"
              >
                <Icons.Cart />
                {cartCount > 0 && (
                  <span className="absolute 0 top-0.5 right-0.5 min-w-[18px] h-[18px] px-1 bg-secondary-container text-primary text-[10px] font-display font-bold rounded-full flex items-center justify-center shadow-md animate-in zoom-in-75 duration-200">
                    {cartCount}
                  </span>
                )}
              </button>
            )}

            <div className="w-8 h-8 rounded-full bg-secondary-container text-primary flex items-center justify-center font-display font-bold text-[11px] shadow-sm active-press cursor-pointer">
              {avatarInitials}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main
          className={`flex-1 transition-all duration-300 ${
            isCollapsed ? 'ml-0 md:ml-20' : 'ml-0 md:ml-64'
          } px-3.5 py-4 md:px-8 md:py-8 pb-28 md:pb-8 max-w-container-max mx-auto w-full`}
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
