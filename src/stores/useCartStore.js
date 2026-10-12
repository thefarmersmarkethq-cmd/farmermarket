/**
 * useCartStore — Cart Items, Quantities, Checkout
 *
 * Extracts all cart-related state from CustomerContext.
 * Also manages isCartOpen for the CartDrawer.
 */
import { create } from 'zustand';
import api from '../services/api';
import useAuthStore from './useAuthStore';

const useCartStore = create((set, get) => ({
  // ── State ──────────────────────────────────────────────────────────────
  cartItems: [],
  isCartOpen: false,

  // ── Computed ───────────────────────────────────────────────────────────
  getCartCount: () => get().cartItems.reduce((sum, item) => sum + item.quantity, 0),
  getCartSubtotal: () => get().cartItems.reduce((sum, item) => sum + (Number(item.priceValue) || 0) * item.quantity, 0),

  // ── Actions ────────────────────────────────────────────────────────────

  setIsCartOpen: (open) => set({ isCartOpen: open }),

  /** Add item to cart with a given quantity */
  addToCart: (product, quantityToAdd = 1) => {
    set((state) => {
      const existing = state.cartItems.find((item) => item.id === product.id);
      const newItems = existing
        ? state.cartItems.map((item) =>
            item.id === product.id ? { ...item, quantity: item.quantity + quantityToAdd } : item
          )
        : [...state.cartItems, { ...product, quantity: quantityToAdd }];

      return { cartItems: newItems, isCartOpen: true };
    });
  },

  /** Add item to cart from the product details modal */
  addToCartFromModal: (product, modalQuantity = 1) => {
    set((state) => {
      const existing = state.cartItems.find((item) => item.id === product.id);
      const newItems = existing
        ? state.cartItems.map((item) =>
            item.id === product.id ? { ...item, quantity: item.quantity + modalQuantity } : item
          )
        : [...state.cartItems, { ...product, quantity: modalQuantity }];

      return { cartItems: newItems, isCartOpen: true };
    });
  },

  /** Update quantity (+1 or -1) */
  updateCartQuantity: (productId, delta) => {
    set((state) => ({
      cartItems: state.cartItems
        .map((item) => (item.id === productId ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0),
    }));
  },

  /** Remove item from cart */
  removeCartItem: (productId) => {
    set((state) => ({
      cartItems: state.cartItems.filter((item) => item.id !== productId),
    }));
  },

  /** Move item from wishlist to cart */
  moveToCart: (product) => {
    set((state) => {
      const existing = state.cartItems.find((item) => item.id === product.id);
      const newItems = existing
        ? state.cartItems.map((item) =>
            item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
          )
        : [...state.cartItems, { ...product, quantity: 1 }];

      return { cartItems: newItems, isCartOpen: true };
    });
  },

  /** Clear the cart (after successful checkout) */
  clearCart: () => set({ cartItems: [] }),

  /**
   * Perform checkout: place order, update wallet, return result.
   * @param {number} deliveryFee
   * @param {string} [deliveryAddress]
   * @param {string} [deliveryType]
   * @returns {Promise<object>} - the new order
   */
  checkout: async (deliveryFee, deliveryAddress, deliveryType) => {
    const state = get();
    if (state.cartItems.length === 0) {
      throw { status: 400, detail: 'Cart is empty.' };
    }
    const subtotal = state.getCartSubtotal();
    const grandTotal = subtotal + deliveryFee;

    const items = state.cartItems.map(item => ({
      product_id: item.id,
      quantity: item.quantity,
      unit_price: item.priceKobo || Math.round(Number(item.priceValue || 0) * 100),
    }));

    // Place order — on failure propagate error and KEEP cart (never fake success)
    const res = await api.orders.place({
      items,
      delivery_address: deliveryAddress || 'Default Address, Lagos',
      delivery_type: deliveryType || (deliveryFee === 1500 ? 'express' : 'standard'),
    });

    const newOrder = {
      id: res?.order_id || res?.id,
      date: 'Just now',
      status: 'Processing',
      badge: 'bg-surface text-on-surface-variant',
      total: grandTotal,
      itemsSummary: state.cartItems.map(item => `${item.quantity}kg ${item.name}`).join(' + '),
      items: [
        ...state.cartItems.map(item => ({
          name: item.name,
          qty: item.quantity,
          price: Number(item.priceValue) || 0,
          sub: (Number(item.priceValue) || 0) * item.quantity,
        })),
        { name: 'Delivery', qty: 1, price: deliveryFee, sub: deliveryFee },
      ],
    };

    // Clear cart only on confirmed backend success
    set({ cartItems: [], isCartOpen: false });

    return newOrder;
  },

  /**
   * Buy Now: place a single-item order immediately.
   * @param {object} product
   * @param {number} quantity
   * @returns {Promise<object>} - the new order info
   */
  buyNow: async (product, quantity) => {
    const unitPriceKobo = product.priceKobo || Math.round(Number(product.priceValue || 0) * 100);
    const totalKobo = (unitPriceKobo * quantity) + (850 * 100);
    const totalNaira = Math.round(totalKobo / 100);

    // Fix: use the user's saved delivery address instead of hardcoded 'Default Address, Lagos'
    const user = useAuthStore.getState().user;
    const deliveryAddress = user?.delivery_address || user?.address || '14 Admiralty Way, Lekki Phase 1, Lagos State';

    const res = await api.orders.place({
      items: [{
        product_id: product.id,
        quantity: quantity,
        unit_price: unitPriceKobo,
      }],
      delivery_address: deliveryAddress,
      delivery_type: 'standard',
    });

    if (!res?.order_id && !res?.id) {
      throw { status: 500, detail: 'Order placement failed: no order id returned.' };
    }

    return {
      orderId: res?.order_id || res?.id,
      total: totalNaira,
      productName: product.name,
      quantity,
    };
  },
}));

export default useCartStore;
