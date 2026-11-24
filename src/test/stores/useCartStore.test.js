import { describe, it, expect, beforeEach, vi } from 'vitest';

vi.mock('../../services/api', () => ({
  default: {
    orders: {
      place: vi.fn(),
    },
  },
}));

vi.mock('../../utils/format', () => ({
  generateId: vi.fn(() => 'TEST123'),
}));

vi.mock('../../utils/session', () => ({
  getSession: vi.fn(() => ({ isAuthenticated: true, role: 'customer', email: 'test@test.com', token: 'abc' })),
}));

import useCartStore from '../../stores/useCartStore';
import api from '../../services/api';

describe('useCartStore', () => {
  const mockProduct = {
    id: '1',
    name: 'Rice',
    priceValue: 5000,
    priceKobo: 500000,
    category: 'Grains',
    stock: 10,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    useCartStore.getState().restoreCheckout();
  });

  it('starts with empty cart', () => {
    const state = useCartStore.getState();
    expect(state.cartItems).toEqual([]);
    expect(state.isCartOpen).toBe(false);
  });

  it('adds item to cart', () => {
    useCartStore.getState().addToCart(mockProduct, 2);
    const state = useCartStore.getState();
    expect(state.cartItems).toHaveLength(1);
    expect(state.cartItems[0].id).toBe('1');
    expect(state.cartItems[0].quantity).toBe(2);
    expect(state.isCartOpen).toBe(true);
  });

  it('increments quantity for existing item', () => {
    useCartStore.getState().addToCart(mockProduct, 1);
    useCartStore.getState().addToCart(mockProduct, 3);
    const state = useCartStore.getState();
    expect(state.cartItems).toHaveLength(1);
    expect(state.cartItems[0].quantity).toBe(4);
  });

  it('calculates item count', () => {
    useCartStore.getState().addToCart(mockProduct, 2);
    useCartStore.getState().addToCart({ ...mockProduct, id: '2', name: 'Beans' }, 3);
    expect(useCartStore.getState().getCartCount()).toBe(5);
  });

  it('removes item from cart', () => {
    useCartStore.getState().addToCart(mockProduct, 1);
    useCartStore.getState().removeCartItem('1');
    expect(useCartStore.getState().cartItems).toHaveLength(0);
  });

  it('clears cart', () => {
    useCartStore.getState().addToCart(mockProduct, 1);
    useCartStore.getState().clearCart();
    expect(useCartStore.getState().cartItems).toEqual([]);
  });

  it('starts Buy Now at delivery review without charging or replacing the regular cart', () => {
    useCartStore.getState().addToCart(mockProduct, 1);
    useCartStore.getState().buyNow({ ...mockProduct, id: 'other' }, 2);
    expect(api.orders.place).not.toHaveBeenCalled();
    expect(useCartStore.getState().checkoutStep).toBe('payment');
    expect(useCartStore.getState().getCheckoutItems()[0].id).toBe('other');
    expect(useCartStore.getState().cartItems[0].id).toBe('1');
  });
  it('requires a full delivery address before submitting an order', async () => {
    useCartStore.getState().addToCart(mockProduct);
    await expect(useCartStore.getState().checkout(850, '', 'standard')).rejects.toThrow('full delivery address');
    expect(api.orders.place).not.toHaveBeenCalled();
  });
  it('preserves checkout and its retry key after an uncertain response', async () => {
    useCartStore.getState().addToCart(mockProduct);
    api.orders.place.mockResolvedValue({});
    await expect(useCartStore.getState().checkout(850, '10 Test Road, Lagos', 'standard')).rejects.toThrow('confirmation is unavailable');
    const key = api.orders.place.mock.calls[0][1];
    expect(useCartStore.getState().cartItems).toHaveLength(1);
    api.orders.place.mockResolvedValue({ order_id: 'ORD-NEW' });
    await useCartStore.getState().checkout(850, '10 Test Road, Lagos', 'standard');
    expect(api.orders.place.mock.calls[1][1]).toBe(key);
    expect(useCartStore.getState().checkoutStep).toBe('confirmation');
    expect(useCartStore.getState().confirmedOrder.id).toBe('ORD-NEW');
  });
  it('restores the selected purchase and delivery draft after a payment redirect', () => {
    useCartStore.getState().buyNow(mockProduct, 2);
    useCartStore.getState().updateCheckout({ deliveryAddress: '5 Market Street, Abuja', deliveryType: 'express', isCartOpen: false });
    useCartStore.setState({ cartItems: [], buyNowItems: null, deliveryAddress: '', deliveryType: 'standard' });
    useCartStore.getState().restoreCheckout();
    expect(useCartStore.getState().getCheckoutItems()[0].quantity).toBe(2);
    expect(useCartStore.getState().deliveryAddress).toBe('5 Market Street, Abuja');
    expect(useCartStore.getState().deliveryType).toBe('express');
    expect(useCartStore.getState().checkoutStep).toBe('payment');
  });
  it('preserves unrelated cart items after a Buy Now purchase', async () => {
    useCartStore.getState().addToCart(mockProduct);
    useCartStore.getState().buyNow({ ...mockProduct, id: 'other', priceKobo: 10025 }, 2);
    api.orders.place.mockResolvedValue({ order_id: 'ORD-ONE', total_kobo: 105050 });
    const order = await useCartStore.getState().checkout(850, '10 Test Road, Lagos', 'standard');
    expect(order.total).toBe(1050.50);
    expect(order.items[0].price).toBe(100.25);
    expect(useCartStore.getState().cartItems[0].id).toBe('1');
    expect(api.orders.place).toHaveBeenCalledWith(expect.objectContaining({ items: [{ product_id: 'other', quantity: 2, unit_price: 10025 }] }), expect.any(String));
  });
  it('rejects quantities beyond available stock', () => {
    expect(() => useCartStore.getState().addToCart(mockProduct, 11)).toThrow('Only 10');
    useCartStore.getState().addToCart(mockProduct, 10);
    expect(() => useCartStore.getState().updateCartQuantity('1', 1)).toThrow('Only 10');
    expect(useCartStore.getState().cartItems[0].quantity).toBe(10);
  });
});
