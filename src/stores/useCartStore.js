import { create } from 'zustand';
import api from '../services/api';
import { getSession } from '../utils/session';

const storageKey = () => 'fm_checkout:' + (getSession().email || '');
const unitKobo = (item) => item.priceKobo ?? Math.round(Number(item.priceValue || 0) * 100);
const initial = () => ({ cartItems: [], buyNowItems: null, isCartOpen: false, checkoutStep: 'cart', deliveryAddress: '', deliveryType: 'standard', checkoutLoading: false, checkoutError: '', confirmedOrder: null, requestKey: null, requestSignature: null });
const save = (state) => {
  try {
    sessionStorage.setItem(storageKey(), JSON.stringify({ cartItems: state.cartItems, buyNowItems: state.buyNowItems, checkoutStep: state.checkoutStep === 'confirmation' ? 'cart' : state.checkoutStep,
      deliveryAddress: state.deliveryAddress, deliveryType: state.deliveryType, requestKey: state.requestKey, requestSignature: state.requestSignature }));
  } catch { /* Shopping remains usable if browser storage is unavailable. */ }
};
function itemWithQuantity(product, quantity) {
  if (!Number.isSafeInteger(quantity) || quantity < 1) throw new Error('Choose a valid quantity.');
  if (Number.isFinite(product.stock) && product.stock < quantity) throw new Error('Only ' + product.stock + ' of ' + product.name + ' are available.');
  if (!Number.isSafeInteger(unitKobo(product)) || unitKobo(product) <= 0) throw new Error('This product is not available for purchase.');
  return { ...product, quantity };
}

const useCartStore = create((set, get) => {
  const change = (updates) => { set(updates); save(get()); };
  return {
    ...initial(),
    getCartCount: () => get().cartItems.reduce((sum, item) => sum + item.quantity, 0),
    getCartSubtotal: () => get().cartItems.reduce((sum, item) => sum + unitKobo(item) * item.quantity, 0) / 100,
    getCheckoutItems: () => get().buyNowItems ?? get().cartItems,
    getCheckoutSubtotal: () => get().getCheckoutItems().reduce((sum, item) => sum + unitKobo(item) * item.quantity, 0) / 100,
    updateCheckout: (updates) => change(updates),
    setIsCartOpen: (open) => {
      if (get().checkoutLoading) return;
      change({ isCartOpen: open, ...(get().confirmedOrder ? { confirmedOrder: null, checkoutStep: 'cart', buyNowItems: null } : {}) });
    },
    restoreCheckout: () => {
      try {
        const draft = JSON.parse(sessionStorage.getItem(storageKey()));
        if (!Array.isArray(draft?.cartItems)) { set(initial()); return; }
        const validItems = (items) => items.map((item) => itemWithQuantity(item, item.quantity));
        set({ ...initial(), cartItems: validItems(draft.cartItems), buyNowItems: Array.isArray(draft.buyNowItems) ? validItems(draft.buyNowItems) : null,
          checkoutStep: draft.checkoutStep === 'payment' ? 'payment' : 'cart', deliveryAddress: typeof draft.deliveryAddress === 'string' ? draft.deliveryAddress : '',
          deliveryType: draft.deliveryType === 'express' ? 'express' : 'standard', requestKey: draft.requestKey || null, requestSignature: draft.requestSignature || null });
      } catch { set(initial()); }
    },
    addToCart: (product, quantity = 1) => {
      const existing = get().cartItems.find((item) => item.id === product.id);
      const item = itemWithQuantity(product, quantity + (existing?.quantity || 0));
      change({ cartItems: existing ? get().cartItems.map((old) => old.id === product.id ? item : old) : [...get().cartItems, item],
        buyNowItems: null, checkoutStep: 'cart', confirmedOrder: null, checkoutError: '', isCartOpen: true });
    },
    addToCartFromModal: (product, quantity = 1) => get().addToCart(product, quantity),
    moveToCart: (product) => get().addToCart(product),
    updateCartQuantity: (productId, delta) => {
      const items = get().getCheckoutItems();
      const updated = items.flatMap((item) => item.id !== productId ? [item] : item.quantity + delta <= 0 ? [] : [itemWithQuantity(item, item.quantity + delta)]);
      change(get().buyNowItems ? { buyNowItems: updated } : { cartItems: updated });
    },
    removeCartItem: (productId) => {
      const updated = get().getCheckoutItems().filter((item) => item.id !== productId);
      change(get().buyNowItems ? { buyNowItems: updated } : { cartItems: updated });
    },
    clearCart: () => change({ cartItems: [], buyNowItems: null }),
    // Buy starts a reviewable checkout. It never places or pays for an order.
    buyNow: (product, quantity = 1) => change({ buyNowItems: [itemWithQuantity(product, quantity)], checkoutStep: 'payment', checkoutError: '', confirmedOrder: null, isCartOpen: true }),
    checkout: async (deliveryFee, address, deliveryType) => {
      if (get().checkoutLoading) throw new Error('Your order is already being submitted.');
      const state = get();
      const selected = state.getCheckoutItems();
      if (!selected.length) throw new Error('Your cart is empty.');
      if (!address?.trim() || address.trim().length < 10) throw new Error('Enter your full delivery address, including street and city.');
      const items = selected.map((item) => { itemWithQuantity(item, item.quantity); return { product_id: item.id, quantity: item.quantity, unit_price: unitKobo(item) }; });
      const payload = { items, delivery_address: address.trim(), delivery_type: deliveryType || 'standard' };
      const signature = JSON.stringify(payload);
      const key = signature === state.requestSignature && state.requestKey ? state.requestKey : crypto.randomUUID();
      const owner = storageKey();
      change({ checkoutLoading: true, checkoutError: '', requestSignature: signature, requestKey: key });
      try {
        const response = await api.orders.place(payload, key);
        if (storageKey() !== owner) throw new Error('Your session changed. Check your orders before trying again.');
        const id = response?.order_id || response?.id;
        if (!id) throw new Error('Order confirmation is unavailable. Check your orders before trying again.');
        const subtotal = selected.reduce((sum, item) => sum + unitKobo(item) * item.quantity, 0) / 100;
        const order = { id, date: 'Just now', status: response.status || 'Processing', address: address.trim(), deliveryType: payload.delivery_type,
          total: Number.isSafeInteger(response.total_kobo) ? response.total_kobo / 100 : subtotal + deliveryFee,
          itemsSummary: selected.map((item) => item.quantity + ' x ' + item.name).join(', '),
          items: selected.map((item) => ({ name: item.name, qty: item.quantity, price: unitKobo(item) / 100, sub: unitKobo(item) * item.quantity / 100 })) };
        change({ cartItems: state.buyNowItems ? state.cartItems : [], buyNowItems: null, checkoutStep: 'confirmation', confirmedOrder: order, isCartOpen: true, requestKey: null, requestSignature: null });
        return order;
      } catch (err) {
        if (storageKey() === owner) change({ checkoutError: err.detail || err.message || 'Unable to place your order. Please try again.' });
        throw err;
      } finally { if (storageKey() === owner) set({ checkoutLoading: false }); }
    },
  };
});

export default useCartStore;
