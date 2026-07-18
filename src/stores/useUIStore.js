/**
 * useUIStore — UI State: Toast, Sidebar, Mobile Menu, Loading, Notifications
 *
 * Consolidates all UI-centric state previously duplicated across:
 * - CustomerContext (toast, isCollapsed, showContent, loading, notifications)
 * - App.jsx (toast)
 * - AdminDashboard (toast, isCollapsed, mobileMenuOpen, loading)
 * - VendorDashboard (toast, isCollapsed, mobileMenuOpen, loading)
 */
import { create } from 'zustand';

const MAX_TOASTS = 3;

const useUIStore = create((set, get) => ({
  // ── Toast (stacked, max 3) ─────────────────────────────────────────────
  toastQueue: [],

  /** Show a stacked toast notification */
  showToast: (message, variant = 'success') => {
    const id = Date.now() + Math.random();
    const entry = { id, message, variant };

    set((state) => {
      const next = [...state.toastQueue, entry];
      if (next.length > MAX_TOASTS) next.shift();
      return { toastQueue: next };
    });

    // Auto-dismiss after 4 seconds
    setTimeout(() => {
      get().dismissToast(id);
    }, 4000);
  },

  /** Dismiss a specific toast by id */
  dismissToast: (id) => {
    set((state) => ({
      toastQueue: state.toastQueue.filter((t) => t.id !== id),
    }));
  },

  // ── Sidebar ────────────────────────────────────────────────────────────
  isCollapsed: false,
  setIsCollapsed: (collapsed) => set({ isCollapsed: collapsed }),
  toggleSidebar: () => set((state) => ({ isCollapsed: !state.isCollapsed })),

  // ── Mobile Menu ────────────────────────────────────────────────────────
  mobileMenuOpen: false,
  setMobileMenuOpen: (open) => set({ mobileMenuOpen: open }),
  toggleMobileMenu: () => set((state) => ({ mobileMenuOpen: !state.mobileMenuOpen })),
  closeMobileMenu: () => set({ mobileMenuOpen: false }),

  // ── Content Transition ─────────────────────────────────────────────────
  showContent: true,
  setShowContent: (show) => set({ showContent: show }),

  // ── Loading ────────────────────────────────────────────────────────────
  loading: false,
  setLoading: (loading) => set({ loading }),

  // ── Notifications (customer only, static for now) ──────────────────────
  notifications: [
    { id: 'notif-01', message: 'Welcome to Farmers Market! Your account is verified.', time: '1h ago', read: false },
    { id: 'notif-02', message: 'Products are available. Browse and shop!', time: '2h ago', read: true },
  ],

  markAllNotificationsRead: () => {
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    }));
  },

  markNotificationRead: (id) => {
    set((state) => ({
      notifications: state.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      ),
    }));
  },

  dismissNotification: (id) => {
    set((state) => ({
      notifications: state.notifications.filter((n) => n.id !== id),
    }));
  },

  addNotification: (notification) => {
    set((state) => ({
      notifications: [notification, ...state.notifications],
    }));
  },

  // ── Settings Tab (customer) ────────────────────────────────────────────
  settingsTab: 'profile',
  setSettingsTab: (tab) => set({ settingsTab: tab }),

  // ── Wishlist (customer) ────────────────────────────────────────────────
  wishlistItems: [],

  setWishlistItems: (items) => set({ wishlistItems: items }),

  toggleWishlist: (product) => {
    set((state) => {
      const exists = state.wishlistItems.some((item) => item.id === product.id);
      if (exists) {
        get().showToast(`${product.name} removed from saved items.`, 'warning');
        return { wishlistItems: state.wishlistItems.filter((item) => item.id !== product.id) };
      } else {
        get().showToast(`${product.name} saved to Wishlist!`, 'success');
        return { wishlistItems: [...state.wishlistItems, product] };
      }
    });
  },
}));

export default useUIStore;
