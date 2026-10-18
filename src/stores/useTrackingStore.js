/**
 * useTrackingStore — shared live-goods-tracking state for the Logist dispatch
 * console and the customer "Track Order" view.
 *
 * In demo mode (no backend/WebSocket) it SIMULATES rider movement along a
 * route so the map feels live. In production, call `applyRealtime(id, lat, lng)`
 * from a WebSocket feed instead of `startSimulation()`.
 *
 * All coordinates are plain { lat, lng }. The LiveMap component projects them
 * to SVG space, so this store stays presentation-agnostic.
 */
import { create } from 'zustand';
import api from '../services/api';


/** Demo region (Lagos) used to pseudo-geocode addresses we don't have coords for. */
const BASE = { lat: 6.5244, lng: 3.3792 };
const DEFAULT_HUB = { name: 'Lagos Island', lat: 6.4541, lng: 3.3947 };

/** Deterministic pseudo-geocode: the same address always maps to the same point. */
function geoFromAddress(str = '') {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0;
  const dLat = ((h % 1000) / 1000 - 0.5) * 0.12;
  const dLng = (((h >> 10) % 1000) / 1000 - 0.5) * 0.12;
  return { lat: BASE.lat + dLat, lng: BASE.lng + dLng };
}

/** Build a slightly curved 3-point route: hub -> midpoint -> consumer. */
function buildRoute(hub, consumer) {
  const mid = {
    lat: (hub.lat + consumer.lat) / 2 + 0.012,
    lng: (hub.lng + consumer.lng) / 2 - 0.012,
  };
  return [hub, mid, consumer];
}

/** Interpolate position along a polyline route for a 0..1 progress value. */
function interp(route, progress) {
  if (!route || route.length === 0) return { lat: BASE.lat, lng: BASE.lng };
  const n = route.length - 1;
  const t = Math.max(0, Math.min(1, progress)) * n;
  const i = Math.min(n - 1, Math.floor(t));
  const local = t - i;
  const a = route[i];
  const b = route[i + 1];
  return { lat: a.lat + (b.lat - a.lat) * local, lng: a.lng + (b.lng - a.lng) * local };
}

const SIM_STEP = 0.015; // progress advanced per simulation tick
const BASE_ETA = 45; // minutes for a full trip (demo)

/** Turn a raw order into a tracked delivery the map can render. */
function makeTracked(order, hubs = [], riders = []) {
  const hubSrc = hubs.find((h) => h.name === order.pickup_hub) || hubs[0] || DEFAULT_HUB;
  const hub = {
    name: hubSrc?.name || DEFAULT_HUB.name,
    lat: hubSrc?.lat ?? DEFAULT_HUB.lat,
    lng: hubSrc?.lng ?? DEFAULT_HUB.lng,
  };
  const consumerAddress = order.delivery_address || order.address || order.destination || '';
  const consumer = order.consumerCoords || geoFromAddress(consumerAddress || order.id);
  const route = buildRoute(hub, consumer);
  const status = order.status === 'Pending' ? 'Processing' : order.status;
  const progress =
    status === 'Delivered' ? 1 : status === 'In Transit' ? 0.5 : status === 'Picked Up' ? 0.3 : 0.05;
  const isMoving = status === 'In Transit' || status === 'Picked Up';
  const rider = order.rider_id ? riders.find((r) => r.id === order.rider_id) : null;
  const rawItems = order.items;
  const itemsText = Array.isArray(rawItems)
    ? rawItems.map((i) => `${i.quantity ?? ''} ${i.unit ?? ''} ${i.name ?? ''}`.trim()).join(', ')
    : (rawItems || 'Farm goods');
  const amount = order.amount != null ? order.amount : order.total_kobo ? order.total_kobo / 100 : 0;
  return {
    id: order.id,
    status,
    slug: order.slug || order.id,
    customerName: order.customer_name || order.customerName || order.customer?.full_name || 'Customer',
    address: consumerAddress,
    consumerAddress,
    items: itemsText,
    total: amount,
    createdAt: order.created_at ? new Date(order.created_at).toLocaleDateString() : '',
    priority: order.priority || 'medium',
    riderId: order.rider_id || order.riderId || null,
    riderName: rider?.name || (order.rider_id ? 'Assigned Rider' : 'Unassigned'),
    hub,
    consumer,
    route,
    progress,
    position: interp(route, progress),
    etaMinutes: status === 'Delivered' ? 0 : isMoving ? Math.max(1, Math.round((1 - progress) * BASE_ETA)) : null,
  };
}

let timer = null;

const useTrackingStore = create((set, get) => ({
  deliveries: [],
  selectedId: null,

  /**
   * Project raw orders (from the logistics store) into tracked deliveries.
   * Merges by id so in-flight simulation progress is preserved across refreshes.
   */
  loadTracking: (orders = [], hubs = [], riders = []) => {
    const incoming = (orders || [])
      .filter((o) => o.status !== 'Delivered' && o.status !== 'Cancelled')
      .map((o) => makeTracked(o, hubs, riders));

    set((state) => {
      const prev = Object.fromEntries(state.deliveries.map((d) => [d.id, d]));
      const merged = incoming.map((d) => {
        const before = prev[d.id];
        if (!before) return d;
        // Keep simulated progress/position; reflect latest status/rider from source.
        const status = before.status === 'Delivered' ? 'Delivered' : d.status;
        return { ...d, progress: before.progress, position: before.position, status, etaMinutes: status === 'Delivered' ? 0 : d.etaMinutes };
      });
      return { deliveries: merged };
    });
  },

  /** Track a single order (used by the customer "Track Order" view). */
  trackOrder: (order, hubs = []) => {
    const tracked = makeTracked(order, hubs);
    set({ deliveries: [tracked], selectedId: tracked.id });
  },

  selectDelivery: (id) => set({ selectedId: id }),

  /** Local optimistic assignment (the Dispatch tab also calls the real API). */
  assignRider: (id, riderId, riderName) =>
    set((state) => ({
      deliveries: state.deliveries.map((d) =>
        d.id === id
          ? { ...d, riderId, riderName: riderName || 'Assigned Rider', status: 'In Transit', progress: d.progress || 0.1 }
          : d
      ),
    })),

  markDelivered: (id) =>
    set((state) => ({
      deliveries: state.deliveries.map((d) =>
        d.id === id ? { ...d, status: 'Delivered', progress: 1, position: d.consumer, etaMinutes: 0 } : d
      ),
    })),

  /** Production seam: feed real GPS coordinates from a WebSocket or HTTP snapshot. */
  applyRealtime: (id, lat, lng, etaMinutes = null) =>
    set((state) => ({
      deliveries: state.deliveries.map((d) =>
        d.id === id
          ? {
              ...d,
              position: { lat, lng },
              ...(etaMinutes != null ? { etaMinutes } : {}),
            }
          : d
      ),
    })),

  /** Fetch live tracking snapshot from FastAPI backend */
  fetchLiveTracking: async (orderId) => {
    try {
      const data = await api.orders.getTracking(orderId);
      if (data) {
        set((state) => ({
          deliveries: state.deliveries.map((d) => {
            if (d.id !== orderId) return d;
            const updates = { ...d };
            if (data.status) updates.status = data.status;
            if (data.eta_minutes != null) updates.etaMinutes = data.eta_minutes;
            if (data.driver?.latitude && data.driver?.longitude) {
              updates.position = { lat: data.driver.latitude, lng: data.driver.longitude };
            }
            if (data.driver?.name) updates.riderName = data.driver.name;
            return updates;
          }),
        }));
      }
    } catch {
      // Graceful fallback to simulation
    }
  },

  startSimulation: () => {
    if (timer) return;
    timer = setInterval(() => {
      set((state) => ({
        deliveries: state.deliveries.map((d) => {
          if (d.status !== 'In Transit') return d;
          const progress = Math.min(1, d.progress + SIM_STEP);
          if (progress >= 1) {
            return { ...d, progress: 1, position: d.consumer, status: 'Delivered', etaMinutes: 0 };
          }
          return {
            ...d,
            progress,
            position: interp(d.route, progress),
            etaMinutes: Math.max(1, Math.round((1 - progress) * BASE_ETA)),
          };
        }),
      }));
    }, 1000);
  },

  stopSimulation: () => {
    if (timer) {
      clearInterval(timer);
      timer = null;
    }
  },
}));

export default useTrackingStore;
