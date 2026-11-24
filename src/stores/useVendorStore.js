import { create } from 'zustand';
import { generateId } from '../utils/format';
import api from '../services/api';

const mapProduct = (pr) => {
  if (!pr) return null;
  const data = pr.data ? pr.data : pr;
  return {
    id: data.id,
    name: data.name,
    category: data.category,
    priceValue: data.price ? Math.round(data.price / 100) : 0,
    priceKobo: data.price || 0,
    price: data.price ? `\u20a6${(data.price / 100).toLocaleString(undefined, {minimumFractionDigits: 2})}` : '\u20a60.00',
    stock: data.stock || 0,
    location: data.origin || '',
    description: data.description || '',
    image: data.image_url || '/product_rice.png',
    img: data.image_url || '/product_rice.png',
    inSeason: true,
    publicationStatus: data.status || 'Pending Approval',
    status: Number(data.stock) === 0 ? 'Out of Stock' : Number(data.stock) < 50 ? 'Low Stock' : 'Active',
    origin: data.origin || '',
    image_url: data.image_url || '',
  };
};

const useVendorStore = create((set, get) => ({
  // ── Data ───────────────────────────────────────────────────────────────
  products: [],
  orders: [],
  vendorProfile: null,
  earningsSummary: { totalRevenue: 0, paidEarnings: 0, pendingPayout: 0 },
  payoutHistory: [],

  // ── Settings ───────────────────────────────────────────────────────────
  vendorSettings: {
    vendorProfile: { fullName: '', displayName: '', bio: '' },
    businessInfo: { farmName: '', hub: '', cutoff: '' },
    bankDetails: { bankName: '', accountNumber: '', accountName: '' },
  },

  // ── Loading & Error ────────────────────────────────────────────────────
  loading: false,
  error: null,

  // ── Actions ────────────────────────────────────────────────────────────

  fetchAll: async () => {
    set({ loading: true, error: null });
    try {
      const [profileRes, productsRes, ordersRes, walletRes, txRes] = await Promise.allSettled([
        api.vendors.getMyProfile(),
        api.products.listMine(),
        api.orders.list(),
        api.wallet.getBalance(),
        api.wallet.getHistory(),
      ]);

      const updates = {};
      let vendorId = null;

      if (profileRes.status === 'fulfilled' && profileRes.value) {
        const p = profileRes.value;
        vendorId = p.id;
        updates.vendorProfile = p;
        updates.vendorSettings = {
          vendorProfile: { fullName: p.full_name || '', displayName: p.display_name || '', bio: p.bio || '' },
          businessInfo: { farmName: p.farm_name || '', hub: p.fulfillment_hub || '', cutoff: p.order_cutoff || '' },
          bankDetails: { bankName: p.bank_name || '', accountNumber: p.account_number || '', accountName: p.account_name || '' },
        };
      }

      // Load products independently — filter by vendor_id if profile loaded, otherwise show all returned
      if (productsRes.status === 'fulfilled' && Array.isArray(productsRes.value)) {
        updates.products = vendorId
          ? productsRes.value.filter((pr) => pr.vendor_id === vendorId).map(mapProduct)
          : productsRes.value.map(mapProduct);
      }

      if (ordersRes.status === 'fulfilled' && Array.isArray(ordersRes.value)) {
        updates.orders = ordersRes.value.map((o) => ({
          id: o.id || `#FC-${generateId()}`,
          date: o.created_at ? new Date(o.created_at).toLocaleDateString() : 'Recent',
          status: o.status || 'Processing',
          badge: o.status === 'Delivered'
            ? 'bg-secondary-container text-primary'
            : o.status === 'In Transit'
              ? 'bg-secondary/10 text-secondary font-medium'
              : o.status === 'Cancelled' || o.status === 'Rejected'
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
          customer: o.customer?.full_name || o.customer?.email || 'Customer',
          delivery_address: o.delivery_address || '',
          payment_status: o.payment_status || 'Paid',
        }));
      }

      if (walletRes.status === 'fulfilled' && walletRes.value) {
        const bal = Math.round((walletRes.value.balance_kobo || 0) / 100);
        updates.earningsSummary = { ...get().earningsSummary, totalRevenue: bal };
      }

      if (txRes.status === 'fulfilled' && Array.isArray(txRes.value)) {
        const payoutTxs = txRes.value.filter((t) => t.type === 'Payout');
        const payouts = payoutTxs.map((t) => ({
          id: t.id || `PAY-${t.reference || generateId()}`,
          amount: t.amount_kobo || 0,
          bankName: 'Wallet',
          date: t.created_at ? new Date(t.created_at).toLocaleDateString() : 'Recent',
          status: t.status || 'Success',
        }));
        updates.payoutHistory = payouts;

        const pendingPayout = payoutTxs
          .filter((t) => t.status === 'Pending')
          .reduce((sum, t) => sum + (t.amount_kobo || 0), 0);
        const paidEarnings = payoutTxs
          .filter((t) => t.status === 'Success')
          .reduce((sum, t) => sum + (t.amount_kobo || 0), 0);
        updates.earningsSummary = {
          ...updates.earningsSummary,
          pendingPayout: Math.round(pendingPayout / 100),
          paidEarnings: Math.round(paidEarnings / 100),
        };
      }

      set({ ...updates, loading: false, error: productsRes.status === 'rejected' ? 'Unable to load your submissions.' : null });
    } catch (err) {
      set({ loading: false, error: err.detail || 'Failed to load vendor data.' });
    }
  },

  // ── Product Mutations ──────────────────────────────────────────────────
  addProduct: async (product) => {
    try {
      const res = await api.products.create({
        name: product.name,
        category: product.category,
        price: product.priceKobo || (product.priceValue || 0) * 100,
        stock: product.stock,
        origin: product.origin,
        description: product.description,
        image_url: product.image_url || product.image,
        status: 'Pending Approval',
      });
      set((state) => ({ products: [mapProduct(res), ...state.products] }));
      return { ok: true, name: product.name };
    } catch (err) {
      return { ok: false, error: err.detail || 'Failed to create product.' };
    }
  },

  updateProduct: async (product) => {
    try {
      const res = await api.products.update(product.id, {
        name: product.name,
        category: product.category,
        price: product.priceKobo || (product.priceValue || 0) * 100,
        stock: product.stock,
        origin: product.origin,
        description: product.description,
        image_url: product.image_url || product.image,
      });
      set((state) => ({
        products: state.products.map((p) => (p.id === product.id ? mapProduct(res) : p)),
      }));
      return { ok: true, name: product.name };
    } catch (err) {
      return { ok: false, error: err.detail || 'Failed to update product.' };
    }
  },

  deleteProduct: async (productId) => {
    try {
      await api.products.delete(productId);
      set((state) => ({ products: state.products.filter((p) => p.id !== productId) }));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.detail || 'Failed to delete product.' };
    }
  },

  // ── Order Mutations ────────────────────────────────────────────────────
  acceptOrder: async (order) => {
    try {
      await api.orders.updateStatus(order.id, 'In Transit');
      set((state) => ({
        orders: state.orders.map((o) => (o.id === order.id ? { ...o, status: 'In Transit' } : o)),
      }));
      return { ok: true, id: order.id };
    } catch (err) {
      return { ok: false, error: err.detail || 'Failed to accept order.' };
    }
  },

  rejectOrder: async (order) => {
    try {
      await api.orders.updateStatus(order.id, 'Cancelled', 'Rejected by vendor');
      set((state) => ({
        orders: state.orders.map((o) => (o.id === order.id ? { ...o, status: 'Cancelled' } : o)),
      }));
      return { ok: true, id: order.id };
    } catch (err) {
      return { ok: false, error: err.detail || 'Failed to reject order.' };
    }
  },

  fulfillOrder: async (order) => {
    try {
      await api.orders.updateStatus(order.id, 'Delivered');
      set((state) => ({
        orders: state.orders.map((o) => (o.id === order.id ? { ...o, status: 'Delivered' } : o)),
      }));
      return { ok: true, id: order.id };
    } catch (err) {
      return { ok: false, error: err.detail || 'Failed to fulfill order.' };
    }
  },

  // ── Payout ─────────────────────────────────────────────────────────────
  requestPayout: async () => {
    const { earningsSummary, vendorSettings } = get();
    if (earningsSummary.pendingPayout === 0) return { ok: false, error: 'No pending earnings to withdraw.' };
    try {
      const amount = earningsSummary.pendingPayout;
      await api.wallet.requestPayout({ amount_kobo: amount * 100 });
      set((state) => ({
        earningsSummary: {
          ...state.earningsSummary,
          pendingPayout: 0,
          paidEarnings: state.earningsSummary.paidEarnings + amount,
        },
        payoutHistory: [
          {
            id: `PAY-${generateId()}`,
            amount,
            bankName: vendorSettings.bankDetails.bankName || 'Wallet',
            date: 'Just now',
            status: 'Success',
          },
          ...state.payoutHistory,
        ],
      }));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.detail || 'Payout request failed. Please try again.' };
    }
  },

  // ── Settings ───────────────────────────────────────────────────────────
  saveSettings: async (settings) => {
    try {
      await api.vendors.updateMyProfile({
        full_name: settings.vendorProfile?.fullName,
        display_name: settings.vendorProfile?.displayName,
        bio: settings.vendorProfile?.bio,
        farm_name: settings.businessInfo?.farmName,
        fulfillment_hub: settings.businessInfo?.hub,
        order_cutoff: settings.businessInfo?.cutoff,
        bank_name: settings.bankDetails?.bankName,
        account_number: settings.bankDetails?.accountNumber,
        account_name: settings.bankDetails?.accountName,
      });
      set({ vendorSettings: settings });
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.detail || 'Failed to save settings.' };
    }
  },

  // ── Error ──────────────────────────────────────────────────────────────
  clearError: () => set({ error: null }),
}));

export default useVendorStore;
