import React from 'react';
import Badge from '../ui/Badge';
import Skeleton from '../ui/Skeleton';
import EmptyState from '../ui/EmptyState';
import ErrorState from '../ui/ErrorState';
import useProductStore from '../../stores/useProductStore';
import useOrderStore from '../../stores/useOrderStore';
import useWalletStore from '../../stores/useWalletStore';
import useUIStore from '../../stores/useUIStore';
import { formatCurrency } from '../../utils/format';

const HomeTab = ({ onNavigate }) => {
  const orders = useOrderStore((s) => s.orders);
  const setSelectedOrderForTracking = useOrderStore((s) => s.setSelectedOrderForTracking);
  const ordersError = useOrderStore((s) => s.ordersError);
  const clearOrdersError = useOrderStore((s) => s.clearOrdersError);
  const productsError = useProductStore((s) => s.error);
  const clearProductsError = useProductStore((s) => s.clearProductsError);
  const walletBalance = useWalletStore((s) => s.walletBalance);
  const fetchProducts = useProductStore((s) => s.fetchProducts);
  const fetchCustomerOrders = useOrderStore((s) => s.fetchCustomerOrders);
  const fetchWalletData = useWalletStore((s) => s.fetchWalletData);
  const loading = useUIStore((s) => s.loading);

  const error = productsError || ordersError;

  if (error) {
    return (
      <ErrorState
        variant="server"
        message={error}
        onRetry={() => {
          if (productsError) { clearProductsError(); fetchProducts(); }
          if (ordersError) { clearOrdersError(); fetchCustomerOrders(); }
        }}
      />
    );
  }

  if (loading) {
    return (
      <div className="animate-in fade-in duration-300">
        <Skeleton variant="stats-grid" count={4} />
        <div className="mt-12">
          <Skeleton variant="order-row" count={3} />
        </div>
      </div>
    );
  }

  return (
    <div className="animate-in fade-in duration-500 relative overflow-x-clip">
      <div className="absolute top-[-10%] right-[-5%] w-[500px] h-[500px] bg-secondary-container/5 rounded-full blur-[120px] pointer-events-none -z-10 animate-pulse"></div>
      <div className="absolute bottom-[20%] left-[-10%] w-[400px] h-[400px] bg-primary/5 rounded-full blur-[100px] pointer-events-none -z-10"></div>

      <div className="flex flex-col lg:flex-row gap-4 sm:gap-8 mb-6 sm:mb-10">
        <div className="flex-1 min-w-0">
          <div className="relative rounded-3xl sm:rounded-[2.5rem] bg-primary overflow-hidden min-h-[200px] sm:min-h-[240px] md:min-h-[260px] flex flex-col justify-end p-5 sm:p-8 md:p-10 shadow-level-2 group">
            <div className="absolute inset-0 z-0">
              <img src="/hero_farm.png" alt="Fresh farm harvest" className="w-full h-full object-cover grayscale brightness-[0.3] group-hover:scale-105 transition-transform duration-[4s]" />
              <div className="absolute inset-0 bg-gradient-to-t from-primary via-primary/50 to-transparent"></div>
            </div>
            <div className="relative z-10">
              <Badge variant="green" className="!bg-secondary-container/20 !text-secondary-container border border-secondary-container/30 mb-2.5 sm:mb-4 !normal-case !tracking-normal font-bold !text-[11px] sm:!text-xs">Seasonal Spotlight</Badge>
              <h2 className="font-display font-bold text-2xl sm:text-3xl md:text-4xl text-white tracking-tighter leading-tight">
                Fresh <span className="text-secondary-container underline decoration-secondary-container/30 underline-offset-4 sm:underline-offset-8">Sweet Corn</span><br/>is back in season!
              </h2>
              <p className="font-body text-white/70 mt-2 sm:mt-4 text-xs sm:text-sm font-medium max-w-sm">Directly harvested from partner farms in Benue. Limited stock available.</p>
              <button onClick={() => onNavigate && onNavigate('browse')} className="mt-4 sm:mt-8 flex items-center gap-2 text-secondary-container font-display font-bold text-xs sm:text-sm hover:translate-x-1 transition-transform group/btn cursor-pointer active-press">
                 Shop the Harvest
                 <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>
              </button>
            </div>
          </div>
        </div>

        <div className="bg-primary rounded-3xl sm:rounded-[2.5rem] p-5 sm:p-8 flex flex-col justify-between shadow-level-2 border-b-4 sm:border-b-8 border-secondary-container w-full lg:w-[340px] group relative overflow-hidden active-press transition-all cursor-pointer" onClick={() => { if (onNavigate) onNavigate('wallet'); }}>
          <div className="absolute top-0 right-0 w-32 sm:w-40 h-32 sm:h-40 bg-white/5 rounded-bl-full group-hover:scale-110 transition-transform duration-700"></div>
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <p className="font-body text-[10px] text-white/50 uppercase tracking-[0.2em] font-bold">Market Wallet</p>
              <div className="w-7 h-4 bg-white/10 rounded border border-white/5"></div>
            </div>
            <p className="font-display font-bold text-3xl sm:text-4xl text-secondary-container mt-3 sm:mt-6 tracking-tighter">{formatCurrency(walletBalance)}</p>
            <div className="mt-1.5 flex items-center gap-1.5">
               <div className="w-1.5 h-1.5 rounded-full bg-secondary-container animate-pulse"></div>
               <span className="font-body text-[10px] text-white/60 font-bold uppercase tracking-wider">Funds Secured</span>
            </div>
          </div>
          <div className="relative z-10 flex items-center gap-2.5 sm:gap-3 mt-6 sm:mt-10">
             <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-white/10 flex items-center justify-center text-secondary-container shadow-inner border border-white/5 group-hover:bg-secondary-container group-hover:text-primary transition-all">
               <svg className="w-4 h-4 sm:w-5 sm:h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
             </div>
             <span className="font-display text-xs sm:text-sm text-white font-bold tracking-tight">Top Up Balance</span>
          </div>
        </div>
      </div>

      <h3 className="font-display font-bold text-base sm:text-lg text-on-surface mb-3 sm:mb-6 tracking-tight flex items-center gap-2">
         <div className="w-1.5 h-5 bg-secondary-container rounded-full"></div>
         Quick Insights
      </h3>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 mb-8 sm:mb-12">
        {[
          { label: 'Total Orders', value: orders.length.toString(), trend: '↑', color: 'primary' },
          { label: 'Monthly Spend', value: formatCurrency(orders.reduce((s, o) => s + o.total, 0)), trend: '-', color: 'on-surface' },
          { label: 'Delivered', value: orders.filter((o) => o.status === 'Delivered').length.toString(), trend: '↑', color: 'primary' },
          { label: 'In Transit', value: orders.filter((o) => o.status === 'In Transit').length.toString(), trend: '↑', color: 'secondary' },
        ].map((stat) => (
          <div key={stat.label} className="bg-white/80 backdrop-blur-md rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 shadow-sm border border-outline-variant/20 flex flex-col justify-between group hover:shadow-md transition-all">
            <p className="font-body text-[10px] sm:text-[11px] text-on-surface-variant font-bold uppercase tracking-wider opacity-70 truncate">{stat.label}</p>
            <div className="flex items-end justify-between mt-2 sm:mt-4">
              <p className="font-display font-bold text-lg sm:text-2xl text-on-surface leading-none tracking-tight">{stat.value}</p>
              <div className={`w-6 h-6 sm:w-8 sm:h-8 rounded-lg sm:rounded-xl flex items-center justify-center ${stat.trend === '↑' ? 'bg-secondary-container/20 text-primary' : 'bg-surface-container text-on-surface-variant opacity-30'}`}>
                 <span className="text-[10px] sm:text-xs font-black">{stat.trend === '↑' ? '↗' : '—'}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-between items-center mb-4 sm:mb-6 mt-6 sm:mt-12">
        <h3 className="font-display font-bold text-lg sm:text-xl text-on-surface tracking-tight">Recent Activity</h3>
        <button onClick={() => onNavigate && onNavigate('orders')} className="font-body text-xs sm:text-sm text-primary font-bold hover:underline py-1 px-3 rounded-full hover:bg-primary/5 transition-all cursor-pointer active-press">View All</button>
      </div>

      <div className="flex flex-col gap-2.5 sm:gap-4">
        {orders.slice(0, 3).map((order) => (
          <div key={order.id} className="bg-white rounded-2xl sm:rounded-[2rem] p-3.5 sm:p-5 shadow-sm flex flex-col md:flex-row md:items-center gap-3 sm:gap-5 cursor-pointer transition-all active-press border border-outline-variant/20 group" onClick={() => { setSelectedOrderForTracking(order); if (onNavigate) onNavigate('orders'); }}>
            <div className="flex items-center gap-3 sm:gap-5 w-full md:flex-1 min-w-0">
              <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-xl sm:rounded-2xl bg-surface-container flex-shrink-0 flex items-center justify-center overflow-hidden border border-outline-variant/30 shadow-inner relative">
                <img src="/product_rice.png" alt="Product thumbnail" className="w-full h-full object-cover group-hover:scale-105 transition-transform" loading="lazy" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-body font-bold text-xs sm:text-base text-on-surface truncate group-hover:text-primary transition-colors">{order.itemsSummary}</p>
                <p className="font-body text-[10px] sm:text-xs text-on-surface-variant mt-0.5 font-medium uppercase tracking-wider">{order.id} · {order.date}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 justify-between md:justify-end w-full md:w-auto pt-2 md:pt-0 border-t md:border-t-0 border-outline-variant/15">
              <span className={`text-[9px] sm:text-[10px] font-bold px-2.5 py-1 rounded-lg uppercase tracking-wider whitespace-nowrap shadow-xs ${order.badge}`}>{order.status}</span>
              <div className="text-right">
                 <p className="font-display font-bold text-sm sm:text-lg text-primary whitespace-nowrap tracking-tight">{formatCurrency(order.total)}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default HomeTab;
