import React, { useEffect, useRef, useState } from 'react';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Skeleton from '../ui/Skeleton';
import EmptyState from '../ui/EmptyState';
import ErrorState from '../ui/ErrorState';
import useOrderStore from '../../stores/useOrderStore';
import useUIStore from '../../stores/useUIStore';
import useWebSocket from '../../hooks/useWebSocket';
import useTrackingStore from '../../stores/useTrackingStore';
import LiveMap from '../tracking/LiveMap';
import { formatCurrency } from '../../utils/format';
import ReportDisputeModal from './ReportDisputeModal';
const DEMO_MODE = import.meta.env.VITE_USE_MOCK === 'true' || import.meta.env.VITE_DEMO_MODE === 'true';

const OrdersTab = ({ onNavigate }) => {
  const selectedOrderForTracking = useOrderStore((s) => s.selectedOrderForTracking);
  const setSelectedOrderForTracking = useOrderStore((s) => s.setSelectedOrderForTracking);
  const orderFilter = useOrderStore((s) => s.orderFilter);
  const setOrderFilter = useOrderStore((s) => s.setOrderFilter);
  const getFilteredOrders = useOrderStore((s) => s.getFilteredOrders);
  const downloadReceipt = useOrderStore((s) => s.downloadReceipt);
  const cancelOrder = useOrderStore((s) => s.cancelOrder);
  const ORDER_FILTERS = useOrderStore((s) => s.ORDER_FILTERS);

  const loading = useUIStore((s) => s.loading);
  const showToast = useUIStore((s) => s.showToast);
  const ordersError = useOrderStore((s) => s.ordersError);
  const clearOrdersError = useOrderStore((s) => s.clearOrdersError);
  const fetchCustomerOrders = useOrderStore((s) => s.fetchCustomerOrders);
  const filteredOrders = getFilteredOrders();
  const [disputeOrder, setDisputeOrder] = useState(null);

  // ── Shared live-goods tracking (customer "Track Order" view) ──────────
  const trackOrder = useTrackingStore((s) => s.trackOrder);
  const startSimulation = useTrackingStore((s) => s.startSimulation);
  const stopSimulation = useTrackingStore((s) => s.stopSimulation);
  const trackedDeliveries = useTrackingStore((s) => s.deliveries);

  // ── WebSocket for live order tracking ─────────────────────────────────
  const { status: wsStatus, lastMessage: wsMessage, connect: wsConnect, disconnect: wsDisconnect } = useWebSocket(
    selectedOrderForTracking ? `/ws/orders/${selectedOrderForTracking.id}` : '',
    { autoConnect: false }
  );

  // Fetch orders on mount
  useEffect(() => {
    fetchCustomerOrders();
  }, [fetchCustomerOrders]);

  useEffect(() => {
    if (selectedOrderForTracking) {
      wsConnect();
      return () => wsDisconnect();
    }
  }, [selectedOrderForTracking?.id, wsConnect, wsDisconnect]);

  useEffect(() => {
    if (wsMessage && wsMessage.status) {
      showToast(`Order status updated to: ${wsMessage.status}`, 'info');

      // Update orders in store
      const store = useOrderStore.getState();
      const updatedOrders = store.orders.map((o) =>
        o.id === selectedOrderForTracking.id
          ? { ...o, status: wsMessage.status }
          : o
      );
      store.setOrders(updatedOrders);

      // Update tracked order details (setter takes an object, not an updater fn)
      const current = useOrderStore.getState().selectedOrderForTracking;
      setSelectedOrderForTracking(current ? { ...current, status: wsMessage.status } : null);
    }
  }, [wsMessage, selectedOrderForTracking?.id, setSelectedOrderForTracking, showToast]);

  const prevWsStatusRef = useRef(wsStatus);
  useEffect(() => {
    if (prevWsStatusRef.current === 'connected' && wsStatus === 'disconnected') {
      showToast('Live order tracking disconnected. Attempting to reconnect...', 'warning');
    }
    if (wsStatus === 'connected' && selectedOrderForTracking) {
      showToast('Live tracking connected.', 'success');
    }
    prevWsStatusRef.current = wsStatus;
  }, [wsStatus, showToast, selectedOrderForTracking]);

  useEffect(() => {
    if (selectedOrderForTracking) {
      trackOrder(selectedOrderForTracking);
      if (DEMO_MODE) startSimulation();
    } else {
      stopSimulation();
    }
    return () => stopSimulation();
  }, [selectedOrderForTracking?.id, trackOrder, startSimulation, stopSimulation]);

  if (selectedOrderForTracking) {
    return (
      <div className="animate-in slide-in-from-right duration-300">
        <button
          onClick={() => setSelectedOrderForTracking(null)}
          type="button"
          className="flex items-center gap-2 text-primary font-bold mb-6 hover:underline outline-none focus-visible:ring-2 rounded-sm cursor-pointer"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>
          Back to All Orders
        </button>

        <div className="bg-white rounded-2xl p-5 md:p-6 shadow-soft mb-6">
          <div className="flex justify-between items-start mb-8">
            <div>
              <p className="font-display font-bold text-lg text-on-surface">Tracking {selectedOrderForTracking.id}</p>
              <p className="font-body text-sm font-light text-on-surface-variant mt-1">Delivery updates will appear as your order progresses.</p>
            </div>
            <Badge variant="green">{selectedOrderForTracking.status}</Badge>
          </div>

          <div className="flex items-center justify-between relative mb-12 w-full max-w-2xl mx-auto px-2">
            <div className="absolute left-[10%] right-[10%] top-[40%] md:top-[45%] h-1 bg-surface z-0"></div>
            <div className="absolute left-[10%] top-[40%] md:top-[45%] h-1 bg-secondary-container z-0" style={{ width: selectedOrderForTracking.status === 'In Transit' ? '50%' : selectedOrderForTracking.status === 'Delivered' ? '100%' : '10%' }}></div>

            {[
              { label: 'Confirmed', state: 'completed' },
              { label: 'Packed', state: ['Packed', 'Ready for Pickup', 'In Transit', 'Delivered'].includes(selectedOrderForTracking.status) ? 'completed' : 'pending' },
              { label: 'In Transit', state: selectedOrderForTracking.status === 'In Transit' ? 'current' : selectedOrderForTracking.status === 'Delivered' ? 'completed' : 'pending' },
              { label: 'Delivered', state: selectedOrderForTracking.status === 'Delivered' ? 'current' : 'pending' },
            ].map((step) => (
              <div key={step.label} className="relative z-10 flex flex-col items-center gap-2">
                <div
                  className={`w-6 h-6 md:w-8 md:h-8 rounded-full flex items-center justify-center font-bold text-[10px] md:text-xs transition-colors ${
                    step.state === 'completed'
                      ? 'bg-secondary-container text-primary'
                      : step.state === 'current'
                        ? 'bg-secondary text-white ring-4 ring-secondary/20 animate-pulse'
                        : 'bg-surface border-2 border-surface text-on-surface-variant'
                  }`}
                >
                  {step.state === 'completed' ? '✓' : undefined}
                </div>
                <p className={`absolute -bottom-7 w-max text-[10px] md:text-xs font-medium text-center ${
                  step.state === 'completed'
                    ? 'text-on-surface'
                    : step.state === 'current'
                      ? 'text-secondary'
                      : 'text-on-surface-variant'
                }`}>{step.label}</p>
              </div>
            ))}
          </div>

          <div className="bg-surface/50 rounded-xl p-4 flex gap-3 items-start mt-12 md:mt-8">
            <svg className="w-5 h-5 stroke-primary flex-shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="1" y="3" width="15" height="13"></rect>
              <polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon>
              <circle cx="5.5" cy="18.5" r="2.5"></circle>
              <circle cx="18.5" cy="18.5" r="2.5"></circle>
            </svg>
            <div>
              <p className="font-body font-medium text-sm text-on-surface">Your order is {selectedOrderForTracking.status.toLowerCase()} — distribution hub</p>
              <p className="font-body text-xs font-light text-on-surface-variant mt-1">{selectedOrderForTracking.address}</p>
            </div>
          </div>
        </div>

        {DEMO_MODE ? <><p className="mb-2 text-xs text-on-surface-variant">Demo route preview · illustrative location</p><div className="w-full h-64 md:h-80 rounded-3xl overflow-hidden border border-outline-variant/30 shadow-level-1">
          <LiveMap single deliveries={trackedDeliveries} className="h-full" />
        </div></> : <p className="rounded-xl border border-outline-variant/40 bg-white p-5 text-sm text-on-surface-variant">Your order status updates here. Live courier location is not available yet.</p>}
      </div>
    );
  }

  return (
    <div className="animate-in fade-in duration-200">
      <div className="flex gap-6 border-b border-surface mb-6 overflow-x-auto no-scrollbar">
        {ORDER_FILTERS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setOrderFilter(tab)}
            className={`pb-3 font-body text-sm font-medium whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-secondary-container rounded-t-sm transition-colors min-h-[44px] cursor-pointer ${
              orderFilter === tab ? 'border-b-2 border-primary text-primary' : 'border-b-2 border-transparent text-on-surface-variant hover:text-on-surface'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {ordersError ? (
        <ErrorState
          variant="server"
          message={ordersError}
          onRetry={() => { clearOrdersError(); fetchCustomerOrders(); }}
        />
      ) : loading ? (
        <div className="flex flex-col gap-4">
          <Skeleton variant="order-row" count={4} />
        </div>
      ) : filteredOrders.length === 0 ? (
        <EmptyState
          title="No orders in this status"
          message="Switch filters or place a fresh order from the browse page."
          action={{ label: 'Browse Products', onClick: () => onNavigate && onNavigate('browse') }}
        />
      ) : (
        <div className="flex flex-col gap-4">
          {filteredOrders.map((order) => (
            <div key={order.id} className="bg-white rounded-2xl p-5 md:p-6 shadow-soft transition-shadow hover:shadow-card">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="font-display font-bold text-lg text-on-surface">Order {order.id}</p>
                  <p className="font-body text-xs text-on-surface-variant mt-0.5">Placed on {order.date}</p>
                </div>
                <span className={`text-[10px] font-medium px-2.5 py-1 rounded-full uppercase tracking-wider ${order.badge}`}>{order.status}</span>
              </div>

              <div className="flex flex-col gap-3 py-4 border-t border-b border-surface/60">
                {order.items.map((item, idx) => (
                  <div key={`${order.id}-${item.id || item.name}-${idx}`} className="flex justify-between items-center">
                    <p className="font-body text-sm text-on-surface">
                      <span className="font-medium">{item.qty}</span> × {item.name} <span className="text-on-surface-variant font-light ml-1">({formatCurrency(item.price)})</span>
                    </p>
                    <p className="font-body font-medium text-sm text-on-surface">{formatCurrency(item.sub)}</p>
                  </div>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mt-4 pt-1">
                <span className="font-display font-bold text-lg text-primary">{formatCurrency(order.total)}</span>
                <div className="flex flex-wrap gap-1.5 sm:gap-2 justify-start sm:justify-end">
                  <button
                    onClick={() => downloadReceipt(order)}
                    type="button"
                    className="font-body text-sm text-on-surface-variant font-medium hover:text-primary outline-none focus-visible:ring-2 focus-visible:ring-secondary-container rounded-sm px-2 min-h-[44px] flex items-center cursor-pointer"
                  >
                    Receipt
                  </button>
                  {order.status === 'Processing' && (
                    <button
                      onClick={async () => {
                        try {
                          await cancelOrder(order);
                          showToast('Order cancelled successfully.', 'success');
                        } catch (err) {
                          showToast(err.detail || 'Failed to cancel order. Please try again.', 'error');
                        }
                      }}
                      type="button"
                      className="font-body text-sm text-error font-bold hover:underline outline-none focus-visible:ring-2 focus-visible:ring-secondary-container rounded-sm px-2 min-h-[44px] flex items-center cursor-pointer"
                    >
                      Cancel Order
                    </button>
                  )}
                  {order.status !== 'Delivered' && (
                    <button
                      onClick={() => setSelectedOrderForTracking(order)}
                      type="button"
                      className="font-body text-sm text-primary font-bold hover:underline outline-none focus-visible:ring-2 focus-visible:ring-secondary-container rounded-sm px-2 min-h-[44px] flex items-center cursor-pointer"
                    >
                      Track Order
                    </button>
                  )}
                  {order.status !== 'Cancelled' && (
                    <button
                      onClick={() => setDisputeOrder(order)}
                      type="button"
                      className="font-body text-sm text-amber-700 font-medium hover:text-error outline-none focus-visible:ring-2 focus-visible:ring-secondary-container rounded-sm px-2 min-h-[44px] flex items-center cursor-pointer"
                    >
                      Report Issue
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Dispute Reporting Modal */}
      <ReportDisputeModal
        order={disputeOrder}
        isOpen={!!disputeOrder}
        onClose={() => setDisputeOrder(null)}
        onDisputeCreated={() => {
          fetchCustomerOrders();
        }}
      />
    </div>
  );
};

export default OrdersTab;
