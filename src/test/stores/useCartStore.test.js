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
    useCartStore.setState({
      cartItems: [],
      isCartOpen: false,
    });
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
});
