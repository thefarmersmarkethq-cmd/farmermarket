import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../ui/Button';
import useCartStore from '../../stores/useCartStore';
import useWalletStore from '../../stores/useWalletStore';
import useUIStore from '../../stores/useUIStore';
import useOrderStore from '../../stores/useOrderStore';
import api from '../../services/api';

const formatCurrency = (amount) => `₦${amount.toLocaleString()}`;

const CartDrawer = () => {
  const navigate = useNavigate();
  const isCartOpen = useCartStore((s) => s.isCartOpen);
  const setIsCartOpen = useCartStore((s) => s.setIsCartOpen);
  const cartItems = useCartStore((s) => s.cartItems);
  const getCartSubtotal = useCartStore((s) => s.getCartSubtotal);
  const updateCartQuantity = useCartStore((s) => s.updateCartQuantity);
  const removeCartItem = useCartStore((s) => s.removeCartItem);
  const checkout = useCartStore((s) => s.checkout);

  const walletBalance = useWalletStore((s) => s.walletBalance);
  const refreshBalance = useWalletStore((s) => s.refreshBalance);
  const addTransaction = useWalletStore((s) => s.addTransaction);
  const topUp = useWalletStore((s) => s.topUp);
  const showToast = useUIStore((s) => s.showToast);

  const items = cartItems;
  const subtotal = getCartSubtotal();

  const onClose = () => setIsCartOpen(false);
  const onDecreaseQuantity = (productId) => updateCartQuantity(productId, -1);
  const onIncreaseQuantity = (productId) => updateCartQuantity(productId, 1);

  const [step, setStep] = useState('cart');
  const [deliveryType, setDeliveryType] = useState('standard');
  const [deliveryAddress, setDeliveryAddress] = useState('14 Admiralty Way, Lekki Phase 1, Lagos State');
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('wallet');
  const [selectedDirectType, setSelectedDirectType] = useState('card');

  useEffect(() => {
    if (!isCartOpen) {
      const timer = setTimeout(() => {
        setStep('cart');
        setDeliveryType('standard');
        setPaymentMethod('wallet');
      }, 300);
      return () => clearTimeout(timer);
    } else {
      // Auto-detect approximate city from IP
      api.orders.detectLocation()
        .then((loc) => {
          if (loc?.detected && loc?.city) {
            setDeliveryAddress((prev) => {
              if (!prev || prev.includes('Admiralty Way')) {
                return `${loc.city}, ${loc.regionName || 'Lagos'}, Nigeria`;
              }
              return prev;
            });
          }
        })
        .catch(() => {});
    }
  }, [isCartOpen]);

  const deliveryFee = deliveryType === 'standard' ? 850 : 1500;
  const grandTotal = subtotal + deliveryFee;

  const handleCheckoutClick = async () => {
    if (step === 'cart') {
      setStep('payment');
    } else {
      // Confirm & Pay
      if (!deliveryAddress.trim()) {
        showToast('Please enter a delivery address.', 'error');
        return;
      }

      setCheckoutLoading(true);
      try {
        if (paymentMethod === 'wallet') {
          if ((walletBalance ?? 0) < grandTotal) {
            showToast('Insufficient wallet balance. Please select Direct Card / Transfer or top up.', 'error');
            setCheckoutLoading(false);
            return;
          }
        } else {
          // Direct Card / Transfer selected: auto top up by the full grandTotal
          showToast('Processing direct payment...', 'info');
          // Add a small 1s delay to simulate transaction verification
          await new Promise((resolve) => setTimeout(resolve, 1000));
          await topUp(grandTotal);
          showToast(`Direct payment of ₦${grandTotal.toLocaleString()} processed successfully.`, 'success');
        }

        const newOrder = await checkout(deliveryFee, deliveryAddress, deliveryType);

        // Refresh wallet balance
        await refreshBalance();

        // Add transaction
        addTransaction({
          id: `WTX-${Date.now()}`,
          type: paymentMethod === 'wallet' ? 'Payment' : 'Direct Payment',
          amount: -grandTotal,
          date: 'Just now',
          status: 'Success',
        });

        // Add order to order store
        const orderStore = useOrderStore.getState();
        orderStore.setOrders([newOrder, ...orderStore.orders]);

        showToast('Order placed successfully!', 'success');

        // Close drawer and navigate to Orders page
        setIsCartOpen(false);
        navigate('/dashboard/customer/orders');
        setStep('cart');
        setPaymentMethod('wallet');
      } catch (err) {
        showToast(err.detail || 'Failed to place order.', 'error');
      } finally {
        setCheckoutLoading(false);
      }
    }
  };

  return (
    <>
      {isCartOpen && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[55] transition-opacity duration-300"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <div
        className={`fixed inset-x-0 bottom-0 sm:inset-y-0 sm:left-auto sm:right-0 w-full sm:max-w-md max-h-[92vh] sm:max-h-none sm:h-screen bg-surface-container-lowest z-[60] shadow-[0_-12px_40px_rgba(0,0,0,0.4)] sm:shadow-level-2 rounded-t-[28px] sm:rounded-none transform transition-transform duration-300 ease-out flex flex-col ${
          isCartOpen ? 'translate-y-0 sm:translate-x-0' : 'translate-y-full sm:translate-x-full'
        }`}
      >
        {/* Mobile Drag Handle */}
        <div className="w-12 h-1 bg-white/40 rounded-full mx-auto my-2.5 sm:hidden shrink-0" />

        <div className="flex justify-between items-center px-5 py-3.5 sm:px-6 sm:py-5 border-b border-white/10 bg-primary shrink-0 sm:rounded-none">
          <div className="flex items-center gap-3">
            {step === 'payment' && (
              <button
                type="button"
                onClick={() => setStep('cart')}
                className="text-white/70 hover:text-white transition-colors p-1.5 -ml-1 cursor-pointer active-press rounded-full hover:bg-white/10"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="15 18 9 12 15 6"></polyline></svg>
              </button>
            )}
            <h2 className="font-display font-bold text-lg text-white tracking-tight">
              {step === 'cart' ? 'My Cart' : 'Checkout'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-white/70 hover:text-white transition-colors p-2 -mr-2 rounded-full active-press outline-none min-h-[40px] min-w-[40px] flex justify-center items-center cursor-pointer hover:bg-white/10"
            aria-label="Close cart"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-4 bg-background">
          {step === 'cart' ? (
            items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center text-center py-10">
                <div className="w-16 h-16 rounded-full bg-surface-container flex items-center justify-center">
                  <svg className="w-8 h-8 text-on-surface-variant" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="9" cy="21" r="1"></circle>
                    <circle cx="20" cy="21" r="1"></circle>
                    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"></path>
                  </svg>
                </div>
                <p className="font-display font-bold text-lg text-on-surface mt-5 tracking-tight">Your cart is empty</p>
                <p className="font-body text-sm text-on-surface-variant mt-2 max-w-[240px] font-medium">Add produce from the browse page and it will appear here instantly.</p>
                <Button variant="primary" size="sm" className="mt-6" onClick={() => { setIsCartOpen(false); navigate('/dashboard/customer/browse'); }}>Browse Products</Button>
              </div>
            ) : (
              items.map((item) => (
                <div key={item.id} className="flex items-center gap-3 animate-in fade-in slide-in-from-right-2 duration-200">
                  <div className="w-14 h-14 rounded-lg bg-surface-container flex-shrink-0 flex items-center justify-center overflow-hidden border border-outline-variant">
                    <img src={item.image} alt={item.name} className="w-full h-full object-cover" loading="lazy" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-body font-bold text-sm text-on-surface truncate text-left">{item.name}</p>
                    <p className="font-body text-xs text-on-surface-variant mt-0.5 font-semibold text-left">{formatCurrency(item.priceValue)} / kg</p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <div className="flex items-center gap-1.5 bg-surface-container border border-outline-variant rounded-xl px-1.5 py-1">
                      <button onClick={() => onDecreaseQuantity(item.id)} className="text-on-surface-variant hover:text-primary font-bold text-sm w-7 h-7 flex items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-secondary-container leading-none cursor-pointer" aria-label={`Decrease quantity of ${item.name}`}>−</button>
                      <span className="font-body text-xs font-bold text-on-surface min-w-[1.5rem] text-center leading-none transition-all duration-300">{item.quantity}</span>
                      <button onClick={() => onIncreaseQuantity(item.id)} className="text-secondary-container hover:text-primary font-bold text-sm w-7 h-7 flex items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-secondary-container leading-none cursor-pointer" aria-label={`Increase quantity of ${item.name}`}>+</button>
                    </div>
                    <button onClick={() => {
                      removeCartItem(item.id);
                      showToast(`${item.name} removed from your cart.`, 'warning');
                    }} aria-label={`Remove ${item.name}`} className="text-on-surface-variant hover:text-error text-xs font-body font-bold transition-colors mt-0.5 flex items-center gap-1 focus-visible:ring-2 rounded-sm outline-none px-1 cursor-pointer">
                      <svg className="w-3 h-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                      Remove
                    </button>
                  </div>
                </div>
              ))
            )
          ) : (
            <div className="flex flex-col gap-6 animate-in fade-in slide-in-from-right-4 duration-300">
              <section className="text-left">
                <h3 className="font-body font-bold text-xs text-on-surface-variant uppercase tracking-widest mb-3">Delivery Address</h3>
                  <div className="bg-surface-container-low rounded-xl p-4 border border-outline-variant/30 flex items-start gap-3">
                    <svg className="w-5 h-5 text-primary shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                    <div className="flex-1">
                      <p className="font-body font-bold text-sm text-on-surface mb-1">Delivery Address</p>
                      <textarea
                        value={deliveryAddress}
                        onChange={(e) => setDeliveryAddress(e.target.value)}
                        rows={2}
                        className="w-full text-xs text-on-surface-variant bg-transparent border border-outline-variant/30 rounded-lg p-2 resize-none focus:outline-none focus:ring-2 focus:ring-secondary-container font-body"
                        placeholder="Enter your delivery address"
                      />
                    </div>
                  </div>
              </section>

              <section className="text-left">
                <h3 className="font-body font-bold text-xs text-on-surface-variant uppercase tracking-widest mb-3">Delivery Options</h3>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => setDeliveryType('standard')}
                    className={`p-3 rounded-xl border flex items-center justify-between transition-colors cursor-pointer w-full ${
                      deliveryType === 'standard'
                        ? 'border-primary bg-primary/5 text-primary'
                        : 'border-outline-variant/50 bg-white hover:border-primary text-on-surface'
                    }`}
                  >
                    <div className="text-left">
                      <p className="font-body font-bold text-sm">Standard Delivery</p>
                      <p className="font-body text-xs text-on-surface-variant mt-0.5 font-medium">1 - 2 business days</p>
                    </div>
                    <span className="font-display font-bold text-sm">₦850</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeliveryType('express')}
                    className={`p-3 rounded-xl border flex items-center justify-between transition-colors cursor-pointer w-full ${
                      deliveryType === 'express'
                        ? 'border-primary bg-primary/5 text-primary'
                        : 'border-outline-variant/50 bg-white hover:border-primary text-on-surface'
                    }`}
                  >
                    <div className="text-left">
                      <p className="font-body font-bold text-sm">Express Delivery</p>
                      <p className="font-body text-xs text-on-surface-variant mt-0.5 font-medium">Same-day shipping</p>
                    </div>
                    <span className="font-display font-bold text-sm">₦1,500</span>
                  </button>
                </div>
              </section>

              <section className="text-left">
                <h3 className="font-body font-bold text-xs text-on-surface-variant uppercase tracking-widest mb-3">Payment Method</h3>
                <div className="flex flex-col gap-2">
                   {/* Wallet Option */}
                   <button
                     type="button"
                     onClick={() => setPaymentMethod('wallet')}
                     className={`p-4 rounded-xl border flex items-center justify-between transition-colors cursor-pointer w-full text-left outline-none focus-visible:ring-2 focus-visible:ring-secondary-container ${
                       paymentMethod === 'wallet'
                         ? 'border-primary bg-primary/5 text-primary shadow-sm'
                         : 'border-outline-variant/50 bg-white hover:border-primary text-on-surface'
                     }`}
                   >
                     <div className="flex items-center gap-3">
                       <div className={`w-8 h-8 rounded flex items-center justify-center flex-shrink-0 ${paymentMethod === 'wallet' ? 'bg-primary text-white' : 'bg-surface-container text-on-surface-variant'}`}>
                         <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="2"></rect><line x1="2" y1="10" x2="22" y2="10"></line></svg>
                       </div>
                       <div>
                         <p className="font-body font-bold text-sm">Market Wallet</p>
                         <p className="font-body text-xs text-on-surface-variant mt-0.5 font-medium">Balance: ₦{(walletBalance ?? 0).toLocaleString()}</p>
                       </div>
                     </div>
                     <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${paymentMethod === 'wallet' ? 'border-primary' : 'border-outline-variant'}`}>
                       {paymentMethod === 'wallet' && <div className="w-2.5 h-2.5 rounded-full bg-primary" />}
                     </div>
                   </button>

                   {/* Direct Card / Bank Transfer Option */}
                   <button
                     type="button"
                     onClick={() => setPaymentMethod('card_transfer')}
                     className={`p-4 rounded-xl border flex items-center justify-between transition-colors cursor-pointer w-full text-left outline-none focus-visible:ring-2 focus-visible:ring-secondary-container ${
                       paymentMethod === 'card_transfer'
                         ? 'border-primary bg-primary/5 text-primary shadow-sm'
                         : 'border-outline-variant/50 bg-white hover:border-primary text-on-surface'
                     }`}
                   >
                     <div className="flex items-center gap-3">
                       <div className={`w-8 h-8 rounded flex items-center justify-center flex-shrink-0 ${paymentMethod === 'card_transfer' ? 'bg-primary text-white' : 'bg-surface-container text-on-surface-variant'}`}>
                         <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="10" width="18" height="12" rx="2"></rect><path d="M7 10V5a5 5 0 0 1 10 0v5"></path></svg>
                       </div>
                       <div>
                         <p className="font-body font-bold text-sm">Direct Card / Transfer</p>
                         <p className="font-body text-xs text-on-surface-variant mt-0.5 font-medium">Pay instantly via card or bank transfer</p>
                       </div>
                     </div>
                     <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${paymentMethod === 'card_transfer' ? 'border-primary' : 'border-outline-variant'}`}>
                       {paymentMethod === 'card_transfer' && <div className="w-2.5 h-2.5 rounded-full bg-primary" />}
                     </div>
                   </button>
                </div>

                {paymentMethod === 'card_transfer' && (
                  <div className="mt-3 p-4 bg-surface-container-low rounded-xl border border-outline-variant/30 flex flex-col gap-3 animate-in fade-in duration-200">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedDirectType('card')}
                        className={`flex-1 py-2 px-3 rounded-lg border text-xs font-bold text-center cursor-pointer transition-colors outline-none focus-visible:ring-2 focus-visible:ring-secondary-container ${
                          selectedDirectType === 'card'
                            ? 'border-primary bg-primary/5 text-primary'
                            : 'border-outline-variant text-on-surface-variant hover:border-outline hover:text-on-surface'
                        }`}
                      >
                        Credit Card
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedDirectType('transfer')}
                        className={`flex-1 py-2 px-3 rounded-lg border text-xs font-bold text-center cursor-pointer transition-colors outline-none focus-visible:ring-2 focus-visible:ring-secondary-container ${
                          selectedDirectType === 'transfer'
                            ? 'border-primary bg-primary/5 text-primary'
                            : 'border-outline-variant text-on-surface-variant hover:border-outline hover:text-on-surface'
                        }`}
                      >
                        Bank Transfer
                      </button>
                    </div>

                    {selectedDirectType === 'card' ? (
                      <div className="flex flex-col gap-2">
                        <input
                          type="text"
                          placeholder="Card Number (simulated)"
                          className="w-full text-xs text-on-surface bg-white border border-outline-variant/50 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-secondary-container font-body"
                          defaultValue="4000 1234 5678 9010"
                        />
                        <div className="flex gap-2">
                          <input
                            type="text"
                            placeholder="MM/YY"
                            className="w-1/2 text-xs text-on-surface bg-white border border-outline-variant/50 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-secondary-container font-body"
                            defaultValue="12/28"
                          />
                          <input
                            type="password"
                            placeholder="CVV"
                            className="w-1/2 text-xs text-on-surface bg-white border border-outline-variant/50 rounded-lg p-2.5 focus:outline-none focus:ring-2 focus:ring-secondary-container font-body"
                            defaultValue="123"
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="text-xs text-on-surface-variant font-medium flex flex-col gap-1.5 p-2 bg-surface rounded-lg">
                        <p className="font-bold text-on-surface">Transfer to local hub account:</p>
                        <div className="flex justify-between">
                          <span>Bank:</span>
                          <span className="font-bold text-on-surface">Farmers Hub Bank</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Account:</span>
                          <span className="font-bold text-on-surface font-mono">1023948576</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Name:</span>
                          <span className="font-bold text-on-surface">Farmers Market Ltd.</span>
                        </div>
                        <p className="text-[10px] text-primary/80 mt-1 italic">Click 'Confirm & Pay' after transfer to verify payment.</p>
                      </div>
                    )}
                  </div>
                )}
              </section>

              <section className="bg-surface-container-low rounded-xl p-4 border border-outline-variant/30 text-left">
                 <div className="flex justify-between items-center mb-2">
                    <span className="font-body text-xs text-on-surface-variant font-medium">Order Subtotal</span>
                    <span className="font-body text-xs text-on-surface font-bold">{formatCurrency(subtotal)}</span>
                 </div>
                 <div className="flex justify-between items-center mb-2">
                    <span className="font-body text-xs text-on-surface-variant font-medium">Delivery Fee</span>
                    <span className="font-body text-xs text-on-surface font-bold">{formatCurrency(deliveryFee)}</span>
                 </div>
                 <div className="flex justify-between items-center mt-3 pt-3 border-t border-outline-variant/30">
                    <span className="font-body text-sm text-on-surface font-bold">Total to Pay</span>
                    <span className="font-display text-lg text-primary font-bold">{formatCurrency(grandTotal)}</span>
                 </div>
              </section>
            </div>
          )}
        </div>

        <div className="px-5 py-4 sm:px-6 sm:py-5 border-t border-outline-variant/30 shrink-0 bg-surface-container-lowest pb-[max(18px,env(safe-area-inset-bottom))]">
          <div className="flex justify-between items-center font-body font-bold text-on-surface mb-3 sm:mb-4">
            <span className="text-sm">{step === 'cart' ? 'Subtotal' : 'Grand Total'}</span>
            <span className="font-display font-bold text-xl text-primary tracking-tight">
              {formatCurrency(step === 'cart' ? subtotal : grandTotal)}
            </span>
          </div>
          <Button variant="primary" size="lg" className="w-full active-press font-bold shadow-md" onClick={handleCheckoutClick} disabled={items.length === 0 || checkoutLoading}>
            {checkoutLoading ? 'Processing...' : step === 'cart' ? `Checkout · ${formatCurrency(subtotal)}` : `Confirm & Pay · ${formatCurrency(grandTotal)}`}
          </Button>
          <p className="font-body text-[11px] text-on-surface-variant font-medium text-center mt-2.5">
            {step === 'cart' ? 'Delivery calculated at next step' : 'Secure payment via Market Wallet'}
          </p>
        </div>
      </div>
    </>
  );
};

export default CartDrawer;
