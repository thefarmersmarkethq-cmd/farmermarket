import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Signup from '../../pages/Signup';
import Login from '../../pages/Login';
import SavingsTab from '../../components/dashboard/SavingsTab';
import WalletTab from '../../components/dashboard/WalletTab';
import api from '../../services/api';

vi.mock('../../services/api', () => ({ default: {
  auth: { register: vi.fn() },
  savings: { status: vi.fn(), list: vi.fn(), create: vi.fn(), fund: vi.fn() },
} }));
beforeEach(() => { cleanup(); vi.resetAllMocks(); });
const signup = (props) => render(<MemoryRouter><Signup {...props} /></MemoryRouter>);
it('offers savings goal creation inside the wallet', async () => {
  api.savings.status.mockResolvedValue({ enabled: true, account_ready: true });
  api.savings.list.mockResolvedValue([]);
  render(<MemoryRouter><WalletTab /></MemoryRouter>);
  expect(screen.getByRole('heading', { name: /Market Wallet/ })).toBeInTheDocument();
  fireEvent.click(await screen.findByRole('button', { name: /Manage savings/ }));
  expect(await screen.findByRole('button', { name: 'Create goal' })).toBeInTheDocument();
  expect(screen.getByRole('region', { name: 'Target savings' })).toContainElement(screen.getByLabelText('Goal name'));
  expect(screen.queryByRole('button', { name: 'View savings goals' })).not.toBeInTheDocument();
});
const fillBuyer = () => {
  fireEvent.change(screen.getByPlaceholderText('Amara'), { target: { value: 'Jane' } });
  fireEvent.change(screen.getByPlaceholderText('Bayo'), { target: { value: 'Doe' } });
  fireEvent.change(screen.getByPlaceholderText('amara@example.com'), { target: { value: 'jane@example.com' } });
  fireEvent.change(screen.getByPlaceholderText('Create a strong password'), { target: { value: 'password123' } });
};
it('public login has no farmer or admin portal links', () => {
  render(<MemoryRouter><Login /></MemoryRouter>);
  expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).not.toEqual(expect.arrayContaining(['/farmer/login']));
  expect(screen.queryByRole('link', { name: /vendor portal|system console/i })).not.toBeInTheDocument();
});
it('public signup ignores a farmer role passed through navigation state', () => {
  render(<MemoryRouter initialEntries={[{ pathname: '/signup', state: { role: 'farmer' } }]}><Signup /></MemoryRouter>);
  expect(screen.getByRole('button', { name: 'An individual' })).toBeInTheDocument();
  expect(screen.queryByText('I am a Farmer')).not.toBeInTheDocument();
});
it('submits individual buyer metadata', async () => {
  api.auth.register.mockResolvedValue({});
  signup();
  fillBuyer();
  fireEvent.click(screen.getByRole('button', { name: 'Create Account' }));
  await waitFor(() => expect(api.auth.register).toHaveBeenCalledWith(expect.objectContaining({ role: 'customer', account_type: 'individual' })));
});
it('submits business metadata while retaining customer permissions', async () => {
  api.auth.register.mockResolvedValue({});
  signup();
  fireEvent.click(screen.getByRole('button', { name: 'A business' }));
  fillBuyer();
  fireEvent.change(screen.getByLabelText('Business name'), { target: { value: 'Fresh Foods Ltd' } });
  fireEvent.change(screen.getByLabelText('Business phone'), { target: { value: '08012345678' } });
  fireEvent.click(screen.getByRole('button', { name: 'Create Account' }));
  await waitFor(() => expect(api.auth.register).toHaveBeenCalledWith(expect.objectContaining({ role: 'customer', account_type: 'business', business_name: 'Fresh Foods Ltd' })));
});
it('provides farmer registration only on the dedicated portal', async () => {
  api.auth.register.mockResolvedValue({});
  signup({ farmerPortal: true });
  fillBuyer();
  fireEvent.click(screen.getByRole('button', { name: 'Create Account' }));
  await waitFor(() => expect(api.auth.register).toHaveBeenCalledWith(expect.objectContaining({ role: 'vendor' })));
  expect(screen.queryByRole('button', { name: 'A business' })).not.toBeInTheDocument();
});
it('keeps saving controls unavailable when the backend is missing', async () => {
  api.savings.status.mockRejectedValue({ status: 404 });
  render(<SavingsTab />);
  expect(await screen.findByRole('alert')).toHaveTextContent('awaiting activation');
  expect(screen.queryByRole('button', { name: 'Create goal' })).not.toBeInTheDocument();
  expect(api.savings.list).not.toHaveBeenCalled();
});
it('creates a goal with kobo amounts and an idempotency key', async () => {
  api.savings.status.mockResolvedValue({ enabled: true, account_ready: true, mode: 'sandbox' });
  api.savings.list.mockResolvedValue([]);
  api.savings.create.mockResolvedValue({ id: 'new-goal' });
  render(<SavingsTab />);
  await screen.findByRole('button', { name: 'Create goal' });
  fireEvent.change(screen.getByLabelText('Goal name'), { target: { value: 'Food budget' } });
  fireEvent.change(screen.getByLabelText('Target amount (₦)'), { target: { value: '105.25' } });
  const date = new Date(); date.setDate(date.getDate() + 100);
  fireEvent.change(screen.getByLabelText('Target date'), { target: { value: date.toISOString().slice(0, 10) } });
  fireEvent.click(screen.getByRole('button', { name: 'Create goal' }));
  await waitFor(() => expect(api.savings.create).toHaveBeenCalledWith(expect.objectContaining({ target_amount_kobo: 10525 }), expect.any(String)));
});
it('never reports a failed funding request as success', async () => {
  api.savings.status.mockResolvedValue({ enabled: true, account_ready: true });
  api.savings.list.mockResolvedValue([{ id: 'g', name: 'Food', status: 'active', balance_kobo: 0, target_amount_kobo: 50000, maturity_date: '2027-12-01' }]);
  api.savings.fund.mockRejectedValue({ detail: 'Insufficient funds' });
  render(<SavingsTab />);
  const input = await screen.findByLabelText('Add to savings (₦)');
  fireEvent.change(input, { target: { value: '200' } });
  fireEvent.click(screen.getByRole('button', { name: 'Add money' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Insufficient funds');
  expect(screen.queryByRole('status')).not.toBeInTheDocument();
});
