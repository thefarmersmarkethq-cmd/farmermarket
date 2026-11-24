import { create } from 'zustand';
import { generateId } from '../utils/format';
import api from '../services/api';

const useAdminStore = create((set, get) => ({
  // ── Data ───────────────────────────────────────────────────────────────
  vendors: [],
  products: [],
  orders: [],
  transactions: [],
  users: [],
  kpiData: null,

  // ── Platform Config ────────────────────────────────────────────────────
  categories: ['Grains', 'Vegetables', 'Protein', 'Tubers', 'Fruits', 'Oil'],
  platformFees: 5,
  signupBonus: 500,
  farmerRewardsRate: 2,
  gatewayMode: 'Sandbox',
  deliveryBaseFee: 850,
  deliveryExpressFee: 1500,

  // ── Loading & Error ────────────────────────────────────────────────────
  loading: false,
  error: null,

  // ── Actions ────────────────────────────────────────────────────────────

  fetchAll: async () => {
    set({ loading: true, error: null });
    try {
      const [kpiRes, vendorsRes, productsRes, ordersRes, walletHistoryRes, configRes, categoriesRes] = await Promise.allSettled([
        api.analytics.getKPI(),
        api.vendors.list(),
        api.products.listSubmissions(),
        api.orders.list(),
        api.wallet.getHistory(),
        api.admin.getConfig(),
        api.admin.listCategories(),
      ]);

      const updates = {};

      if (kpiRes.status === 'fulfilled' && kpiRes.value) {
        updates.kpiData = kpiRes.value;
      }

      if (vendorsRes.status === 'fulfilled' && Array.isArray(vendorsRes.value)) {
        updates.vendors = vendorsRes.value.map((v) => ({
          id: v.id,
          name: v.display_name || v.full_name || 'Unknown',
          location: v.location || 'N/A',
          productsCount: v.products_count || 0,
          rating: v.rating || 0,
          status: v.status || 'Pending Approval',
          contact: v.email || '',
          performance: Math.round((v.rating || 0) * 20),
        }));
        // Note: users list currently shows vendors only.
        // To include customers, add a GET /admin/users endpoint and call it here.
        updates.users = vendorsRes.value.map((v) => ({
          id: v.id,
          name: v.full_name || v.display_name || 'Vendor',
          email: v.email || '',
          role: 'vendor',
          status: v.status || 'Active',
          permissions: 'Sell, Manage Products',
        }));
      }

      if (productsRes.status === 'fulfilled' && Array.isArray(productsRes.value)) {
        updates.products = productsRes.value.map((p) => ({
          id: p.id,
          name: p.name,
          category: p.category,
          priceValue: p.price ? Math.round(p.price / 100) : 0,
          priceKobo: p.price || 0,
          stock: p.stock || 0,
          status: p.status || 'Pending Approval',
          origin: p.origin || '',
          vendor: p.vendor?.display_name || p.vendor_name || p.vendor_id || 'Farmer',
          description: p.description || '',
          image: p.image_url || '/product_rice.png',
        }));
      }

      if (walletHistoryRes.status === 'fulfilled' && Array.isArray(walletHistoryRes.value)) {
        updates.transactions = walletHistoryRes.value.map((t) => ({
          id: t.id || `TRX-${String(Math.random()).slice(2, 8).toUpperCase()}`,
          user: t.user_email || t.email || 'User',
          type: t.type || 'Transaction',
          amount: Math.round((t.amount_kobo || 0) / 100),
          date: t.created_at ? new Date(t.created_at).toLocaleDateString() : 'Recent',
          status: t.status || 'Success',
        }));
      }

      if (configRes.status === 'fulfilled' && configRes.value) {
        const c = configRes.value;
        if (c.platform_fees != null) updates.platformFees = c.platform_fees;
        if (c.delivery_base_fee != null) updates.deliveryBaseFee = Math.round(c.delivery_base_fee / 100);
        if (c.delivery_express_fee != null) updates.deliveryExpressFee = Math.round(c.delivery_express_fee / 100);
        if (c.gateway_mode != null) updates.gatewayMode = c.gateway_mode;
        if (c.signup_bonus != null) updates.signupBonus = Math.round(c.signup_bonus / 100);
        if (c.farmer_rewards_rate != null) updates.farmerRewardsRate = c.farmer_rewards_rate;
      }

      if (categoriesRes.status === 'fulfilled' && Array.isArray(categoriesRes.value)) {
        updates.categories = categoriesRes.value;
      }

      if (ordersRes.status === 'fulfilled' && Array.isArray(ordersRes.value)) {
        updates.orders = ordersRes.value.map((o) => ({
          id: o.id || `#FC-${generateId()}`,
          customer: o.customer?.full_name || o.customer?.email || 'Customer',
          items: `${o.order_items?.length || 0} items`,
          totalValue: o.total_kobo || 0,
          status: o.status || 'Processing',
          date: o.created_at ? new Date(o.created_at).toLocaleDateString() : 'Recent',
          deliveryHub: o.delivery_address?.split(',')[0] || 'N/A',
          paymentStatus: o.payment_status || 'Paid',
          disputeStatus: 'None',
        }));
      }

      set({ ...updates, loading: false, error: productsRes.status === 'rejected' ? 'Unable to load farmer submissions. The backend must support GET /admin/products.' : null });
    } catch (err) {
      set({ loading: false, error: err.detail || 'Failed to load admin data.' });
    }
  },

  // ── Vendor Mutations ───────────────────────────────────────────────────
  approveVendor: async (id) => {
    try {
      await api.vendors.updateStatus(id, 'Active');
      set((state) => ({
        vendors: state.vendors.map((v) => (v.id === id ? { ...v, status: 'Active' } : v)),
      }));
      return true;
    } catch {
      return false;
    }
  },

  suspendVendor: async (id) => {
    try {
      await api.vendors.updateStatus(id, 'Suspended');
      set((state) => ({
        vendors: state.vendors.map((v) => (v.id === id ? { ...v, status: 'Suspended' } : v)),
      }));
      return true;
    } catch {
      return false;
    }
  },

  updateVendor: async (vendor) => {
    try {
      const prev = get().vendors.find((v) => v.id === vendor.id);
      const profileUpdates = {};
      if (vendor.name !== prev?.name) profileUpdates.full_name = vendor.name;
      if (vendor.location !== prev?.location) profileUpdates.location = vendor.location;
      if (vendor.contact !== prev?.contact) profileUpdates.email = vendor.contact;
      if (vendor.status !== prev?.status) profileUpdates.status = vendor.status;
      if (vendor.performance !== prev?.performance) {
        profileUpdates.rating = Math.round((vendor.performance || 0) / 20 * 10) / 10;
      }

      if (Object.keys(profileUpdates).length > 0) {
        await api.vendors.update(vendor.id, profileUpdates);
      }
      set((state) => ({
        vendors: state.vendors.map((v) => (v.id === vendor.id ? { ...v, ...vendor } : v)),
      }));
      return { ok: true };
    } catch {
      return { ok: false, error: 'Failed to update vendor.' };
    }
  },

  // ── Product Mutations ──────────────────────────────────────────────────
  approveProduct: async (id) => {
    try {
      await api.products.updateStatus(id, 'Approved');
      set((state) => ({
        products: state.products.map((p) => (p.id === id ? { ...p, status: 'Approved' } : p)),
      }));
      return true;
    } catch {
      return false;
    }
  },

  rejectProduct: async (id) => {
    try {
      await api.products.updateStatus(id, 'Rejected', 'Rejected by admin');
      set((state) => ({
        products: state.products.map((p) => (p.id === id ? { ...p, status: 'Rejected' } : p)),
      }));
      return true;
    } catch {
      return false;
    }
  },

  removeProduct: async (id) => {
    try {
      await api.products.delete(id);
      set((state) => ({
        products: state.products.filter((p) => p.id !== id),
      }));
      return true;
    } catch {
      return false;
    }
  },

  updateProduct: async (product) => {
    try {
      await api.products.update(product.id, {
        name: product.name,
        category: product.category,
        price: Math.round((product.priceValue || 0) * 100),
        stock: product.stock,
        origin: product.origin,
        description: product.description,
        image_url: product.image,
      });
      set((state) => ({
        products: state.products.map((p) => (p.id === product.id ? { ...p, ...product } : p)),
      }));
      return { ok: true };
    } catch {
      return { ok: false, error: 'Failed to update product.' };
    }
  },

  // ── Category Mutations ─────────────────────────────────────────────────
  addCategory: async (cat) => {
    const { categories } = get();
    if (categories.includes(cat)) return false;
    try {
      await api.admin.addCategory(cat);
      set({ categories: [...categories, cat] });
      return true;
    } catch {
      return false;
    }
  },

  removeCategory: async (cat) => {
    try {
      await api.admin.removeCategory(cat);
      set((state) => ({
        categories: state.categories.filter((c) => c !== cat),
      }));
      return true;
    } catch {
      // Return false so the caller can show an error toast
      return false;
    }
  },

  // ── Order Mutations ────────────────────────────────────────────────────
  issueRefund: async (orderId, amount) => {
    try {
      await api.orders.updateStatus(orderId, 'Cancelled', 'Refund issued by admin');
      set((state) => ({
        orders: state.orders.map((o) =>
          o.id === orderId ? { ...o, paymentStatus: 'Refunded', status: 'Cancelled' } : o
        ),
      }));
      return true;
    } catch {
      return false;
    }
  },

  // ── Dispute Resolution ─────────────────────────────────────────────────
  resolveDispute: async (id, outcome, notes) => {
    try {
      const outcomeMap = { refund: 'Refund Buyer', payout: 'Release to Vendor', vendor: 'Release to Vendor', split: 'Split', close: 'Closed' };
      const apiOutcome = outcomeMap[outcome] || 'Closed';
      await api.disputes.resolve(id, apiOutcome, notes);
      return true;
    } catch {
      return false;
    }
  },

  // ── Config ─────────────────────────────────────────────────────────────
  setPlatformFees: (val) => set({ platformFees: val }),
  setSignupBonus: (val) => set({ signupBonus: val }),
  setFarmerRewardsRate: (val) => set({ farmerRewardsRate: val }),
  setGatewayMode: (val) => set({ gatewayMode: val }),
  setDeliveryBaseFee: (val) => set({ deliveryBaseFee: val }),
  setDeliveryExpressFee: (val) => set({ deliveryExpressFee: val }),

  // ── Platform Config Persistence ────────────────────────────────────────
  savePlatformConfig: async () => {
    try {
      const { platformFees, deliveryBaseFee, deliveryExpressFee, gatewayMode, signupBonus, farmerRewardsRate } = get();
      // Convert naira display values back to kobo for the backend
      await api.admin.saveConfig({
        platform_fees: platformFees,
        delivery_base_fee: deliveryBaseFee * 100,
        delivery_express_fee: deliveryExpressFee * 100,
        gateway_mode: gatewayMode,
        signup_bonus: signupBonus * 100,
        farmer_rewards_rate: farmerRewardsRate,
      });
      return { ok: true };
    } catch {
      return { ok: false, error: 'Failed to save platform configuration.' };
    }
  },

  // ── User Mutations ──────────────────────────────────────────────────────
  updateUser: async (user) => {
    try {
      const prev = get().users.find((u) => u.id === user.id);
      if (prev && prev.status !== user.status) {
        if (user.status === 'Suspended') {
          await api.vendors.updateStatus(user.id, 'Suspended');
        } else if (user.status === 'Active') {
          await api.vendors.updateStatus(user.id, 'Active');
        }
      }
      set((state) => ({
        users: state.users.map((u) => (u.id === user.id ? { ...u, ...user } : u)),
      }));
      return { ok: true };
    } catch {
      return { ok: false, error: 'Failed to update user.' };
    }
  },

  inviteUser: async (email, role) => {
    try {
      const tempPassword = Array.from({ length: 12 }, () =>
        'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*'[Math.floor(Math.random() * 72)]
      ).join('');
      await api.auth.register({ email, password: tempPassword, role, full_name: 'Invited User' });
      return { ok: true, password: tempPassword };
    } catch {
      return { ok: false, error: 'Failed to invite user.' };
    }
  },

  // ── Error ──────────────────────────────────────────────────────────────
  clearError: () => set({ error: null }),
}));

export default useAdminStore;
