import React from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import WalletTab from '../../components/dashboard/WalletTab';
import useWalletStore from '../../stores/useWalletStore';

vi.mock('../../components/dashboard/SavingsTab', () => ({ default: () => <h2>Target Savings</h2> }));
beforeEach(() => {
  cleanup(); sessionStorage.clear(); useWalletStore.getState().resetWallet();
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
});
const renderWallet = () => render(<MemoryRouter><WalletTab /></MemoryRouter>);
it('opens a prefilled amount dialog without claiming the top-up succeeded', () => {
  renderWallet();
  fireEvent.click(screen.getByRole('button', { name: '+ ₦5,000' }));
  expect(screen.getByRole('dialog', { name: 'Add money to wallet' })).toBeInTheDocument();
  expect(screen.getByLabelText('Amount (₦)')).toHaveValue(5000);
  expect(screen.getByRole('button', { name: 'Continue to payment' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.queryByText('2 Active')).not.toBeInTheDocument();
});
it('filters actual transaction statuses and opens transaction details', () => {
  useWalletStore.setState({ walletLoaded: true, walletBalance: 250.75, walletTransactions: [
    { id: 'one', reference: 'PAY-FAILED', type: 'TopUp', amount: 200, date: 'Today', status: 'Failed' },
    { id: 'two', reference: 'PAY-PENDING', type: 'Refund', amount: 50, date: 'Today', status: 'Pending' },
  ] });
  renderWallet();
  expect(screen.getByText('₦250.75')).toBeInTheDocument();
  expect(screen.queryByText('Success')).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Filter transactions'), { target: { value: 'failed' } });
  expect(screen.queryByText('PAY-PENDING')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'View TopUp PAY-FAILED' }));
  expect(screen.getByRole('dialog', { name: 'Transaction details' })).toHaveTextContent('Failed');
  fireEvent.click(screen.getByRole('button', { name: 'Close' }));
  fireEvent.change(screen.getByLabelText('Search transactions'), { target: { value: 'missing' } });
  expect(screen.getByText('No transactions match your filters.')).toBeInTheDocument();
});
