import React from 'react';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Skeleton from '../ui/Skeleton';
import EmptyState from '../ui/EmptyState';
import ErrorState from '../ui/ErrorState';
import useUIStore from '../../stores/useUIStore';

const VendorCatalogTab = ({
  products = [],
  formatCurrency,
  onCreateProductClick,
  onEditProductClick,
  onDeleteProductClick,
  loading = false,
  error = null,
  onRetry,
}) => {
  const showToast = useUIStore((s) => s.showToast);
  const renderStatusBadge = (status) => {
    let classes = '';
    if (status === 'Active') classes = 'bg-primary/10 text-primary';
    else if (status === 'Low Stock') classes = 'bg-secondary/15 text-secondary';
    else if (status === 'Out of Stock') classes = 'bg-error/10 text-error';
    else classes = 'bg-surface-container text-on-surface-variant';
    return <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${classes}`}>{status}</span>;
  };

  if (error) {
    return (
      <div className="animate-in fade-in duration-200">
        <ErrorState variant="server" title="Failed to load catalog" message={error} onRetry={onRetry} />
      </div>
    );
  }

  return (
    <div className="animate-in fade-in duration-200">
      <div className="flex justify-between items-center mb-8">
        <div className="text-left">
          <h2 className="font-display font-bold text-2xl text-on-surface tracking-tight">Farm Inventory</h2>
          <p className="font-body text-sm text-on-surface-variant mt-1 font-medium">Submit your harvest for super admin review. Products become available to buyers after publication.</p>
        </div>
        <Button 
          variant="primary" 
          size="sm" 
          className="font-bold cursor-pointer !px-6" 
          onClick={() => { onCreateProductClick(); showToast('Opening product form.', 'info'); }}
        >
          + Add New Item
        </Button>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white rounded-3xl p-5 shadow-level-1 border border-outline-variant/30 flex items-center gap-4">
              <Skeleton className="w-16 h-16 rounded-2xl" />
              <div className="flex-1 flex flex-col gap-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
          ))}
        </div>
      ) : products.length === 0 ? (
        <EmptyState
          icon="🌱"
          title="No items listed"
          message="Get started by listing your first fresh harvest on the marketplace catalog."
          action={{ label: 'List Product', onClick: onCreateProductClick }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map(prod => (
            <div key={prod.id} className="bg-white rounded-3xl p-5 shadow-level-1 border border-outline-variant/30 flex items-center gap-4 group hover:shadow-level-2 transition-all relative overflow-hidden text-left">
              {/* Product Thumbnail */}
              <div className="w-16 h-16 rounded-2xl overflow-hidden bg-surface flex-shrink-0 border border-outline-variant/20 shadow-inner">
                <img src={prod.image || prod.img} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" alt={prod.name} />
              </div>
              
              <div className="flex-1 min-w-0">
                <p className="font-body font-bold text-sm text-on-surface truncate pr-8">{prod.name}</p>
                <p className="font-body text-xs font-bold text-on-surface-variant mt-1">
                  {prod.stock}kg available · {formatCurrency(prod.priceValue)}/kg
                </p>
                <div className="mt-3">{renderStatusBadge(prod.status)} <span className="text-sm ml-2">{prod.publicationStatus === 'Approved' ? 'Published' : prod.publicationStatus}</span></div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col gap-2 shrink-0 border-l border-outline-variant/10 pl-3">
                <button 
                  onClick={() => { onEditProductClick(prod); showToast('Opening product editor.', 'info'); }} 
                  className="p-2 text-on-surface-variant hover:text-primary transition-colors cursor-pointer rounded-full hover:bg-background"
                  title="Edit product"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>
                </button>
                <button 
                  onClick={() => { onDeleteProductClick(prod.id); showToast('Product removed.', 'warning'); }} 
                  className="p-2 text-on-surface-variant hover:text-error transition-colors cursor-pointer rounded-full hover:bg-error/5"
                  title="Delete product"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default VendorCatalogTab;
