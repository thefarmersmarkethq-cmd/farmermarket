import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import Button from '../ui/Button';
import SavingsTab from './SavingsTab';
import useWalletStore from '../../stores/useWalletStore';
import useUIStore from '../../stores/useUIStore';
import { formatCurrency } from '../../utils/format';
import { toKobo } from '../../utils/savings';
import { checkoutUrl } from '../../utils/wallet';
import { readPendingPayment } from '../../utils/wallet';
import useCartStore from '../../stores/useCartStore';
import './wallet.css';

const surface = 'bg-white rounded-2xl border border-outline-variant/30 p-5 sm:p-7';
const inputStyle = 'w-full rounded-xl border border-outline-variant bg-white px-4 py-3 font-body text-sm';
const messageFor = (err) => err.detail || err.message || 'Unable to process this request. Please try again.';

function WalletIcon({ name, className = '' }) {
  const paths = {
    plus: <path d="M12 5v14M5 12h14" />,
    refresh: <><path d="M20 7v5h-5M4 17v-5h5"/><path d="M6 7a7 7 0 0 1 12-1l2 3M4 15l2 3a7 7 0 0 0 12-1"/></>,
    wallet: <><path d="M20 8H5a2 2 0 0 1 0-4h13v4M4 8v11a1 1 0 0 0 1 1h15V8"/><path d="M20 12h-5v4h5"/></>,
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></>,
    search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
    download: <><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></>,
    incoming: <path d="M18 6 6 18M6 7v11h11"/>,
    outgoing: <path d="M6 18 18 6M7 6h11v11"/>,
    arrow: <path d="m9 5 7 7-7 7"/>,
    help: <><circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2m0 3h.01"/></>,
  };
  return <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

function TopUpDialog({ initialAmount, onClose, onConfirm, busy }) {
  const [amount, setAmount] = useState(initialAmount || '');
  const [error, setError] = useState('');
  const dialog = useRef(null);
  useEffect(() => { dialog.current.showModal(); }, []);
  const submit = async (event) => {
    event.preventDefault(); setError('');
    try {
      if (toKobo(amount) < 10000) throw new Error('The minimum top-up is ₦100.');
      await onConfirm(amount);
    } catch (err) { setError(messageFor(err)); }
  };
  return <dialog ref={dialog} aria-labelledby="topup-title" onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}
    className="wallet-dialog w-[calc(100%-2rem)] max-w-md rounded-3xl p-6 sm:p-8 backdrop:bg-primary/60 backdrop:backdrop-blur-sm">
    <p className="wallet-eyebrow mb-3">TOP UP YOUR BALANCE</p>
    <h2 id="topup-title" className="font-display text-xl font-bold">Add money to wallet</h2>
    <p className="mt-2 text-sm text-on-surface-variant">Choose an amount, then complete payment on Paystack. Your balance updates after confirmation.</p>
    <form onSubmit={submit} className="mt-5 flex flex-col gap-4">
      <label className="font-body text-sm font-semibold">Amount (₦)
        <input autoFocus className={inputStyle + ' mt-2'} type="number" min="100" step="0.01" required value={amount} onChange={(event) => setAmount(event.target.value)} disabled={busy} />
      </label>
      <div className="flex flex-wrap gap-2">{[2000, 5000, 10000].map((value) => <button key={value} type="button" disabled={busy} onClick={() => setAmount(String(value))}
        className="rounded-full border border-outline-variant px-3 py-2 text-xs font-bold hover:border-primary">{formatCurrency(value)}</button>)}</div>
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
      <div className="wallet-modal-actions"><Button type="button" variant="ghost" onClick={onClose} disabled={busy}>Cancel</Button>
        <Button type="submit" disabled={busy}>{busy ? 'Preparing checkout…' : 'Continue to payment'}</Button></div>
    </form>
  </dialog>;
}

export default function WalletTab() {
  const location = useLocation();
  const { walletBalance, walletTransactions, walletError, walletLoaded, walletLoading, walletBusy,
    pendingPayment, restorePendingPayment, fetchWalletData, topUp, verifyPayment, dismissPayment } = useWalletStore();
  const showToast = useUIStore((state) => state.showToast);
  const [showTopUp, setShowTopUp] = useState(false);
  const [initialAmount, setInitialAmount] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [direction, setDirection] = useState('all');
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState('');
  const [balanceHidden, setBalanceHidden] = useState(false);
  const checkoutItems = useCartStore((state) => state.buyNowItems ?? state.cartItems);
  const checkoutStep = useCartStore((state) => state.checkoutStep);
  const canResumeCheckout = checkoutStep === 'payment' && checkoutItems.length > 0;
  const callbackChecked = useRef(false);
  useEffect(() => { restorePendingPayment(); }, [restorePendingPayment]);
  useEffect(() => {
    const amount = new URLSearchParams(location.search).get('amount');
    if (amount && !readPendingPayment()) {
      try {
        if (toKobo(amount) >= 10000) { setInitialAmount(amount); setShowTopUp(true); }
      } catch { /* Invalid amounts never initiate a payment. */ }
    }
  }, [location.search]);
  const checkPayment = async () => {
    setPaymentError('');
    try {
      const result = await verifyPayment();
      setNotice(result.refreshed ? 'Payment confirmed. Your wallet is up to date.' : 'Payment confirmed. Refresh to load your updated balance.');
    } catch (err) { setPaymentError(messageFor(err)); }
  };
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const reference = params.get('reference') || params.get('trxref');
    if (reference && pendingPayment?.reference === reference && !callbackChecked.current) {
      callbackChecked.current = true;
      checkPayment();
    }
  }, [location.search, pendingPayment?.reference]);
  const openTopUp = (amount = '') => { setInitialAmount(String(amount)); setShowTopUp(true); setPaymentError(''); setNotice(''); };
  const startPayment = async (amount) => {
    const payment = await topUp(amount);
    setShowTopUp(false);
    if (!payment.sandbox) window.location.assign(checkoutUrl(payment.authorization_url));
  };
  const refresh = async () => {
    if (await fetchWalletData()) showToast('Wallet refreshed.', 'success');
  };
  const visible = walletTransactions.filter((tx) => {
    const matchesText = [tx.type, tx.reference, tx.id].some((value) => String(value || '').toLowerCase().includes(query.toLowerCase()));
    const matchesDirection = direction === 'all' || (direction === 'money-in' && tx.amount > 0) || (direction === 'money-out' && tx.amount < 0);
    return matchesText && matchesDirection && (filter === 'all' || tx.status.toLowerCase() === filter);
  });
  const copyReference = async () => {
    try { await navigator.clipboard.writeText(selected.reference || selected.id); showToast('Reference copied.', 'success'); }
    catch { showToast('Unable to copy. Select the reference to copy it manually.', 'error'); }
  };
  const exportHistory = () => {
    // Quote all fields and neutralize spreadsheet formula prefixes.
    const cell = (value) => '"' + (typeof value === 'string' ? value.replace(/^[=+@\-]/, "'$&") : String(value ?? '')).replace(/"/g, '""') + '"';
    const rows = [['Reference', 'Type', 'Amount (NGN)', 'Status', 'Date'], ...visible.map((tx) => [tx.reference || tx.id, tx.type, tx.amount, tx.status, tx.date])];
    const url = URL.createObjectURL(new Blob([rows.map((row) => row.map(cell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a'); link.href = url; link.download = 'wallet-transactions.csv'; link.click(); URL.revokeObjectURL(url);
  };
  return <div className="market-wallet font-body text-on-surface">
    {showTopUp && <TopUpDialog initialAmount={initialAmount} onClose={() => setShowTopUp(false)} onConfirm={startPayment} busy={walletBusy} />}
    <div className="wallet-page-heading">
      <div><p className="wallet-eyebrow">YOUR MONEY</p><h2>Market Wallet<span>.</span></h2><p>Your everyday shopping, a little more organised.</p></div>
      <button className="wallet-refresh" onClick={refresh} disabled={walletLoading || walletBusy}><WalletIcon name="refresh" className={walletLoading ? 'animate-spin' : ''}/><span>{walletLoading ? 'Refreshing…' : 'Refresh Balance'}</span></button>
    </div>
    {walletError && <p role="alert" className="rounded-xl bg-error/10 p-4 text-sm text-error">{walletError} Your last available data is shown.</p>}
    {notice && <p role="status" className="rounded-xl bg-primary/10 p-4 text-sm text-primary">{notice}</p>}
    {canResumeCheckout && <section className="rounded-2xl border border-primary/20 bg-white p-5 flex flex-wrap items-center justify-between gap-4"><div><h3 className="font-display font-bold">Your checkout is saved</h3><p className="mt-1 text-sm text-on-surface-variant">After adding money, review your delivery details and confirm your order.</p></div><Button onClick={() => useCartStore.getState().setIsCartOpen(true)} disabled={walletBusy}>Continue checkout</Button></section>}
    <div className="wallet-overview">
    <section aria-label="Wallet balance" className="wallet-balance">
      <div className="wallet-card-topline"><span className="wallet-account-label"><WalletIcon name="wallet"/>Shopping wallet</span><span className="wallet-currency">NGN</span></div>
      <div className="wallet-balance-content"><div className="wallet-balance-label"><span>Available balance</span><button type="button" aria-label={balanceHidden ? 'Show balance' : 'Hide balance'} onClick={() => setBalanceHidden(!balanceHidden)} aria-pressed={balanceHidden}><WalletIcon name="eye"/></button></div>
      <p className="wallet-balance-number">{balanceHidden ? '••••••' : walletLoaded ? formatCurrency(walletBalance) : walletLoading ? 'Loading…' : 'Unavailable'}</p>
      <p className="wallet-balance-caption">Ready for your next fresh find.</p></div>
      <div className="wallet-balance-actions">
        <button className="wallet-add-money" onClick={() => openTopUp()} disabled={walletBusy || !!pendingPayment}><WalletIcon name="plus"/>Add money</button>
        <span>Pay for orders directly<br/>with your wallet balance.</span>
      </div>
      <div className="wallet-quick-topups"><span>Quick top-up</span><div>{[2000, 5000, 10000].map((amount) => <button key={amount} disabled={walletBusy || !!pendingPayment} onClick={() => openTopUp(amount)}>+ {formatCurrency(amount)}</button>)}</div></div>
    </section>
    <section id="savings" aria-label="Target savings" className="wallet-savings scroll-mt-20"><SavingsTab embedded /></section>
    </div>
    {pendingPayment && <section aria-label="Pending payment" className={surface}>
      <h3 className="font-display text-lg font-bold">Payment awaiting confirmation</h3>
      <p className="mt-2 text-sm">{formatCurrency(pendingPayment.amount_kobo / 100)} · <span className="break-all font-mono">{pendingPayment.reference}</span></p>
      <p className="mt-2 text-sm text-on-surface-variant">{pendingPayment.sandbox ? 'Demo payment. No real money is moved.' : 'Complete payment on Paystack, then check its status here. An incomplete payment does not change your wallet balance.'}</p>
      {paymentError && <p role="alert" className="mt-3 text-sm text-error">{paymentError}</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        {pendingPayment.authorization_url && <a href={checkoutUrl(pendingPayment.authorization_url)} className="rounded-xl border border-outline-variant px-4 py-3 text-sm font-bold">Continue checkout</a>}
        <Button onClick={checkPayment} disabled={walletBusy}>{walletBusy ? 'Checking…' : pendingPayment.sandbox ? 'Confirm demo payment' : 'Check payment status'}</Button>
        <Button variant="ghost" onClick={() => { dismissPayment(); setPaymentError(''); }} disabled={walletBusy}>Dismiss payment</Button>
      </div>
      <p className="mt-3 text-xs text-on-surface-variant">Dismissing hides this reminder; it does not cancel a payment or refund a completed charge.</p>
    </section>}
    <div className="wallet-funding-note"><span className="wallet-provider-mark" aria-hidden="true"><i/><i/><i/></span><p><strong>A simple way to add money.</strong> Pay with a card or bank transfer through Paystack. Your balance updates after payment is confirmed.</p></div>
    <section aria-label="Wallet activity" className="wallet-activity">
      <div className="wallet-activity-heading"><div><h3>Wallet Activity</h3><p>Every top-up, purchase and refund, in one place.</p></div><button className="wallet-export" onClick={exportHistory} disabled={!visible.length}><WalletIcon name="download"/>Export CSV</button></div>
      <div className="wallet-history-controls">
        <div className="wallet-direction-tabs" aria-label="Transaction direction">{[['all', 'All activity'], ['money-in', 'Money in'], ['money-out', 'Money out']].map(([value, label]) => <button key={value} onClick={() => setDirection(value)} aria-pressed={direction === value} className={direction === value ? 'is-active' : ''}>{label}</button>)}</div>
        <div className="wallet-history-search"><label><span className="sr-only">Search transactions</span><WalletIcon name="search"/><input placeholder="Search activity" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
        <label><span className="sr-only">Filter transactions</span><select value={filter} onChange={(event) => setFilter(event.target.value)}>
          <option value="all">All statuses</option><option value="success">Successful</option><option value="pending">Pending</option><option value="failed">Failed</option>
        </select></label></div>
      </div>
      {!visible.length ? <div className="wallet-empty"><span><WalletIcon name={query || filter !== 'all' ? 'search' : 'wallet'}/></span><h4>{walletTransactions.length ? 'Nothing matches just yet' : 'Your activity starts here'}</h4><p>{walletLoading ? 'Loading transactions…' : walletTransactions.length ? 'No transactions match your filters.' : walletError ? 'Transaction history is unavailable. Refresh to try again.' : 'No transactions yet. Add money to get started.'}</p>{!walletTransactions.length && <button onClick={() => openTopUp()} disabled={walletBusy || !!pendingPayment}>Add money to your wallet <span aria-hidden="true">→</span></button>}</div> :
        <div className="wallet-transactions"><div className="wallet-transaction-labels"><span>Transaction</span><span>Date & time</span><span>Status</span><span>Amount</span><span/></div>{visible.map((tx, index) => <button key={tx.id || index} onClick={() => setSelected(tx)} aria-label={'View ' + tx.type + ' ' + (tx.reference || tx.id)} className="wallet-transaction">
          <span className="wallet-transaction-description"><span className={'wallet-direction-icon ' + (tx.amount > 0 ? 'is-credit' : '')}><WalletIcon name={tx.amount > 0 ? 'incoming' : 'outgoing'}/></span><span><strong>{tx.type}</strong><small>{tx.reference || tx.id}</small></span></span>
          <span className="wallet-transaction-date">{tx.date}</span>
          <span className={'wallet-status status-' + tx.status.toLowerCase().replace(/[^a-z]/g, '')}><i/>{tx.status}</span>
          <span className={'wallet-transaction-amount ' + (tx.amount > 0 ? 'is-credit' : '')}>{tx.amount > 0 ? '+' : ''}{formatCurrency(tx.amount)}</span><WalletIcon name="arrow" className="wallet-row-chevron"/>
        </button>)}</div>}
      <div className="wallet-history-footer"><span>Showing {visible.length} of {walletTransactions.length} transactions</span><span>Amounts in Nigerian Naira (NGN)</span></div>
    </section>
    <div className="wallet-help"><WalletIcon name="help"/><p>Something doesn’t look right? <a href="/contact">We’re here to help.</a></p><span>Keep your payment reference handy.</span></div>
    {selected && <TransactionDetails transaction={selected} onClose={() => setSelected(null)} onCopy={copyReference} />}
  </div>;
}

function TransactionDetails({ transaction: tx, onClose, onCopy }) {
  const dialog = useRef(null);
  useEffect(() => { dialog.current.showModal(); }, []);
  return <dialog ref={dialog} aria-labelledby="transaction-title" onCancel={onClose} className="wallet-dialog w-[calc(100%-2rem)] max-w-md rounded-3xl p-6 backdrop:bg-primary/60">
    <p className="wallet-eyebrow mb-3">YOUR WALLET RECORD</p>
    <h2 id="transaction-title" className="font-display text-xl font-bold">Transaction details</h2>
    <dl className="my-5 space-y-3 text-sm">{[['Type', tx.type], ['Amount', formatCurrency(tx.amount)], ['Status', tx.status], ['Date', tx.date], ['Reference', tx.reference || tx.id]].map(([label, value]) => <div key={label}><dt className="text-on-surface-variant">{label}</dt><dd className="mt-1 break-all font-semibold">{value}</dd></div>)}</dl>
    <div className="wallet-modal-actions"><Button variant="ghost" onClick={onClose}>Close</Button><Button onClick={onCopy}>Copy reference</Button></div>
  </dialog>;
}
