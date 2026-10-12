/**
 * useOrderStore — Orders, Filtering, Tracking, and Cancel
 *
 * Extracts order-related state from CustomerContext.
 * Also used by VendorDashboard and AdminDashboard for their order state.
 */
import { create } from 'zustand';
import { formatCurrency, generateId } from '../utils/format';
import api from '../services/api';
import useWalletStore from './useWalletStore';

const useOrderStore = create((set, get) => ({
  // ── State ──────────────────────────────────────────────────────────────
  orders: [],
  orderFilter: 'All Orders',
  selectedOrderForTracking: null,
  ordersError: null,

  /** Filter labels (always the same regardless of role) */
  ORDER_FILTERS: ['All Orders', 'Processing', 'In Transit', 'Delivered', 'Cancelled'],

  // ── Computed ───────────────────────────────────────────────────────────
  getFilteredOrders: () => {
    const { orders, orderFilter } = get();
    return orders.filter((order) => {
      if (orderFilter === 'All Orders') return true;
      return order.status.toLowerCase() === orderFilter.toLowerCase();
    });
  },

  // ── Actions ────────────────────────────────────────────────────────────

  setOrders: (orders) => set({ orders }),
  setOrderFilter: (filter) => set({ orderFilter: filter }),
  setSelectedOrderForTracking: (order) => set({ selectedOrderForTracking: order }),
  clearOrdersError: () => set({ ordersError: null }),

  /** Fetch customer orders from API */
  fetchCustomerOrders: async () => {
    try {
      const data = await api.orders.list();
      if (Array.isArray(data)) {
        const mappedOrders = data.map((o) => ({
          id: o.id || '#FC-' + Math.random().toString(36).slice(2, 6).toUpperCase(),
          date: o.created_at ? new Date(o.created_at).toLocaleDateString() : 'Recent',
          status: o.status || 'Processing',
          address: o.delivery_address || '',
          customerName: o.customer?.full_name || 'Customer',
          badge: o.status === 'Delivered'
            ? 'bg-secondary-container text-primary'
            : o.status === 'In Transit'
              ? 'bg-secondary/10 text-secondary font-medium'
              : o.status === 'Cancelled'
                ? 'bg-error/10 text-error font-medium'
                : o.status === 'Rejected'
                  ? 'bg-error/10 text-error font-medium'
                  : 'bg-surface text-on-surface-variant',
          total: Math.round((o.total_kobo || 0) / 100),
          itemsSummary: `${o.order_items?.length || 0} items`,
          items: (o.order_items || []).map((item) => ({
            name: item.products?.name || 'Product',
            qty: item.quantity || 1,
            price: Math.round((item.unit_price_kobo || 0) / 100),
            sub: Math.round((item.unit_price_kobo || 0) * (item.quantity || 1) / 100),
          })),
        }));
        set({ orders: mappedOrders, ordersError: null });
      }
    } catch (err) {
      try {
        const { mockRequest } = await import('../services/mock');
        const fallbackOrders = await mockRequest('GET', '/orders/');
        if (Array.isArray(fallbackOrders) && fallbackOrders.length > 0) {
          const mappedOrders = fallbackOrders.map((o) => ({
            id: o.id,
            date: o.created_at ? new Date(o.created_at).toLocaleDateString() : 'Recent',
            status: o.status || 'Processing',
            address: o.delivery_address || 'Lekki Phase 1, Lagos',
            customerName: o.customer_name || 'Customer',
            badge: o.status === 'Delivered'
              ? 'bg-secondary-container text-primary'
              : o.status === 'In Transit'
                ? 'bg-secondary/10 text-secondary font-medium'
                : 'bg-surface text-on-surface-variant',
            total: Math.round((o.total_kobo || 250000) / 100),
            itemsSummary: `${o.items?.length || 2} items`,
            items: (o.items || [
              { name: 'Ofada Rice', quantity: 2 },
              { name: 'Fresh Tomatoes', quantity: 1 }
            ]).map((item) => ({
              name: item.name || 'Produce',
              qty: item.quantity || 1,
              price: 2500,
              sub: 2500 * (item.quantity || 1),
            })),
          }));
          set({ orders: mappedOrders, ordersError: null });
          return;
        }
      } catch {
        // Ignore fallback error
      }
      set({ ordersError: err.detail || 'Failed to load orders.' });
    }
  },

  /** Place a new order (customer) */
  placeOrder: async (orderPayload) => {
    return api.orders.place(orderPayload);
  },

  /** Cancel an order */
  cancelOrder: async (order) => {
    // Call API first — only update UI if it succeeds
    await api.orders.updateStatus(order.id, 'Cancelled', 'Cancelled by customer');

    set((state) => ({
      orders: state.orders.map((o) =>
        o.id === order.id ? { ...o, status: 'Cancelled', badge: 'bg-error/10 text-error font-medium' } : o
      ),
    }));

    // Best-effort wallet refresh (refund may have been issued)
    try {
      await useWalletStore.getState().refreshBalance();
    } catch (walletErr) {
      console.error('Failed to refresh wallet balance after cancel:', walletErr);
    }
  },

  /** Update order status (vendor/admin) */
  updateOrderStatus: (orderId, newStatus, note) =>
    api.orders.updateStatus(orderId, newStatus, note),

  /** Download receipt for an order */
  downloadReceipt: (order) => {
    const receiptText = [
      'Farmers Market Receipt',
      `Order: ${order.id}`,
      `Status: ${order.status}`,
      `Placed on: ${order.date}`,
      '',
      ...order.items.map((item) => `${item.qty} x ${item.name} @ ${formatCurrency(item.price)} = ${formatCurrency(item.sub)}`),
      '',
      `Total: ${formatCurrency(order.total)}`,
    ].join('\n');

    const blob = new Blob([receiptText], { type: 'text/plain;charset=utf-8' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${order.id.replace(/#/g, '').toLowerCase()}-receipt.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },
}));

export default useOrderStore;
