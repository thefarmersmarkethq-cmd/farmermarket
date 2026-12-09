import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import useLogisticsStore from '../stores/useLogisticsStore';
import useTrackingStore from '../stores/useTrackingStore';
import useAuthStore from '../stores/useAuthStore';
import LiveMap from '../components/tracking/LiveMap';
import OrderQueueTab from '../components/dashboard/logist/OrderQueueTab';
import LogistRidersTab from '../components/dashboard/logist/LogistRidersTab';
import LogistProfileTab from '../components/dashboard/logist/LogistProfileTab';
import DeliveryHistoryTab from '../components/dashboard/logist/DeliveryHistoryTab';

const LOGIST_DASHBOARD_BASE = '/dashboard/logist';
const LOGIST_TABS = [
  { id: 'map', label: 'Map', slug: '' },
  { id: 'dispatch', label: 'Dispatch', slug: 'dispatch' },
  { id: 'history', label: 'History', slug: 'history' },
  { id: 'fleet', label: 'Fleet', slug: 'fleet' },
  { id: 'profile', label: 'Profile', slug: 'profile' },
];

const getTabFromPath = (path) => {
  const seg = path.split('/').filter(Boolean);
  const slug = seg[seg.length - 1];
  const match = LOGIST_TABS.find((t) => t.slug === slug);
  return match ? match.id : 'map';
};

const getPathForTab = (tabId) => {
  const tab = LOGIST_TABS.find((t) => t.id === tabId);
  return tab ? (tab.slug ? `${LOGIST_DASHBOARD_BASE}/${tab.slug}` : LOGIST_DASHBOARD_BASE) : LOGIST_DASHBOARD_BASE;
};

const statusPill = (status) => {
  const map = {
    Processing: 'bg-surface-container-high text-on-surface-variant',
    'Picked Up': 'bg-secondary-container text-on-secondary-container',
    'In Transit': 'bg-primary-container text-on-primary-container',
    Delivered: 'bg-secondary text-on-secondary',
    Cancelled: 'bg-error-container text-on-error-container',
  };
  return `text-[11px] font-body font-bold px-2.5 py-1 rounded-full ${map[status] || map.Processing}`;
};

const LogistDashboard = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const {
    orders, hubs, riders,
    loading, error,
    fetchLogisticsData,
    assignRider, addRider, updateRider, removeRider,
    verifyRiderKYC,
    fulfillOrder,
  } = useLogisticsStore();
  // Alias: LogistRidersTab expects onDeleteRider prop name
  const deleteRider = removeRider;

  const {
    deliveries, selectedId,
    loadTracking, trackOrder, selectDelivery, assignRider: assignRiderTrack, markDelivered,
    startSimulation, stopSimulation,
  } = useTrackingStore();

  const [activeTab, setActiveTab] = useState(() => getTabFromPath(location.pathname));

  useEffect(() => {
    setActiveTab(getTabFromPath(location.pathname));
  }, [location.pathname]);

  useEffect(() => {
    fetchLogisticsData();
  }, [fetchLogisticsData]);

  useEffect(() => {
    loadTracking(orders, hubs, riders);
  }, [orders, hubs, riders, loadTracking]);

  useEffect(() => {
    startSimulation();
    const id = setInterval(() => { fetchLogisticsData(); }, 30000);
    return () => { stopSimulation(); clearInterval(id); };
  }, [startSimulation, stopSimulation, fetchLogisticsData]);

  useEffect(() => { window.scrollTo(0, 0); }, [activeTab]);

  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    navigate(getPathForTab(tabId));
  };

  const inTransit = useMemo(
    () => deliveries.filter((d) => d.status === 'In Transit' || d.status === 'Picked Up'),
    [deliveries]
  );
  const queue = useMemo(
    () => deliveries.filter((d) => d.status === 'Processing'),
    [deliveries]
  );
  const handleAssign = async (orderId, riderId) => {
    const res = await assignRider(riderId, orderId);
    if (res?.ok === false) return;
    assignRiderTrack(orderId, riderId, riders.find((r) => r.id === riderId)?.name);
  };

  const handleMarkDelivered = async (id) => {
    try {
      // Pass full order so fulfillOrder can free the assigned rider
      const order = orders.find((o) => o.id === id) || { id };
      const res = await fulfillOrder(order);
      if (res?.ok === false) return;
      markDelivered(id);
    } catch {}
  };

  const refreshAll = () => { fetchLogisticsData(); };

  const tabComponents = {
    map: (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <LiveMap deliveries={inTransit} selectedId={selectedId} onSelect={selectDelivery} className="h-[420px] lg:h-[560px]" />
        </div>
        <div className="lg:col-span-1">
          <div className="p-4 rounded-3xl bg-white border border-outline-variant/20 shadow-level-1 h-[420px] lg:h-[560px] overflow-y-auto">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-bold text-on-surface">Live deliveries</h3>
              <span className="text-xs text-on-surface-variant font-body">{inTransit.length} active</span>
            </div>
            {inTransit.length === 0 ? (
              <p className="text-sm text-on-surface-variant font-body">No goods in transit right now.</p>
            ) : (
              <div className="space-y-2">
                {inTransit.map((d) => (
                  <button
                    key={d.id}
                    onClick={() => selectDelivery(d.id)}
                    className={`w-full text-left p-3 rounded-2xl border transition-all font-body ${
                      selectedId === d.id ? 'border-primary bg-primary-container/40' : 'border-outline-variant/20 hover:border-primary/40'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display font-bold text-on-surface">{d.id}</span>
                      <span className={statusPill(d.status)}>{d.status}</span>
                    </div>
                    {/* Fix: progress is 0..1 float — multiply by 100 */}
                    <p className="text-xs text-on-surface-variant mt-1 truncate">{d.customerName} · {Math.round((d.progress || 0) * 100)}%</p>
                    <div className="flex items-center justify-between mt-2">
                      {/* Fix: store sets etaMinutes not eta */}
                      <span className="text-[11px] text-on-surface-variant">ETA {d.etaMinutes != null ? `${Math.round(d.etaMinutes)} min` : '—'}</span>
                      {d.status !== 'Delivered' && (
                        <span onClick={(e) => { e.stopPropagation(); handleMarkDelivered(d.id); }} className="text-[11px] font-bold text-secondary px-2 py-1 rounded-full bg-secondary-container">
                          Mark Delivered
                        </span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    ),
    dispatch: (
      <OrderQueueTab
        deliveries={queue}
        riders={riders}
        loading={loading}
        error={error}
        onRefresh={refreshAll}
        onAssignRider={handleAssign}
        onSelectDelivery={selectDelivery}
        selectedId={selectedId}
        title="Dispatch Queue"
        emptyText="No orders waiting for a rider."
      />
    ),
    // Fix: wire the fully-built DeliveryHistoryTab that was previously orphaned (never mounted)
    history: (
      <DeliveryHistoryTab
        historyOrders={orders}
        loading={loading}
        error={error}
        onRetry={refreshAll}
      />
    ),
    fleet: <LogistRidersTab riders={riders} hubs={hubs} loading={loading} error={error} onAddRider={addRider} onUpdateRider={updateRider} onDeleteRider={deleteRider} onVerifyKYC={verifyRiderKYC} onRetry={fetchLogisticsData} readOnly={false} />,
    profile: <LogistProfileTab hubs={hubs} profile={{ name: user?.full_name || 'Dispatch Lead', email: user?.email || 'dispatch@farmersmarketltd.com', phone: user?.phone || '+234 801 000 0000', hub_id: hubs[0]?.id || '' }} />,
  };

  const handleLogout = async () => {
    await useAuthStore.getState().logout();
    navigate('/logist-login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-background font-body pb-24 md:pb-8">
      <div className="max-w-6xl mx-auto px-4 pt-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-display font-bold text-2xl text-on-surface">Dispatch Control</h1>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-primary-container text-on-primary-container">
                Manager
              </span>
            </div>
            <p className="text-sm text-on-surface-variant">Live goods tracking, fleet & rider coordination</p>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
            <button
              onClick={() => navigate('/dashboard/rider')}
              className="px-3.5 py-2 rounded-xl bg-secondary-container text-on-secondary-container font-body font-bold text-xs hover:bg-secondary hover:text-white transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
              title="Switch to Rider Portal"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="1" y="3" width="15" height="13"></rect>
                <polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon>
                <circle cx="5.5" cy="18.5" r="2.5"></circle>
                <circle cx="18.5" cy="18.5" r="2.5"></circle>
              </svg>
              <span>Rider Portal</span>
            </button>

            <div className="flex items-center gap-3 text-right bg-white px-4 py-2 rounded-2xl border border-outline-variant/20 shadow-sm">
              <div>
                <p className="font-display font-bold text-on-surface text-base leading-none">{inTransit.length}</p>
                <p className="text-[10px] text-on-surface-variant font-medium mt-0.5">In transit</p>
              </div>
              <div className="w-px h-6 bg-outline-variant/40" />
              <div>
                <p className="font-display font-bold text-on-surface text-base leading-none">{riders.filter((r) => r.status === 'online' || r.status === 'Active').length}</p>
                <p className="text-[10px] text-on-surface-variant font-medium mt-0.5">Available</p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="px-3.5 py-2 rounded-xl bg-error/10 hover:bg-error/20 text-error font-body font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer"
              title="Sign Out"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                <polyline points="16 17 21 12 16 7"></polyline>
                <line x1="21" y1="12" x2="9" y2="12"></line>
              </svg>
              <span>Logout</span>
            </button>
          </div>
        </div>

        <div className="flex gap-2 mb-5 overflow-x-auto no-scrollbar">
          {LOGIST_TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => handleTabChange(t.id)}
              className={`px-5 py-2.5 rounded-full font-body font-bold text-sm whitespace-nowrap transition-all cursor-pointer ${
                activeTab === t.id ? 'bg-primary text-white shadow-level-1' : 'bg-white text-on-surface-variant border border-outline-variant/20 hover:border-primary/40'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tabComponents[activeTab]}
      </div>
    </div>
  );
};

export default LogistDashboard;
