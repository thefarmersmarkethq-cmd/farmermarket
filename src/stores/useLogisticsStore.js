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
    try {
      const [deliveriesRes, hubsRes, ridersRes] = await Promise.allSettled([
        api.logistics.getActiveDeliveries(),
        api.logistics.getHubs(),
        api.logistics.getRiders(),
      ]);

      const updates = {};

      if (deliveriesRes.status === 'fulfilled' && Array.isArray(deliveriesRes.value)) {
        updates.orders = deliveriesRes.value;
      } else {
        // Graceful empty state when endpoint doesn't exist yet (mock data for UI testing)
        updates.orders = [
          { id: 'ORD-1001', customer_name: 'Amara', amount: 45000, status: 'Pending', pickup_hub: 'Lagos Island', destination: 'Victoria Island', created_at: new Date().toISOString(), items: [{ name: 'Tomatoes', quantity: 2, unit: 'basket' }] },
          { id: 'ORD-1002', customer_name: 'Chidi', amount: 12000, status: 'In Transit', pickup_hub: 'Abuja FCT', destination: 'Wuse 2', created_at: new Date(Date.now() - 3600000).toISOString(), rider_id: 'RIDER-102', assignedRider: 'Mike', items: [{ name: 'Yam', quantity: 1, unit: 'tuber' }] },
          { id: 'ORD-1003', customer_name: 'Binta', amount: 85000, status: 'Delivered', pickup_hub: 'Ibadan Central', destination: 'Bodija', created_at: new Date(Date.now() - 86400000).toISOString(), rider_id: 'RIDER-101', assignedRider: 'John Doe', items: [{ name: 'Rice', quantity: 1, unit: 'bag' }] },
        ];
      }

      if (hubsRes.status === 'fulfilled' && Array.isArray(hubsRes.value)) {
        updates.hubs = hubsRes.value.map((h) => ({ ...h, id: h.id || slug(h.name), ...hubGeo(h.name) }));
      } else {
        // Seed with sensible defaults so the UI isn't blank on first launch
        updates.hubs = [
          { name: 'Lagos Island', capacity: 50, eta: '2–4 hrs', zone: 'South West' },
          { name: 'Abuja FCT', capacity: 40, eta: '3–5 hrs', zone: 'North Central' },
          { name: 'Ibadan Central', capacity: 30, eta: '1–3 hrs', zone: 'South West' },
        ].map((h) => ({ ...h, id: slug(h.name), ...hubGeo(h.name) }));
      }

      if (ridersRes.status === 'fulfilled' && Array.isArray(ridersRes.value)) {
        updates.riders = ridersRes.value.map((r) => ({
          id: r.id,
          name: r.name || r.full_name,
          phone: r.phone || '',
          hub: r.hub || '',
          hub_id: slug(r.hub),
          hub_name: r.hub || '',
          vehicle: r.vehicle || 'Motorcycle', // Fix: was missing from normalization
          status: normRiderStatus(r.status),
          assignedOrder: r.assigned_order_id || null,
          verification_status: r.verification_status || 'Not Submitted',
          license_url: r.license_url || null,
          vehicle_photo_url: r.vehicle_photo_url || null,
          face_photo_url: r.face_photo_url || null,
          vehicle_plate: r.vehicle_plate || null,
          emergency_contact: r.emergency_contact || null,
        }));
      } else {
        // Mock riders for UI testing
        updates.riders = [
          { id: 'RIDER-101', name: 'John Doe', phone: '08012345678', hub: 'Lagos Island', status: 'Active', assignedOrder: null, verification_status: 'Verified', vehicle: 'Motorcycle' },
          { id: 'RIDER-102', name: 'Mike Smith', phone: '08123456789', hub: 'Abuja FCT', status: 'On Delivery', assignedOrder: 'ORD-1002', verification_status: 'Pending Verification', vehicle: 'Van', license_url: 'https://images.unsplash.com/photo-1544717305-2782549b5136', vehicle_photo_url: 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc', face_photo_url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d', vehicle_plate: 'LAG-482-XA' },
          { id: 'RIDER-103', name: 'Samuel', phone: '07011223344', hub: 'Ibadan Central', status: 'Inactive', assignedOrder: null, verification_status: 'Not Submitted', vehicle: 'Bicycle' },
        ].map((r) => ({ ...r, hub_id: slug(r.hub), hub_name: r.hub, status: normRiderStatus(r.status) }));
      }

      set({ ...updates, loading: false });
    } catch (err) {
      set({ loading: false, error: err.detail || 'Failed to load logistics data.' });
    }
  },

  dispatchOrder: async (orderId, riderId) => {
    try {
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
    const { hubs } = get();
    if (hubs.find((h) => h.name === hub.name)) return { ok: false, error: 'Hub already exists.' };
    try {
      await api.logistics.addHub(hub.name, { capacity: hub.capacity, eta: hub.eta, zone: hub.zone });
      set({ hubs: [...hubs, hub] });
      return { ok: true };
    } catch {
      // Graceful local-only add when backend endpoint is not yet implemented
      set({ hubs: [...hubs, hub] });
      return { ok: true };
    }
  },

  updateHub: async (updatedHub) => {
    set((state) => ({
      hubs: state.hubs.map((h) => (h.name === updatedHub.name ? { ...h, ...updatedHub } : h)),
    }));
    return { ok: true };
  },

  removeHub: async (name) => {
    try {
      await api.logistics.removeHub(name);
    } catch {
      // Graceful local-only remove when backend endpoint is not yet implemented
    }
    set((state) => ({ hubs: state.hubs.filter((h) => h.name !== name) }));
    return { ok: true };
  },

  // ── Rider Actions ────────────────────────────────────────────────────────

  addRider: async (rider) => {
    try {
      const res = await api.logistics.addRider(rider);
      const newRider = {
        id: res.id || `RIDER-${Date.now()}`,
        name: rider.name,
        phone: rider.phone,
        hub: rider.hub,
        status: rider.status || 'Active',
        assignedOrder: null,
      };
      set((state) => ({ riders: [...state.riders, newRider] }));
      return { ok: true };
    } catch {
      // Graceful local-only add
      const newRider = {
        id: `RIDER-${Date.now()}`,
        name: rider.name,
        phone: rider.phone,
        hub: rider.hub,
        status: rider.status || 'Active',
        assignedOrder: null,
      };
      set((state) => ({ riders: [...state.riders, newRider] }));
      return { ok: true };
    }
  },

  // Fix: signature changed from (updatedRider) to (id, updates) to match call-site in
  // LogistRidersTab: onUpdateRider(editing.id, payload)
  updateRider: async (id, updates) => {
    try {
      await api.logistics.updateRider(id, updates);
    } catch {
      // Graceful local-only update
    }
    set((state) => ({
      riders: state.riders.map((r) => (r.id === id ? { ...r, ...updates } : r)),
    }));
    return { ok: true };
  },

  removeRider: async (id) => {
    try {
      await api.logistics.removeRider(id);
    } catch {
      // Graceful local-only remove
    }
    set((state) => ({ riders: state.riders.filter((r) => r.id !== id) }));
    return { ok: true };
  },

  assignRider: async (riderId, orderId) => {
    try {
      await api.logistics.assignRider(riderId, orderId);
    } catch {
      // Graceful local-only
    }
    set((state) => ({
      riders: state.riders.map((r) =>
        r.id === riderId ? { ...r, assignedOrder: orderId, status: 'on_delivery' } : r
      ),
      orders: state.orders.map((d) => {
        if (d.id !== orderId) return d;
        const rider = state.riders.find((r) => r.id === riderId);
        return { ...d, assignedRider: rider?.name || 'Assigned', rider_id: riderId };
      }),
    }));
    return { ok: true };
  },

  verifyRiderKYC: async (riderId, { status, reason }) => {
    try {
      await api.logistics.verifyRiderKYC(riderId, { status, reason });
    } catch {
      // Graceful local-only fallback
    }
    set((state) => ({
      riders: state.riders.map((r) =>
        r.id === riderId
          ? {
              ...r,
              verification_status: status,
              verification_reason: reason || '',
              status: status === 'Verified' ? 'online' : 'offline',
            }
          : r
      ),
    }));
    return { ok: true };
  },

  // ── Error ────────────────────────────────────────────────────────────────
  clearError: () => set({ error: null }),
}));

export default useLogisticsStore;
