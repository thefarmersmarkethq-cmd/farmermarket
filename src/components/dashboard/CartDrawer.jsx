import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import useCartStore from '../../stores/useCartStore';
import useWalletStore from '../../stores/useWalletStore';
import useOrderStore from '../../stores/useOrderStore';
import useAuthStore from '../../stores/useAuthStore';
import { formatCurrency } from '../../utils/format';
import './checkout.css';

export default function CartDrawer() {
  const navigate = useNavigate();
  const cart = useCartStore();
  const wallet = useWalletStore();
  const user = useAuthStore((state) => state.user);
  const dialog = useRef(null);
  const submitting = useRef(false);
  const [error, setError] = useState('');
  const [checkingBalance, setCheckingBalance] = useState(false);
  const items = cart.getCheckoutItems();
  const subtotal = cart.getCheckoutSubtotal();
  const deliveryFee = cart.deliveryType === 'express' ? 1500 : 850;
  const total = Math.round((subtotal + deliveryFee) * 100) / 100;
  const confirmed = cart.checkoutStep === 'confirmation' && cart.confirmedOrder;
  const address = cart.deliveryAddress;
  const hasBalance = wallet.walletLoaded && wallet.walletBalance >= total;

  useEffect(() => {
    if (cart.isCartOpen) {
      dialog.current?.showModal();
      if (!cart.deliveryAddress && (user?.delivery_address || user?.address)) cart.updateCheckout({ deliveryAddress: user.delivery_address || user.address });
      setError('');
      wallet.fetchWalletData();
    }
  }, [cart.isCartOpen]);
  if (!cart.isCartOpen) return null;

  const close = () => { if (!cart.checkoutLoading && !checkingBalance) cart.setIsCartOpen(false); };
  const changeQuantity = (id, delta) => {
    try { cart.updateCartQuantity(id, delta); setError(''); }
    catch (err) { setError(err.detail || err.message); }
  };
  const fundWallet = () => {
    cart.updateCheckout({ deliveryAddress: address, checkoutStep: 'payment', isCartOpen: false });
    navigate('/dashboard/customer/wallet?checkout=resume&amount=' + Math.max(100, total - wallet.walletBalance).toFixed(2));
  };
  const submit = async (event) => {
    event.preventDefault(); setError('');
    if (cart.checkoutStep === 'cart') { cart.updateCheckout({ checkoutStep: 'payment' }); return; }
    if (address.trim().length < 10) { setError('Enter your full delivery address, including street and city.'); return; }
    if (cart.checkoutLoading || submitting.current) return;
    submitting.current = true;
    setCheckingBalance(true);
    try {
      // Recheck server balance before submitting; an old displayed balance cannot authorize a purchase.
      const refreshed = await wallet.refreshBalance();
      const current = useWalletStore.getState();
      if (!refreshed || !current.walletLoaded) throw new Error('Unable to confirm your wallet balance. Refresh and try again.');
      if (current.walletBalance < total) throw new Error('Your wallet needs more money. Add money to continue checkout.');
      const order = await cart.checkout(deliveryFee, address, cart.deliveryType);
      const orderStore = useOrderStore.getState();
      orderStore.setOrderFilter('All Orders');
      orderStore.setOrders([order, ...orderStore.orders.filter((old) => old.id !== order.id)]);
      await wallet.fetchWalletData();
    } catch (err) { setError(err.detail || err.message || 'Unable to place your order. Please try again.'); }
    finally { submitting.current = false; setCheckingBalance(false); }
  };
  const viewOrder = (track) => {
    const order = cart.confirmedOrder;
    if (track) useOrderStore.getState().setSelectedOrderForTracking(order);
    else useOrderStore.getState().setSelectedOrderForTracking(null);
    cart.setIsCartOpen(false);
    navigate('/dashboard/customer/orders');
  };

  return <dialog ref={dialog} aria-labelledby="checkout-title" onCancel={(event) => { event.preventDefault(); close(); }} className="checkout-drawer">
    <header className="checkout-header"><div><span className="checkout-eyebrow">FARMERS MARKET</span><h2 id="checkout-title">{confirmed ? 'Order confirmed' : cart.checkoutStep === 'cart' ? 'Your cart' : 'Review & checkout'}</h2></div><button type="button" onClick={close} disabled={cart.checkoutLoading || checkingBalance} aria-label="Close checkout"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 6 12 12M6 18 18 6"/></svg></button></header>
    {!confirmed && <ol className="checkout-steps" aria-label="Checkout progress"><li className={cart.checkoutStep === 'cart' ? 'is-current' : 'is-done'}>1 <span>Cart</span></li><li className={cart.checkoutStep === 'payment' ? 'is-current' : ''}>2 <span>Delivery & payment</span></li><li>3 <span>Confirmation</span></li></ol>}
    {confirmed ? <div className="checkout-confirmation">
      <span className="checkout-success-mark" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m5 12 4 4L19 6"/></svg></span>
      <p className="checkout-eyebrow">THANK YOU FOR SHOPPING LOCAL</p><h3>Your order is in.</h3><p>We’ve received your order. Follow its progress from My Orders.</p>
      <dl><div><dt>Order reference</dt><dd>{cart.confirmedOrder.id}</dd></div><div><dt>Total</dt><dd>{formatCurrency(cart.confirmedOrder.total)}</dd></div><div><dt>Status</dt><dd>{cart.confirmedOrder.status}</dd></div><div><dt>Deliver to</dt><dd>{cart.confirmedOrder.address}</dd></div></dl>
      <button className="checkout-primary" onClick={() => viewOrder(true)}>Track order</button><button className="checkout-secondary" onClick={() => viewOrder(false)}>View My Orders</button><button className="checkout-text-button" onClick={() => { close(); navigate('/dashboard/customer/browse'); }}>Continue shopping</button>
    </div> : <form className="checkout-form" onSubmit={submit}>
      <div className="checkout-body">
      {!items.length ? <div className="checkout-empty"><h3>Your cart is ready for something fresh.</h3><p>Choose a product from the marketplace to get started.</p><button type="button" className="checkout-primary" onClick={() => { close(); navigate('/dashboard/customer/browse'); }}>Browse products</button></div> : <>
        {cart.buyNowItems && <div className="checkout-buy-note"><span>Buying this product</span><button type="button" onClick={() => cart.updateCheckout({ buyNowItems: null, checkoutStep: 'cart' })}>Back to my cart</button></div>}
        <section aria-label="Order items"><div className="checkout-section-heading"><h3>{cart.checkoutStep === 'cart' ? 'Your fresh picks' : 'Order summary'}</h3><span>{items.length} {items.length === 1 ? 'product' : 'products'}</span></div>
          {items.map((item) => <div key={item.id} className="checkout-item"><img src={item.image} alt={item.name}/><div className="checkout-item-details"><strong>{item.name}</strong><span>{formatCurrency((item.priceKobo ?? Math.round(item.priceValue * 100)) / 100)} per unit</span><div className="checkout-quantity"><button type="button" disabled={cart.checkoutLoading || checkingBalance} onClick={() => changeQuantity(item.id, -1)} aria-label={'Decrease quantity of ' + item.name}>−</button><span>{item.quantity}</span><button type="button" disabled={cart.checkoutLoading || checkingBalance || item.quantity >= item.stock} onClick={() => changeQuantity(item.id, 1)} aria-label={'Increase quantity of ' + item.name}>+</button></div></div><div className="checkout-item-total"><strong>{formatCurrency(((item.priceKobo ?? Math.round(item.priceValue * 100)) * item.quantity) / 100)}</strong><button type="button" disabled={cart.checkoutLoading || checkingBalance} onClick={() => cart.removeCartItem(item.id)}>Remove<span className="sr-only"> {item.name}</span></button></div></div>)}
        </section>
        {cart.checkoutStep === 'payment' && <>
          <section className="checkout-delivery"><h3>Where should we deliver?</h3><label htmlFor="checkout-address">Full delivery address</label><textarea id="checkout-address" required minLength={10} maxLength={500} rows={3} placeholder="House number, street, area and city" value={address} disabled={cart.checkoutLoading || checkingBalance} onChange={(event) => cart.updateCheckout({ deliveryAddress: event.target.value })}/><p>Include a nearby landmark so your rider can find you.</p>
            <fieldset disabled={cart.checkoutLoading || checkingBalance}><legend>Delivery option</legend>{[['standard', 'Standard delivery', 850], ['express', 'Express delivery', 1500]].map(([value, label, fee]) => <label className={'checkout-delivery-option ' + (cart.deliveryType === value ? 'is-selected' : '')} key={value}><input type="radio" name="delivery" checked={cart.deliveryType === value} onChange={() => cart.updateCheckout({ deliveryType: value })}/><span>{label}</span><strong>{formatCurrency(fee)}</strong></label>)}</fieldset>
          </section>
          <section className="checkout-payment"><h3>Pay with Market Wallet</h3><div><span>Available balance</span><strong>{wallet.walletLoaded ? formatCurrency(wallet.walletBalance) : wallet.walletLoading ? 'Loading…' : 'Unavailable'}</strong></div>{wallet.walletError && <p role="alert">Unable to refresh wallet. Try again before paying.</p>}{!hasBalance && wallet.walletLoaded && <p>You need {formatCurrency(Math.max(0, total - wallet.walletBalance))} more to complete this order.</p>}<button type="button" className="checkout-text-button" onClick={fundWallet} disabled={cart.checkoutLoading || checkingBalance}>{hasBalance ? 'Add money by card or transfer' : 'Add money to continue'}<span aria-hidden="true"> →</span></button><p className="checkout-payment-help">Your order is placed only when you press Confirm & pay.</p></section>
        </>}
        <dl className="checkout-totals"><div><dt>Subtotal</dt><dd>{formatCurrency(subtotal)}</dd></div><div><dt>{cart.checkoutStep === 'cart' ? 'Standard delivery' : 'Delivery'}</dt><dd>{formatCurrency(deliveryFee)}</dd></div><div><dt>Total</dt><dd>{formatCurrency(total)}</dd></div></dl>
      </>}
      {(error || cart.checkoutError) && <p className="checkout-error" role="alert">{error || cart.checkoutError}</p>}
      </div>
      {!!items.length && <footer className="checkout-footer">{cart.checkoutStep === 'payment' && <button type="button" className="checkout-text-button" disabled={cart.checkoutLoading || checkingBalance} onClick={() => cart.updateCheckout({ checkoutStep: 'cart' })}>← Back to review</button>}<button className="checkout-primary" type="submit" disabled={cart.checkoutLoading || checkingBalance || (cart.checkoutStep === 'payment' && (!wallet.walletLoaded || wallet.walletLoading || !hasBalance))}>{cart.checkoutLoading || checkingBalance ? 'Confirming your order…' : cart.checkoutStep === 'cart' ? 'Continue to delivery' : 'Confirm & pay ' + formatCurrency(total)}</button><p>{cart.checkoutStep === 'cart' ? 'Review your delivery address before paying.' : 'Payment is taken from your wallet when the order is accepted.'}</p></footer>}
    </form>}
  </dialog>;
}
