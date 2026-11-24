import React, { useState, useEffect } from 'react';
import Button from '../../ui/Button';
import Skeleton from '../../ui/Skeleton';
import EmptyState from '../../ui/EmptyState';
import ErrorState from '../../ui/ErrorState';
import useUIStore from '../../../stores/useUIStore';
import { formatCurrency } from '../../../utils/format';

const renderBadge = (status) => {
  let classes = '';
  if (['Delivered', 'Active', 'Approved', 'Paid', 'Success', 'Resolved'].includes(status))
    classes = 'bg-primary/10 text-primary';
  else if (['In Transit', 'Pending Approval', 'Pending settlement', 'Low Stock'].includes(status))
    classes = 'bg-secondary/15 text-secondary';
  else if (['Out of Stock', 'Failed', 'Cancelled', 'Rejected', 'Suspended', 'Open Dispute'].includes(status))
    classes = 'bg-error/10 text-error';
  else classes = 'bg-surface-container text-on-surface-variant';
  return (
    <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-wider ${classes}`}>
      {status === 'Approved' ? 'Published' : status}
    </span>
  );
};

const AdminProductsTab = ({
  products,
  categories,
  newCategory,
  setNewCategory,
  editingProduct,
  setEditingProduct,
  onApproveProduct,
  onRejectProduct,
  onRemoveProduct,
  onAddCategory,
  onRemoveCategory,
  onSaveProduct,
  loading = false,
  error = null,
  onRetry,
}) => {
  const showToast = useUIStore((s) => s.showToast);
  const [busyId, setBusyId] = useState(null);
  const runAction = async (id, action) => {
    setBusyId(id);
    try { await action(id); } finally { setBusyId(null); }
  };
  const [visibleCount, setVisibleCount] = useState(15);
  const PAGE_SIZE = 15;

  const handleLoadMore = () => setVisibleCount((prev) => prev + PAGE_SIZE);

  // Reset pagination when products list changes (e.g., after search/filter)
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [products.length]);

  const visibleProducts = products.slice(0, visibleCount);

  if (loading) {
    return (
      <div className="animate-in fade-in duration-200 text-left">
        <div className="bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
          <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-6">Farmer Product Submissions</h3>
          <div className="flex flex-col gap-4">
            <Skeleton variant="order-row" count={5} />
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="animate-in fade-in duration-200">
        <ErrorState variant="server" title="Failed to load products" message={error} onRetry={onRetry} />
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="animate-in fade-in duration-200 text-left grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
          <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-6">Farmer Product Submissions</h3>
          <EmptyState icon="🌱" title="No products listed" message="No products in the catalog yet." />
        </div>
      </div>
    );
  }

  return (

  <>
    <div className="animate-in fade-in duration-200 text-left grid grid-cols-1 lg:grid-cols-3 gap-8">
      {/* Products Catalog Table */}
      <div className="lg:col-span-2 bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30">
        <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-6">Farmer Product Submissions</h3>
        <p className="font-body text-sm text-on-surface-variant mb-6">Review farmer submissions, edit the selling price and available stock, then publish to make a product available to buyers.</p>
        <div className="overflow-x-auto no-scrollbar">
          <table className="w-full text-left border-collapse min-w-[640px]">
            <thead>
              <tr className="border-b border-outline-variant/30 font-body text-xs text-on-surface-variant font-bold">
                <th className="pb-3">Product</th>
                <th className="pb-3">Category</th>
                <th className="pb-3">Price</th>
                <th className="pb-3">Stock</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleProducts.map((p) => (
                <tr key={p.id} className="border-b border-outline-variant/10 font-body text-sm hover:bg-background/40 transition-colors">
                  <td className="py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg overflow-hidden shrink-0 border border-outline-variant/10">
                        <img src={p.image} alt="" className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <p className="font-bold text-on-surface">{p.name}</p>
                        <span className="text-[10px] text-on-surface-variant uppercase font-semibold">Vendor: {p.vendor}</span>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 font-semibold text-on-surface-variant">{p.category}</td>
                  <td className="py-4 font-bold text-on-surface">{formatCurrency(p.priceValue)}</td>
                  <td className="py-4 font-semibold text-on-surface">
                    {p.stock > 0 ? `${p.stock}kg` : renderBadge('Out of Stock')}
                  </td>
                  <td className="py-4">{renderBadge(p.status)}</td>
                  <td className="py-4 text-right">
                    <div className="flex gap-2 justify-end">
                      {p.status !== 'Approved' && (
                        <>
                          <Button variant="primary" size="xs" className="!px-2.5 font-bold" disabled={busyId !== null || p.stock <= 0} onClick={() => runAction(p.id, onApproveProduct)}>Publish</Button>
                          <Button variant="ghost" size="xs" className="!px-2.5 !bg-error/5 hover:!bg-error/15 !text-error font-bold" disabled={busyId !== null} onClick={() => runAction(p.id, onRejectProduct)}>Reject</Button>
                        </>
                      )}
                      <button onClick={() => { setEditingProduct(p); showToast('Opening product editor.', 'info'); }} className="font-body text-xs text-primary font-bold hover:underline ml-2 cursor-pointer">Edit</button>
                      <button disabled={busyId !== null} onClick={() => runAction(p.id, onRemoveProduct)} className="font-body text-xs text-error font-bold hover:underline ml-2 cursor-pointer">Remove</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {products.length > visibleCount && (
          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={handleLoadMore}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full border-2 border-outline-variant font-body text-sm font-bold text-on-surface hover:bg-background hover:border-primary/30 transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-secondary-container outline-none"
            >
              Show More ({products.length - visibleCount} remaining)
            </button>
          </div>
        )}
      </div>

      {/* Categories Panel */}
      <div className="bg-white rounded-3xl p-6 md:p-8 shadow-level-1 border border-outline-variant/30 flex flex-col gap-6 h-fit">
        <div>
          <h3 className="font-display font-bold text-xl text-on-surface tracking-tight mb-2">Manage Categories</h3>
          <p className="font-body text-xs text-on-surface-variant font-medium">Add/Delete marketplace catalog groups.</p>
        </div>
        <form onSubmit={onAddCategory} className="flex gap-2">
          <input
            type="text"
            placeholder="New Category..."
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            className="flex-1 px-4 py-2.5 rounded-xl border border-outline-variant bg-white font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20 transition-all placeholder:text-on-surface-variant/40"
          />
          <Button type="submit" variant="primary" size="sm" className="font-bold">Add</Button>
        </form>
        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <div key={cat} className="flex items-center gap-1 bg-surface-container-low px-3 py-1.5 rounded-full border border-outline-variant/10 text-xs font-bold text-on-surface">
              <span>{cat}</span>
              <button type="button" onClick={() => onRemoveCategory(cat)} className="text-on-surface-variant hover:text-error ml-1 focus:outline-none cursor-pointer">✕</button>
            </div>
          ))}
        </div>
      </div>
    </div>

    {/* Edit Product Modal */}
    {editingProduct && (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
        <div className="w-full max-w-md bg-white rounded-3xl p-6 md:p-8 shadow-level-3 border border-outline-variant/30 text-left">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-display font-bold text-xl text-on-surface">Edit Product Listing</h3>
            <button onClick={() => setEditingProduct(null)} className="text-on-surface-variant hover:text-on-surface p-1 cursor-pointer" aria-label="Close">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
            </button>
          </div>
          <form onSubmit={onSaveProduct} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="font-body font-bold text-sm text-on-surface">Product Name</label>
              <input type="text" value={editingProduct.name} onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })} className="w-full px-4 py-2.5 rounded-xl border border-outline-variant font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-body font-bold text-sm text-on-surface">Price (₦)</label>
              <input type="number" value={editingProduct.priceValue} onChange={(e) => setEditingProduct({ ...editingProduct, priceValue: Number(e.target.value), priceKobo: Math.round(Number(e.target.value) * 100) })} className="w-full px-4 py-2.5 rounded-xl border border-outline-variant font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20" />
            </div>
            <div className="flex flex-col gap-1.5">
              <label className="font-body font-bold text-sm text-on-surface">Available Stock (kg)</label>
              <input type="number" value={editingProduct.stock} onChange={(e) => setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })} className="w-full px-4 py-2.5 rounded-xl border border-outline-variant font-body text-sm font-semibold outline-none focus:ring-2 focus:ring-secondary-container/20" />
            </div>
            <Button type="submit" variant="primary" size="lg" className="w-full mt-4 font-bold">Update Listing</Button>
          </form>
        </div>
      </div>
    )}
  </>
  );
};

export default AdminProductsTab;
