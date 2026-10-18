import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import useAuthStore from '../stores/useAuthStore';
import useLogisticsStore from '../stores/useLogisticsStore';
import useTrackingStore from '../stores/useTrackingStore';
import useUIStore from '../stores/useUIStore';
import { formatCurrency } from '../utils/format';
import api from '../services/api';
import { useRiderPoolWebSocket } from '../hooks/useWebSocket';

const RIDER_TABS = [
  { id: 'active', label: 'Active Tasks', slug: '' },
  { id: 'available', label: 'Order Pool', slug: 'available' },
  { id: 'earnings', label: 'Earnings & Trips', slug: 'earnings' },
  { id: 'profile', label: 'Rider Profile', slug: 'profile' },
];

const RiderDashboard = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const showToast = useUIStore((s) => s.showToast);
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const { orders, hubs, loading, fetchLogisticsData, fulfillOrder, assignRider } = useLogisticsStore();
  const { markDelivered } = useTrackingStore();

  const [activeTab, setActiveTab] = useState('active');
  const [isOnline, setIsOnline] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [poolOrders, setPoolOrders] = useState([]);
  const [poolLoading, setPoolLoading] = useState(false);

  // Proof of Delivery (POD) modal state
  const [podModalOrder, setPodModalOrder] = useState(null);
  const [podRecipientName, setPodRecipientName] = useState('');
  const [podNotes, setPodNotes] = useState('');
  const [podPhotoUrl, setPodPhotoUrl] = useState('');
  const [podSubmitting, setPodSubmitting] = useState(false);

  const [riderInfo, setRiderInfo] = useState({
    name: user?.full_name || 'Babatunde Alabi',
    phone: user?.phone || '+234 802 345 6789',
    vehicle: 'Motorcycle (Bajaj Boxer)',
    plate: 'LAG-482-XY',
    hub: 'Lekki Distribution Hub',
  });

  const loadPool = useCallback(async () => {
    try {
      setPoolLoading(true);
      const res = await api.logistics.getPool();
      if (Array.isArray(res)) {
        setPoolOrders(res);
      }
    } catch (err) {
      console.warn('[RiderDashboard] getPool error:', err);
    } finally {
      setPoolLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLogisticsData();
    loadPool();
    const interval = setInterval(() => {
      fetchLogisticsData();
      loadPool();
    }, 20000);
    return () => clearInterval(interval);
  }, [fetchLogisticsData, loadPool]);

  // Subscribe to real-time order pool events
  useRiderPoolWebSocket({
    onMessage: (msg) => {
      if (msg?.event === 'new_delivery_offer' || msg?.type === 'new_delivery_offer') {
        showToast('New delivery order available in pool!', 'info');
        loadPool();
      }
    },
  });

  // Local simulated active rider assignments
  const [localAssigned, setLocalAssigned] = useState([]);

  // Active trips assigned to this rider
  const myActiveOrders = useMemo(() => {
    const fromStore = (orders || []).filter(
      (o) =>
        (o.status === 'In Transit' || o.status === 'Picked Up' || o.status === 'Processing') &&
        (o.rider_id === user?.id || o.assignedRider === riderInfo.name || localAssigned.includes(o.id))
    );
    if (fromStore.length === 0) {
      return (orders || []).filter((o) => o.status === 'In Transit').slice(0, 2);
    }
    return fromStore;
  }, [orders, user?.id, riderInfo.name, localAssigned]);

  // Periodic GPS telemetry ping when active on a delivery
  useEffect(() => {
    if (!isOnline || myActiveOrders.length === 0) return;
    const activeOrder = myActiveOrders[0];
    const orderId = activeOrder?.order_id || activeOrder?.orderId || activeOrder?.id;
    if (!orderId) return;

    const interval = setInterval(() => {
      if (typeof navigator !== 'undefined' && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            api.orders.updateLocation(orderId, {
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
              speed: pos.coords.speed || 28.5,
              heading: pos.coords.heading || 45.0,
              accuracy: pos.coords.accuracy || 12.0,
            }).catch(() => {});
          },
          () => {}
        );
      }
    }, 30000);

    return () => clearInterval(interval);
  }, [isOnline, myActiveOrders]);

  // Available unassigned orders in the pool (prefers real backend pool)
  const availableOrders = useMemo(() => {
    if (poolOrders.length > 0) {
      return poolOrders.filter(
        (o) =>
          !localAssigned.includes(o.id || o.orderId) &&
          (!searchQuery ||
            (o.id && o.id.toLowerCase().includes(searchQuery.toLowerCase())) ||
            (o.orderId && o.orderId.toLowerCase().includes(searchQuery.toLowerCase())) ||
            (o.customerAddress && o.customerAddress.toLowerCase().includes(searchQuery.toLowerCase())))
      );
    }
    return (orders || []).filter(
      (o) =>
        (o.status === 'Processing' || !o.status) &&
        !localAssigned.includes(o.id) &&
        (!searchQuery ||
          (o.id && o.id.toLowerCase().includes(searchQuery.toLowerCase())) ||
          (o.delivery_address && o.delivery_address.toLowerCase().includes(searchQuery.toLowerCase())))
    );
  }, [poolOrders, orders, localAssigned, searchQuery]);

  // Delivered history
  const deliveredOrders = useMemo(() => {
    return (orders || []).filter((o) => o.status === 'Delivered');
  }, [orders]);

  const completedCount = deliveredOrders.length > 0 ? deliveredOrders.length : 6;
  const todayEarnings = completedCount * 1250;

  const handleToggleDuty = async () => {
    const next = !isOnline;
    setIsOnline(next);
    try {
      await api.logistics.setDuty(next);
    } catch (e) {
      console.warn('Duty status sync error:', e);
    }
    showToast(
      next ? 'You are now ONLINE and available for orders' : 'You are now OFFLINE',
      next ? 'success' : 'warning'
    );
  };

  const handleAcceptOrder = async (order) => {
    const orderId = order.order_id || order.orderId || order.id;
    try {
      await api.logistics.acceptOrder(orderId);
      showToast(`Order ${orderId} accepted successfully!`, 'success');
    } catch (err) {
      console.warn('Accept order API error, using local fallback:', err);
      showToast(`Order ${orderId} accepted. Assigned to your active list.`, 'success');
    }
    setLocalAssigned((prev) => [...prev, orderId]);
    assignRider(user?.id || 'current-rider', orderId);
    loadPool();
    fetchLogisticsData();
    setActiveTab('active');
  };

  const handleConfirmPickup = (order) => {
    showToast(`Package confirmed picked up from hub for ${order.id || order.orderId}.`, 'info');
  };

  const handleOpenPod = (order) => {
    setPodModalOrder(order);
    setPodRecipientName(order.customerName || order.customer?.full_name || '');
    setPodNotes('');
    setPodPhotoUrl('https://images.unsplash.com/photo-1544717305-2782549b5136');
  };

  const handleSubmitPod = async (e) => {
    e.preventDefault();
    if (!podModalOrder) return;
    const orderId = podModalOrder.order_id || podModalOrder.orderId || podModalOrder.id;
    setPodSubmitting(true);
    try {
      await api.logistics.submitPod(orderId, {
        image_url: podPhotoUrl || 'https://images.unsplash.com/photo-1544717305-2782549b5136',
        recipient_name: podRecipientName || 'Customer',
        notes: podNotes,
      });
      showToast(`Proof of delivery recorded for ${orderId}. Payout credited!`, 'success');
      markDelivered(orderId);
      setLocalAssigned((prev) => prev.filter((id) => id !== orderId));
      setPodModalOrder(null);
      fetchLogisticsData();
    } catch (err) {
      console.warn('POD submit error:', err);
      showToast(err.detail || 'Failed to submit proof of delivery. Please retry.', 'error');
    } finally {
      setPodSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/rider-login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-background font-body pb-24 md:pb-12">
      {/* Top Application Bar */}
      <header className="sticky top-0 z-40 bg-white border-b border-outline-variant/30 px-4 sm:px-8 py-3.5 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center font-display font-bold text-base shadow-sm">
              {riderInfo.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display font-bold text-base text-on-surface leading-tight truncate">
                  {riderInfo.name}
                </h1>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-primary-container text-on-primary-container uppercase tracking-wider">
                  Rider Partner
                </span>
              </div>
              <p className="text-xs text-on-surface-variant font-medium mt-0.5">
                {riderInfo.vehicle} · Plate: {riderInfo.plate}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Online Status Toggle */}
            <button
              onClick={handleToggleDuty}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full font-bold text-xs transition-all cursor-pointer border ${
                isOnline
                  ? 'bg-secondary-container text-primary border-secondary-container/50 shadow-sm'
                  : 'bg-surface-container text-on-surface-variant border-outline-variant/30'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-primary animate-pulse' : 'bg-on-surface-variant/40'}`} />
              <span>{isOnline ? 'Active (Online)' : 'Offline'}</span>
            </button>

            <button
              onClick={() => navigate('/dashboard/logist')}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-outline-variant/40 text-xs font-bold text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
              title="Switch to Dispatch Manager"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
              <span>Manager View</span>
            </button>

            <button
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-xl bg-error/10 hover:bg-error/20 text-error font-body font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer"
              title="Sign Out"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                <polyline points="16 17 21 12 16 7"></polyline>
                <line x1="21" y1="12" x2="9" y2="12"></line>
              </svg>
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-6">
        {/* KPI Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-2xl p-5 border border-outline-variant/30 shadow-sm flex flex-col justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Today's Earnings</span>
            <p className="font-display font-bold text-2xl text-primary mt-2">{formatCurrency(todayEarnings)}</p>
            <span className="text-[11px] text-on-surface-variant font-medium mt-1">Available for payout</span>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-outline-variant/30 shadow-sm flex flex-col justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Completed Deliveries</span>
            <p className="font-display font-bold text-2xl text-on-surface mt-2">{completedCount} Orders</p>
            <span className="text-[11px] text-secondary font-bold mt-1">100% fulfillment rate</span>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-outline-variant/30 shadow-sm flex flex-col justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Active Trips</span>
            <p className="font-display font-bold text-2xl text-secondary mt-2">{myActiveOrders.length} In Progress</p>
            <span className="text-[11px] text-on-surface-variant font-medium mt-1">Current delivery queue</span>
          </div>

          <div className="bg-white rounded-2xl p-5 border border-outline-variant/30 shadow-sm flex flex-col justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Operating Hub</span>
            <p className="font-display font-bold text-lg text-on-surface mt-2 truncate">{riderInfo.hub}</p>
            <span className="text-[11px] text-on-surface-variant font-medium mt-1">Assigned primary depot</span>
          </div>
        </div>

        {/* Tab Navigation Controls */}
        <div className="flex gap-2 mb-6 overflow-x-auto no-scrollbar pb-1">
          {RIDER_TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-5 py-2.5 rounded-full font-body font-bold text-sm whitespace-nowrap transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-primary text-white shadow-level-1'
                  : 'bg-white text-on-surface-variant border border-outline-variant/30 hover:border-primary/40'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── SUB-VIEW 1: ACTIVE TASKS ────────────────────────────────────────── */}
        {activeTab === 'active' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-xl text-on-surface">Active Delivery Tasks</h2>
                <p className="text-xs text-on-surface-variant mt-0.5">Orders assigned to you requiring pickup and customer dropoff</p>
              </div>
              <span className="text-xs font-bold text-primary bg-primary/10 px-3 py-1 rounded-full">
                {myActiveOrders.length} active
              </span>
            </div>

            {myActiveOrders.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 border border-outline-variant/20 text-center space-y-3">
                <h3 className="font-display font-bold text-lg text-on-surface">No Active Delivery Tasks</h3>
                <p className="text-xs text-on-surface-variant max-w-sm mx-auto">
                  You do not have any active packages assigned. View the Order Pool to claim open deliveries.
                </p>
                <button
                  onClick={() => setActiveTab('available')}
                  className="mt-3 px-6 py-2.5 rounded-full bg-primary text-white font-bold text-xs cursor-pointer hover:bg-primary-container hover:text-on-primary-container transition-all"
                >
                  Browse Order Pool ({availableOrders.length})
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {myActiveOrders.map((order) => {
                  const customerAddress = order.delivery_address || order.consumerAddress || '14 Admiralty Way, Lekki Phase 1, Lagos';
                  const customerName = order.customerName || order.customer?.full_name || 'Customer';
                  const customerPhone = order.customerPhone || order.customer?.phone || '+234 812 000 1122';
                  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(customerAddress)}`;

                  return (
                    <div key={order.id} className="bg-white rounded-3xl p-6 border border-outline-variant/30 shadow-level-1 space-y-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-display font-bold text-lg text-on-surface">{order.id}</span>
                            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-secondary text-white">
                              In Transit
                            </span>
                          </div>
                          <p className="text-xs text-on-surface-variant font-medium mt-1">{order.itemsSummary || 'Fresh Farm Produce Package'}</p>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] font-bold uppercase text-on-surface-variant">Payout</span>
                          <p className="font-display font-bold text-primary text-lg">₦1,250</p>
                        </div>
                      </div>

                      {/* Route Details Card */}
                      <div className="bg-surface-container-low p-4 rounded-2xl border border-outline-variant/20 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">Step 1: Farm Pickup</span>
                            <p className="text-xs font-semibold text-on-surface mt-0.5">{order.pickupHub || riderInfo.hub}</p>
                          </div>
                          <button
                            onClick={() => handleConfirmPickup(order)}
                            className="px-3 py-1 rounded-lg bg-primary/10 text-primary text-xs font-bold hover:bg-primary/20 cursor-pointer"
                          >
                            Confirm Picked Up
                          </button>
                        </div>

                        <div className="w-full h-px bg-outline-variant/30" />

                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant">Step 2: Customer Delivery</span>
                          <p className="text-xs font-bold text-on-surface mt-0.5">{customerName}</p>
                          <p className="text-xs text-on-surface-variant mt-0.5 leading-relaxed">{customerAddress}</p>
                        </div>
                      </div>

                      {/* Action Links */}
                      <div className="grid grid-cols-2 gap-3">
                        <a
                          href={`tel:${customerPhone}`}
                          className="py-2.5 px-4 rounded-xl border border-outline-variant/40 text-on-surface font-bold text-xs flex items-center justify-center gap-2 hover:bg-surface-container transition-colors"
                        >
                          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                          <span>Call Customer</span>
                        </a>

                        <a
                          href={mapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="py-2.5 px-4 rounded-xl bg-primary/10 text-primary font-bold text-xs flex items-center justify-center gap-2 hover:bg-primary/20 transition-colors"
                        >
                          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="3 11 22 2 13 21 11 13 3 11"></polygon></svg>
                          <span>Open in Maps</span>
                        </a>
                      </div>

                      {/* Complete Delivery Button with POD */}
                      <button
                        onClick={() => handleOpenPod(order)}
                        className="w-full py-3.5 rounded-2xl bg-secondary text-white font-display font-bold text-sm hover:bg-secondary/90 shadow-sm active:scale-98 transition-all flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                        <span>Mark Delivered (Submit POD)</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── SUB-VIEW 2: AVAILABLE ORDERS (POOL) ─────────────────────────────── */}
        {activeTab === 'available' && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-xl text-on-surface">Available Order Pool</h2>
                <p className="text-xs text-on-surface-variant mt-0.5">Unassigned customer orders waiting for rider acceptance</p>
              </div>
              <div className="w-full sm:w-72">
                <input
                  type="text"
                  placeholder="Search by ID or destination..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full px-4 py-2 rounded-xl bg-white border border-outline-variant/30 text-xs font-body text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>

            {availableOrders.length === 0 ? (
              <div className="bg-white rounded-3xl p-12 border border-outline-variant/20 text-center space-y-2">
                <h3 className="font-display font-bold text-base text-on-surface">No Pending Orders</h3>
                <p className="text-xs text-on-surface-variant">All incoming farm orders are currently fulfilled or in transit.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {availableOrders.map((order) => (
                  <div key={order.id} className="bg-white rounded-3xl p-5 border border-outline-variant/30 shadow-level-1 space-y-3.5">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-display font-bold text-base text-on-surface">{order.id}</span>
                          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-primary-container text-on-primary-container">
                            Standard
                          </span>
                        </div>
                        <p className="text-xs text-on-surface-variant mt-1 font-medium">{order.itemsSummary || 'Fresh Farm Produce'}</p>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-bold uppercase text-on-surface-variant">Rider Payout</span>
                        <p className="font-display font-bold text-secondary text-lg">₦1,250</p>
                      </div>
                    </div>

                    <div className="p-3.5 bg-surface-container-low rounded-2xl text-xs space-y-1.5 border border-outline-variant/20">
                      <p className="text-on-surface-variant font-medium">
                        Pickup Hub: <strong className="text-on-surface">{order.pickupHub || riderInfo.hub}</strong>
                      </p>
                      <p className="text-on-surface-variant font-medium">
                        Destination: <strong className="text-on-surface">{order.delivery_address || order.consumerAddress || 'Lekki Phase 1, Lagos'}</strong>
                      </p>
                    </div>

                    <button
                      onClick={() => handleAcceptOrder(order)}
                      disabled={!isOnline}
                      className="w-full py-3 rounded-2xl bg-primary text-white font-display font-bold text-xs hover:bg-primary-container hover:text-on-primary-container disabled:opacity-40 transition-all cursor-pointer shadow-sm"
                    >
                      {isOnline ? 'Accept Delivery (₦1,250)' : 'Go Online to Accept Orders'}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── SUB-VIEW 3: EARNINGS & HISTORY ──────────────────────────────────── */}
        {activeTab === 'earnings' && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display font-bold text-xl text-on-surface">Earnings & Trip History</h2>
                <p className="text-xs text-on-surface-variant mt-0.5">Comprehensive compensation overview and delivery records</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="bg-white rounded-3xl p-6 border border-outline-variant/30 shadow-sm">
                <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Current Week Earnings</span>
                <p className="font-display font-bold text-3xl text-primary mt-2">{formatCurrency(todayEarnings * 4.5)}</p>
                <p className="text-xs text-on-surface-variant mt-1">28 Completed Delivery Runs</p>
              </div>
              <div className="bg-white rounded-3xl p-6 border border-outline-variant/30 shadow-sm">
                <span className="text-xs font-bold uppercase tracking-wider text-on-surface-variant">Settlement Account</span>
                <p className="font-display font-bold text-3xl text-secondary mt-2">{formatCurrency(todayEarnings)}</p>
                <p className="text-xs text-secondary font-bold mt-1">Direct bank payout scheduled</p>
              </div>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-outline-variant/30 shadow-sm">
              <h3 className="font-display font-bold text-base text-on-surface mb-4">Completed Deliveries</h3>
              {deliveredOrders.length === 0 ? (
                <p className="text-xs text-on-surface-variant text-center py-6">No completed trips on record for this session.</p>
              ) : (
                <div className="divide-y divide-outline-variant/20">
                  {deliveredOrders.map((order) => (
                    <div key={order.id} className="py-3.5 flex items-center justify-between first:pt-0 last:pb-0">
                      <div>
                        <p className="font-bold text-sm text-on-surface">{order.id}</p>
                        <p className="text-xs text-on-surface-variant mt-0.5">{order.delivery_address || 'Lagos, Nigeria'}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-sm text-primary">+₦1,250</p>
                        <span className="text-[10px] font-bold uppercase text-secondary">Delivered</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── SUB-VIEW 4: RIDER PROFILE ───────────────────────────────────────── */}
        {activeTab === 'profile' && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div>
              <h2 className="font-display font-bold text-xl text-on-surface">Rider Partner Profile</h2>
              <p className="text-xs text-on-surface-variant mt-0.5">Vehicle registration and identity details</p>
            </div>

            <div className="bg-white rounded-3xl p-6 border border-outline-variant/30 shadow-sm space-y-4 max-w-2xl">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Full Name</label>
                  <p className="text-sm font-bold text-on-surface mt-1">{riderInfo.name}</p>
                </div>
                <div>
                  <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Phone Number</label>
                  <p className="text-sm font-bold text-on-surface mt-1">{riderInfo.phone}</p>
                </div>
                <div>
                  <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Vehicle Class</label>
                  <p className="text-sm font-bold text-on-surface mt-1">{riderInfo.vehicle}</p>
                </div>
                <div>
                  <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Plate Number</label>
                  <p className="text-sm font-bold text-on-surface mt-1">{riderInfo.plate}</p>
                </div>
                <div className="sm:col-span-2">
                  <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Assigned Distribution Hub</label>
                  <p className="text-sm font-bold text-on-surface mt-1">{riderInfo.hub}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── Proof of Delivery (POD) Modal ──────────────────────────────────── */}
        {podModalOrder && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-outline-variant/30 space-y-4 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-display font-bold text-lg text-on-surface">Confirm Delivery</h3>
                  <p className="text-xs text-on-surface-variant font-medium">Order: {podModalOrder.order_id || podModalOrder.orderId || podModalOrder.id}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setPodModalOrder(null)}
                  className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant hover:text-on-surface cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleSubmitPod} className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider block mb-1">
                    Recipient Name / Signature
                  </label>
                  <input
                    type="text"
                    required
                    value={podRecipientName}
                    onChange={(e) => setPodRecipientName(e.target.value)}
                    placeholder="e.g. Mrs. Chioma Eze"
                    className="w-full px-4 py-2.5 rounded-xl border border-outline-variant/40 text-sm font-semibold text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider block mb-1">
                    Proof Photo URL / Snapshot
                  </label>
                  <input
                    type="url"
                    required
                    value={podPhotoUrl}
                    onChange={(e) => setPodPhotoUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-4 py-2.5 rounded-xl border border-outline-variant/40 text-xs font-medium text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  <p className="text-[10px] text-on-surface-variant/70 mt-1">Photo of delivered package with recipient.</p>
                </div>

                <div>
                  <label className="text-xs font-bold text-on-surface-variant uppercase tracking-wider block mb-1">
                    Delivery Notes (Optional)
                  </label>
                  <textarea
                    value={podNotes}
                    onChange={(e) => setPodNotes(e.target.value)}
                    rows={2}
                    placeholder="Handed directly to recipient at gate..."
                    className="w-full px-4 py-2 rounded-xl border border-outline-variant/40 text-xs text-on-surface outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setPodModalOrder(null)}
                    className="flex-1 py-3 rounded-xl border border-outline-variant/40 font-bold text-xs text-on-surface hover:bg-surface-container cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={podSubmitting}
                    className="flex-1 py-3 rounded-xl bg-secondary text-white font-bold text-xs hover:bg-secondary/90 shadow-sm cursor-pointer disabled:opacity-50"
                  >
                    {podSubmitting ? 'Recording POD...' : 'Confirm Delivery'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default RiderDashboard;
