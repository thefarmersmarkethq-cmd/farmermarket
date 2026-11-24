import React from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import CartDrawer from '../../components/dashboard/CartDrawer';
import ProductDetailsModal from '../../components/dashboard/ProductDetailsModal';
import useCartStore from '../../stores/useCartStore';
import useProductStore from '../../stores/useProductStore';
import useWalletStore from '../../stores/useWalletStore';
import useOrderStore from '../../stores/useOrderStore';
import api from '../../services/api';
vi.mock('../../services/api', () => ({ default: {
  orders: { place: vi.fn() }, wallet: { getBalance: vi.fn(), getHistory: vi.fn() },
} }));
const product = { id: 'tomatoes', name: 'Tomatoes', priceValue: 1500, priceKobo: 150000, stock: 5, image: '/product_tomatoes.png' };
function Location() { const location = useLocation(); return <p data-testid="location">{location.pathname + location.search}</p>; }
beforeEach(() => {
  cleanup(); sessionStorage.clear(); vi.resetAllMocks();
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  useCartStore.getState().restoreCheckout(); useWalletStore.getState().resetWallet();
  useProductStore.setState({ selectedProduct: product, modalQuantity: 2 });
  useOrderStore.setState({ orders: [], selectedOrderForTracking: null });
  api.wallet.getBalance.mockResolvedValue({ balance_kobo: 1000000 });
  api.wallet.getHistory.mockResolvedValue([]);
  api.orders.place.mockResolvedValue({ order_id: 'ORD-TEST', total_kobo: 385000, status: 'Processing' });
});
function app() { render(<MemoryRouter initialEntries={['/dashboard/customer/browse']}><ProductDetailsModal/><CartDrawer/><Location/></MemoryRouter>); }
it('takes Buy Now through delivery review, explicit payment, confirmation and tracking', async () => {
  app(); fireEvent.click(screen.getByRole('button', { name: 'Buy Now' }));
  expect(screen.getByRole('dialog', { name: 'Review & checkout' })).toBeInTheDocument();
  expect(api.orders.place).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('Full delivery address'), { target: { value: '15 Farm Road, Ikeja, Lagos' } });
  const pay = screen.getByRole('button', { name: /Confirm & pay/ });
  await waitFor(() => expect(pay).toBeEnabled());
  fireEvent.click(pay);
  expect(await screen.findByRole('heading', { name: 'Your order is in.' })).toBeInTheDocument();
  expect(api.orders.place).toHaveBeenCalledTimes(1);
  expect(api.orders.place).toHaveBeenCalledWith(expect.objectContaining({ delivery_address: '15 Farm Road, Ikeja, Lagos', delivery_type: 'standard', items: [{ product_id: 'tomatoes', quantity: 2, unit_price: 150000 }] }), expect.any(String));
  fireEvent.click(screen.getByRole('button', { name: 'Track order' }));
  expect(screen.getByTestId('location')).toHaveTextContent('/dashboard/customer/orders');
  expect(useOrderStore.getState().selectedOrderForTracking.id).toBe('ORD-TEST');
});
it('keeps a low-balance purchase and delivery choice while going to wallet funding', async () => {
  api.wallet.getBalance.mockResolvedValue({ balance_kobo: 10000 });
  app(); fireEvent.click(screen.getByRole('button', { name: 'Buy Now' }));
  fireEvent.change(screen.getByLabelText('Full delivery address'), { target: { value: '3 Food Street, Abuja' } });
  fireEvent.click(screen.getByLabelText(/Express delivery/));
  await screen.findByText(/You need/);
  expect(screen.getByRole('button', { name: /Confirm & pay/ })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: /Add money to continue/ }));
  expect(screen.getByTestId('location')).toHaveTextContent('wallet?checkout=resume&amount=4400.00');
  useCartStore.getState().restoreCheckout();
  expect(useCartStore.getState().deliveryAddress).toBe('3 Food Street, Abuja');
  expect(useCartStore.getState().deliveryType).toBe('express');
  expect(useCartStore.getState().getCheckoutItems()).toHaveLength(1);
  expect(api.orders.place).not.toHaveBeenCalled();
});
it('shows an order error without clearing the purchase or claiming confirmation', async () => {
  api.orders.place.mockRejectedValue({ detail: 'Product is no longer in stock.' });
  app(); fireEvent.click(screen.getByRole('button', { name: 'Buy Now' }));
  fireEvent.change(screen.getByLabelText('Full delivery address'), { target: { value: '15 Farm Road, Lagos' } });
  const pay = screen.getByRole('button', { name: /Confirm & pay/ });
  await waitFor(() => expect(pay).toBeEnabled()); fireEvent.click(pay);
  expect(await screen.findByRole('alert')).toHaveTextContent('Product is no longer in stock.');
  expect(useCartStore.getState().getCheckoutItems()).toHaveLength(1);
  expect(screen.queryByRole('heading', { name: 'Your order is in.' })).not.toBeInTheDocument();
});
