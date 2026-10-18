import React, { useState, useCallback } from 'react';

const CUSTOMER_TABS = [
  { id: 'home', label: 'Home', icon: (active) => <svg className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110 stroke-[2.5px]' : 'stroke-[1.5px]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg> },
  { id: 'browse', label: 'Browse', icon: (active) => <svg className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110 stroke-[2.5px]' : 'stroke-[1.5px]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path></svg> },
  { id: 'orders', label: 'Orders', icon: (active) => <svg className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110 stroke-[2.5px]' : 'stroke-[1.5px]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="16.5" y1="9.4" x2="7.5" y2="4.21"></line><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg> },
  { id: 'wallet', label: 'Wallet', icon: (active) => <svg className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110 stroke-[2.5px]' : 'stroke-[1.5px]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2" ry="2"></rect><circle cx="12" cy="12" r="2"></circle></svg> },
  { id: 'account', label: 'Settings', icon: (active) => <svg className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110 stroke-[2.5px]' : 'stroke-[1.5px]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg> },
];

const VENDOR_TABS = [
  { id: 'home', label: 'Home', icon: (active) => <svg className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110 stroke-[2.5px]' : 'stroke-[1.5px]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg> },
  { id: 'catalog', label: 'Catalog', icon: (active) => <svg className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110 stroke-[2.5px]' : 'stroke-[1.5px]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg> },
  { id: 'ops', label: 'Ops', icon: (active) => <svg className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110 stroke-[2.5px]' : 'stroke-[1.5px]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="1" y="3" width="15" height="13"></rect><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon><circle cx="5.5" cy="18.5" r="2.5"></circle><circle cx="18.5" cy="18.5" r="2.5"></circle></svg> },
  { id: 'earnings', label: 'Earnings', icon: (active) => <svg className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110 stroke-[2.5px]' : 'stroke-[1.5px]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="12" y1="1" x2="12" y2="23"></line><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg> },
  { id: 'settings', label: 'Settings', icon: (active) => <svg className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110 stroke-[2.5px]' : 'stroke-[1.5px]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg> },
];

const ADMIN_TABS = [
  { id: 'home', label: 'Console', icon: (active) => <svg className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110 stroke-[2.5px]' : 'stroke-[1.5px]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg> },
  { id: 'vendors', label: 'Vendors', icon: (active) => <svg className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110 stroke-[2.5px]' : 'stroke-[1.5px]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg> },
  { id: 'products', label: 'Products', icon: (active) => <svg className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110 stroke-[2.5px]' : 'stroke-[1.5px]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg> },
  { id: 'orders', label: 'Orders', icon: (active) => <svg className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110 stroke-[2.5px]' : 'stroke-[1.5px]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="1" y="3" width="15" height="13"></rect><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon><circle cx="5.5" cy="18.5" r="2.5"></circle><circle cx="18.5" cy="18.5" r="2.5"></circle></svg> },
  { id: 'wallets', label: 'Wallets', icon: (active) => <svg className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110 stroke-[2.5px]' : 'stroke-[1.5px]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2" ry="2"></rect><circle cx="12" cy="12" r="2"></circle></svg> },
  { id: 'users', label: 'Users', icon: (active) => <svg className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110 stroke-[2.5px]' : 'stroke-[1.5px]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle></svg> },
  { id: 'reports', label: 'Reports', icon: (active) => <svg className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110 stroke-[2.5px]' : 'stroke-[1.5px]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg> },
  { id: 'settings', label: 'Settings', icon: (active) => <svg className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110 stroke-[2.5px]' : 'stroke-[1.5px]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg> },
  { id: 'logistics', label: 'Logistics', icon: (active) => <svg className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110 stroke-[2.5px]' : 'stroke-[1.5px]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polygon points="3 11 22 2 13 21 11 13 3 11"></polygon></svg> },
];

const LOGIST_TABS = [
  { id: 'map', label: 'Map', icon: (active) => <svg className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110 stroke-[2.5px]' : 'stroke-[1.5px]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="3 11 22 2 13 21 11 13 3 11"></polygon></svg> },
  { id: 'dispatch', label: 'Dispatch', icon: (active) => <svg className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110 stroke-[2.5px]' : 'stroke-[1.5px]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg> },
  { id: 'history', label: 'History', icon: (active) => <svg className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110 stroke-[2.5px]' : 'stroke-[1.5px]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg> },
  { id: 'fleet', label: 'Fleet', icon: (active) => <svg className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110 stroke-[2.5px]' : 'stroke-[1.5px]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M23 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg> },
  { id: 'profile', label: 'Profile', icon: (active) => <svg className={`w-5 h-5 transition-transform duration-300 ${active ? 'scale-110 stroke-[2.5px]' : 'stroke-[1.5px]'}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg> },
];

const ADMIN_GRID = 'grid-cols-8';

import useCartStore from '../../stores/useCartStore';
import useOrderStore from '../../stores/useOrderStore';

const BottomNav = ({ activeTab, onChangeTab, role = 'customer' }) => {
  const [pendingTab, setPendingTab] = useState(null);
  const cartCount = useCartStore((s) => s.getCartCount ? s.getCartCount() : s.cartItems?.length || 0);
  const orders = useOrderStore((s) => s.orders || []);
  const activeOrdersCount = orders.filter((o) => o.status === 'In Transit' || o.status === 'Processing').length;

  const tabs = role === 'admin' ? ADMIN_TABS : role === 'vendor' ? VENDOR_TABS : role === 'logist' ? LOGIST_TABS : CUSTOMER_TABS;
  const isAdmin = role === 'admin';

  const handleClick = useCallback((tabId) => {
    setPendingTab(tabId);
    onChangeTab(tabId);
  }, [onChangeTab]);

  const resolvedActive = pendingTab && pendingTab !== activeTab ? pendingTab : activeTab;

  return (
    <nav
      className={`fixed bottom-0 left-0 right-0 bg-primary/95 backdrop-blur-xl border-t border-white/10 md:hidden z-40 pb-[max(10px,env(safe-area-inset-bottom,12px))] pt-2 px-2 shadow-[0_-8px_30px_rgba(0,0,0,0.35)] ${
        isAdmin
          ? 'flex overflow-x-auto no-scrollbar items-center gap-1'
          : 'grid grid-cols-5 items-center'
      }`}
      aria-label="Mobile navigation"
    >
      {tabs.map((tab) => {
        const isActive = resolvedActive === tab.id;
        const hasOrderBadge = role === 'customer' && tab.id === 'orders' && activeOrdersCount > 0;
        const hasBrowseCartBadge = role === 'customer' && tab.id === 'browse' && cartCount > 0;

        return (
          <button 
            key={tab.id}
            onClick={() => handleClick(tab.id)}
            aria-current={isActive ? 'page' : undefined}
            className={`relative flex flex-col items-center justify-center gap-1 outline-none rounded-2xl py-1.5 transition-all duration-200 active-press cursor-pointer ${
              isAdmin ? 'flex-shrink-0 min-w-[68px] px-2' : 'w-full'
            } ${
              isActive 
                ? 'text-secondary-container' 
                : 'text-white/50 hover:text-white/80'
            }`}
          >
            {/* Active Pill Glow Indicator */}
            {isActive && (
              <span className="absolute -top-1 w-6 h-1 bg-secondary-container rounded-full shadow-[0_0_8px_rgba(197,240,46,0.8)] animate-in fade-in zoom-in duration-200"></span>
            )}

            <div className={`relative transition-all duration-200 ${isActive ? 'scale-110' : 'scale-100'}`}>
              {tab.icon(isActive)}

              {/* Native Badge Dots / Counts */}
              {hasOrderBadge && (
                <span className="absolute -top-1 -right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-secondary-container text-primary font-display font-bold text-[9px] flex items-center justify-center shadow-sm">
                  {activeOrdersCount}
                </span>
              )}
              {hasBrowseCartBadge && (
                <span className="absolute -top-1 -right-1.5 w-2.5 h-2.5 rounded-full bg-secondary-container shadow-[0_0_6px_rgba(197,240,46,0.9)] animate-pulse" />
              )}
            </div>

            <span className={`font-body text-[10px] tracking-tight leading-tight transition-all duration-200 ${
              isActive ? 'font-bold opacity-100 text-secondary-container' : 'font-medium opacity-65 text-white/70'
            }`}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};

export default BottomNav;
