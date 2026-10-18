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
import api from '../services/api';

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

  // ── In-App Notifications (live backend integration with fallback) ──────
  notifications: [],
  unreadCount: 0,
  notificationsLoading: false,

  fetchNotifications: async () => {
    set({ notificationsLoading: true });
    try {
      const data = await api.notifications.list(false, 50, 0);
      const list = (data?.notifications || []).map((n) => ({
        id: n.id,
        title: n.title,
        message: n.message,
        time: n.created_at
          ? new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : 'Just now',
        read: Boolean(n.is_read),
        link: n.link,
        type: n.type,
      }));
      set({
        notifications: list,
        unreadCount: typeof data?.unread_count === 'number' ? data.unread_count : list.filter((n) => !n.read).length,
        notificationsLoading: false,
      });
    } catch (err) {
      console.warn('[useUIStore] Failed to fetch notifications:', err);
      set({ notificationsLoading: false });
    }
  },

  markAllNotificationsRead: async () => {
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
      unreadCount: 0,
    }));
    try {
      await api.notifications.markAllRead();
    } catch (err) {
      console.warn('[useUIStore] Failed to mark all notifications read:', err);
    }
  },

  markNotificationRead: async (id) => {
    set((state) => {
      const updated = state.notifications.map((n) =>
        n.id === id ? { ...n, read: true } : n
      );
      return {
        notifications: updated,
        unreadCount: Math.max(0, updated.filter((n) => !n.read).length),
      };
    });
    try {
      await api.notifications.markRead(id);
    } catch (err) {
      console.warn('[useUIStore] Failed to mark notification read:', err);
    }
  },

  dismissNotification: async (id) => {
    set((state) => {
      const filtered = state.notifications.filter((n) => n.id !== id);
      return {
        notifications: filtered,
        unreadCount: filtered.filter((n) => !n.read).length,
      };
    });
    try {
      await api.notifications.dismiss(id);
    } catch (err) {
      console.warn('[useUIStore] Failed to dismiss notification:', err);
    }
  },

  addNotification: (notification) => {
    set((state) => {
      const entry = {
        id: notification.id || `notif-${Date.now()}`,
        title: notification.title,
        message: notification.message,
        time: notification.created_at
          ? new Date(notification.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : 'Just now',
        read: Boolean(notification.is_read),
        link: notification.link,
        type: notification.type,
      };
      const updated = [entry, ...state.notifications];
      return {
        notifications: updated,
        unreadCount: updated.filter((n) => !n.read).length,
      };
    });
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
