import { create } from 'zustand';
import api from '../services/api';

/** Stable id from a hub name (used for select keys). */
const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** Known hub coordinates so the live map can render without a geocoder. */
const HUB_GEO = {
  'lagos island': { lat: 6.4541, lng: 3.3947 },
  'abuja fct': { lat: 9.0765, lng: 7.3986 },
  'ibadan central': { lat: 7.3775, lng: 3.947 },
};

const hubGeo = (name) => HUB_GEO[slug(name)] || { lat: 6.5244, lng: 3.3792 };

const normRiderStatus = (s) => {
  const v = String(s || '').toLowerCase();
  if (v === 'on delivery' || v === 'on_delivery') return 'on_delivery';
  if (v === 'inactive' || v === 'offline') return 'offline';
  if (v === 'active' || v === 'online' || v === 'verified') return 'online';
  if (v === 'maintenance') return 'maintenance';
  return 'offline';
};

/**
 * useLogisticsStore — Admin logistics state
 *
 * Intentionally kept separate from useAdminStore so that the heavy
 * fetchAll() in that store is not slowed down by logistics data.
 *
 * Data is fetched lazily when the admin opens the Logistics tab.
 */
const useLogisticsStore = create((set, get) => ({
  // ── State ───────────────────────────────────────────────────────────────
  orders: [],           // All orders
  hubs: [],             // { name, capacity, eta, zone }
  riders: [],           // { id, name, phone, hub, status, assignedOrder }

  loading: false,
  error: null,

  // ── Fetch ───────────────────────────────────────────────────────────────

  fetchLogisticsData: async () => {
    set({ loading: true, error: null });
    const results = await Promise.allSettled([api.logistics.getActiveDeliveries(), api.logistics.getHubs(), api.logistics.getRiders()]);
    const errors = [];
    const list = (index, label) => {
      const result = results[index];
      if (result.status === 'fulfilled' && Array.isArray(result.value)) return result.value;
      errors.push(label + ': ' + (result.reason?.detail || 'Unable to load data.'));
      return [];
    };
    const orders = list(0, 'Deliveries');
    const hubs = list(1, 'Hubs').map((hub) => ({ ...hub, id: hub.id || slug(hub.name), ...hubGeo(hub.name) }));
    const riders = list(2, 'Riders').map((rider) => ({ ...rider, name: rider.name || rider.full_name, hub: rider.hub_name || rider.hub || '',
      hub_id: slug(rider.hub_name || rider.hub), hub_name: rider.hub_name || rider.hub || '',
      status: normRiderStatus(rider.status), assignedOrder: rider.assigned_order_id || null }));
    set({ orders, hubs, riders, loading: false, error: errors.length ? errors.join(' ') : null });
  },

  dispatchOrder: async (orderId, riderId) => {
    try {
      if (riderId) await api.orders.assignDriver(orderId, riderId);
      await api.orders.updateStatus(orderId, 'In Transit', 'Dispatched from portal');
      
      set((state) => ({
        orders: state.orders.map((o) => 
          o.id === orderId 
            ? { ...o, status: 'In Transit', rider_id: riderId || o.rider_id } 
            : o
        ),
        riders: riderId 
          ? state.riders.map(r => r.id === riderId ? { ...r, status: 'on_delivery', assignedOrder: orderId } : r)
          : state.riders
      }));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.detail || 'Failed to dispatch order.' };
    }
  },

  fulfillOrder: async (order) => {
    try {
      await api.orders.updateStatus(order.id, 'Delivered', 'Delivered by rider');
      const riderId = order.rider_id || order.assignedRiderId || order.riderId;
      set((state) => ({
        orders: state.orders.map((o) => (o.id === order.id ? { ...o, status: 'Delivered' } : o)),
        riders: riderId 
          ? state.riders.map(r => r.id === riderId ? { ...r, status: 'online', assignedOrder: null } : r)
          : state.riders
      }));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err.detail || 'Failed to update delivery status.' };
    }
  },

  // ── Hub Actions ──────────────────────────────────────────────────────────

  addHub: async (hub) => {
    if (get().hubs.some((existing) => existing.name === hub.name)) return { ok: false, error: 'Hub already exists.' };
    try {
      await api.logistics.addHub(hub.name, { capacity: hub.capacity, eta: hub.eta, zone: hub.zone });
      set((state) => ({ hubs: [...state.hubs, hub] })); return { ok: true };
    } catch (err) { return { ok: false, error: err.detail || 'Unable to create hub.' }; }
  },
  updateHub: async () => ({ ok: false, error: 'Editing an existing hub is not available. Contact support for changes.' }),
  removeHub: async (name) => {
    try {
      await api.logistics.removeHub(name);
      set((state) => ({ hubs: state.hubs.filter((hub) => hub.name !== name) })); return { ok: true };
    } catch (err) { return { ok: false, error: err.detail || 'Unable to remove hub.' }; }
  },
  addRider: async (rider) => {
    try {
      const response = await api.logistics.addRider(rider);
      const saved = response?.rider || response;
      if (!saved?.id) throw new Error('Rider confirmation is unavailable. Refresh before retrying.');
      const newRider = { ...rider, ...saved, hub: saved.hub_name || rider.hub_name || rider.hub || '', status: normRiderStatus(saved.status || rider.status), assignedOrder: null };
      set((state) => ({ riders: [...state.riders, newRider] })); return { ok: true };
    } catch (err) { return { ok: false, error: err.detail || err.message || 'Unable to add rider.' }; }
  },
  updateRider: async (id, updates) => {
    try {
      await api.logistics.updateRider(id, updates);
      set((state) => ({ riders: state.riders.map((rider) => rider.id === id ? { ...rider, ...updates } : rider) })); return { ok: true };
    } catch (err) { return { ok: false, error: err.detail || 'Unable to update rider.' }; }
  },
  removeRider: async (id) => {
    try {
      await api.logistics.removeRider(id);
      set((state) => ({ riders: state.riders.filter((rider) => rider.id !== id) })); return { ok: true };
    } catch (err) { return { ok: false, error: err.detail || 'Unable to remove rider.' }; }
  },
  assignRider: async (riderId, orderId) => {
    try {
      await api.logistics.assignRider(riderId, orderId);
      set((state) => ({ riders: state.riders.map((rider) => rider.id === riderId ? { ...rider, assignedOrder: orderId, status: 'on_delivery' } : rider),
        orders: state.orders.map((order) => order.id === orderId ? { ...order, rider_id: riderId } : order) })); return { ok: true };
    } catch (err) { return { ok: false, error: err.detail || 'Unable to assign rider.' }; }
  },
  verifyRiderKYC: async (riderId, { status, reason }) => {
    try {
      await api.logistics.verifyRiderKYC(riderId, { status, reason });
      set((state) => ({ riders: state.riders.map((rider) => rider.id === riderId ? { ...rider, verification_status: status, verification_reason: reason || '' } : rider) })); return { ok: true };
    } catch (err) { return { ok: false, error: err.detail || 'Unable to update verification.' }; }
  },

  clearError: () => set({ error: null }),
}));

export default useLogisticsStore;
