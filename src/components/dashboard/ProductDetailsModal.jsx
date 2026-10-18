import React, { useState } from 'react';
import Badge from '../ui/Badge';
import Button from '../ui/Button';
import Tag from '../ui/Tag';
import useProductStore from '../../stores/useProductStore';
import useCartStore from '../../stores/useCartStore';
import useWalletStore from '../../stores/useWalletStore';
import useUIStore from '../../stores/useUIStore';
import { formatCurrency } from '../../utils/format';

const ProductDetailsModal = () => {
  const selectedProduct = useProductStore((s) => s.selectedProduct);
  const modalQuantity = useProductStore((s) => s.modalQuantity);
  const adjustModalQuantity = useProductStore((s) => s.adjustModalQuantity);
  const closeProductDetails = useProductStore((s) => s.closeProductDetails);

  const addToCartFromModal = useCartStore((s) => s.addToCartFromModal);
  const buyNow = useCartStore((s) => s.buyNow);
  const walletBalance = useWalletStore((s) => s.walletBalance);
  const refreshBalance = useWalletStore((s) => s.refreshBalance);
  const addTransaction = useWalletStore((s) => s.addTransaction);
  const showToast = useUIStore((s) => s.showToast);

  const [buyingLoading, setBuyingLoading] = useState(false);
  const [cartLoading, setCartLoading] = useState(false);

  const product = selectedProduct;
  const quantity = modalQuantity;
  const isOpen = product !== null;
  const onClose = closeProductDetails;

  if (!isOpen || !product) return null;

  const handleBuyNow = async () => {
    const totalKobo = ((product.priceValue || 0) * 100 * quantity) + (850 * 100);
    const totalNaira = Math.round(totalKobo / 100);

    if (walletBalance < totalNaira) {
      showToast('Insufficient wallet balance to Buy Now. Please top up.', 'error');
      return;
    }

    setBuyingLoading(true);
    try {
      const result = await buyNow(product, quantity);
      await refreshBalance();
      addTransaction({
        id: `WTX-${Date.now()}`,
        type: 'Payment',
        amount: -totalNaira,
        date: 'Just now',
        status: 'Success',
      });
      showToast(`Purchase complete! Order placed for ${product.name}.`, 'success');
      onClose();
    } catch (err) {
      showToast(err.detail || 'Failed to place order.', 'error');
    } finally {
      setBuyingLoading(false);
    }
  };

  const handleAddToCart = () => {
    setCartLoading(true);
    addToCartFromModal(product, quantity);
    showToast(`${quantity}kg ${product.name} added to your cart.`, 'success');
    onClose();
    setTimeout(() => setCartLoading(false), 300);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
      <div
        className="absolute inset-0 bg-primary/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      <div className="relative bg-white w-full max-w-2xl rounded-t-[28px] sm:rounded-3xl overflow-hidden shadow-2xl border border-outline-variant/20 flex flex-col md:flex-row z-10 animate-in slide-in-from-bottom-5 sm:zoom-in-95 duration-300 max-h-[92vh] md:max-h-[600px]">
        {/* Mobile Pull Handle */}
        <div className="w-12 h-1 bg-gray-300 rounded-full mx-auto my-2.5 md:hidden shrink-0" />

        <div className="w-full md:w-1/2 bg-surface relative min-h-[200px] sm:min-h-[240px] md:min-h-full shrink-0">
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover max-h-[240px] md:max-h-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 sm:left-4 sm:right-auto w-9 h-9 rounded-full bg-white/90 backdrop-blur-md flex items-center justify-center text-on-surface hover:bg-white shadow-md border border-outline-variant/20 transition-all cursor-pointer active-press md:hidden"
            aria-label="Close details"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
          </button>
          {product.inSeason && (
            <Badge variant="green" className="absolute top-3 left-3 shadow-soft">In Season</Badge>
          )}
        </div>

        <div className="w-full md:w-1/2 p-5 md:p-8 flex flex-col justify-between overflow-y-auto no-scrollbar">
          <div>
            <div className="flex justify-between items-start mb-2">
              <Tag>{product.category}</Tag>
              <button
                type="button"
                onClick={onClose}
                className="hidden md:flex w-8 h-8 rounded-full hover:bg-background items-center justify-center text-on-surface-variant hover:text-on-surface transition-colors cursor-pointer"
                aria-label="Close details"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
              </button>
            </div>

            <h2 className="font-display font-bold text-2xl text-on-surface tracking-tight">{product.name}</h2>
            <p className="font-body text-xs font-semibold text-on-surface-variant mt-1">{product.location}</p>

            <span className="font-display font-bold text-2xl text-primary mt-4 mb-5 block">
              {product.price || `₦${product.priceValue}`}<span className="font-body font-light text-sm text-on-surface-variant">/kg</span>
            </span>

            <div className="w-full h-px bg-outline-variant/30 my-4" />

            <h4 className="font-display font-bold text-sm text-on-surface mb-2">Description</h4>
            <p className="font-body text-xs text-on-surface-variant leading-relaxed font-medium mb-6">
              {product.description || 'No description available for this farm product.'}
            </p>

            <div className="flex items-center gap-3 mb-6">
              <span className="font-body text-xs font-bold text-on-surface-variant uppercase tracking-wider">Status:</span>
              <span className="text-xs font-bold text-secondary">Available (direct harvest)</span>
            </div>
          </div>

          <div className="mt-auto flex flex-col gap-3 pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between bg-surface border border-outline-variant/20 rounded-xl px-3 py-1.5 min-h-[44px]">
              <button
                type="button"
                onClick={() => adjustModalQuantity(-1)}
                className="text-on-surface-variant hover:text-primary font-bold text-xl w-8 h-8 flex items-center justify-center rounded-full outline-none transition-colors leading-none cursor-pointer active-press"
                aria-label="Decrease quantity"
              >
                −
              </button>
              <span className="font-body text-sm font-bold text-on-surface w-8 text-center leading-none">
                {quantity} kg
              </span>
              <button
                type="button"
                onClick={() => adjustModalQuantity(1)}
                className="text-primary font-bold text-xl w-8 h-8 flex items-center justify-center rounded-full outline-none transition-colors leading-none cursor-pointer active-press"
                aria-label="Increase quantity"
              >
                +
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <Button
                variant="ghost"
                size="md"
                className="w-full font-bold active-press !text-xs sm:!text-sm"
                disabled={cartLoading || buyingLoading}
                onClick={handleAddToCart}
              >
                {cartLoading ? 'Adding...' : 'Add to Cart'}
              </Button>
              <Button
                variant="accent"
                size="md"
                className="w-full font-bold active-press shadow-md !text-xs sm:!text-sm"
                disabled={cartLoading || buyingLoading}
                onClick={handleBuyNow}
              >
                {buyingLoading ? 'Processing...' : 'Buy Now'}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProductDetailsModal;
