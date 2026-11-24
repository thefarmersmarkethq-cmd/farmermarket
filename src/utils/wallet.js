import { getSession } from './session';

export const walletStorageKey = () => `fm_wallet_payment:${getSession().email || ''}`;

export function readPendingPayment() {
  try {
    const payment = JSON.parse(sessionStorage.getItem(walletStorageKey()));
    if (!payment || typeof payment.reference !== 'string' || !Number.isSafeInteger(payment.amount_kobo) || payment.amount_kobo <= 0) return null;
    if (payment.authorization_url) checkoutUrl(payment.authorization_url);
    return payment;
  } catch { return null; }
}

export function checkoutUrl(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.hostname !== 'checkout.paystack.com' || url.username || url.password) {
    throw new Error('The payment service returned an invalid checkout link.');
  }
  return url.href;
}

export function mapWalletTransaction(tx) {
  const credit = /^(top[ -]?up|refund|credit|deposit)$/i.test(tx.type || '');
  if (!Number.isSafeInteger(tx.amount_kobo)) throw new Error('Invalid wallet transaction amount.');
  return {
    ...tx,
    id: tx.id || tx.reference,
    type: tx.type || 'Transaction',
    amount: (credit ? Math.abs(tx.amount_kobo) : -Math.abs(tx.amount_kobo)) / 100,
    date: tx.created_at ? new Date(tx.created_at).toLocaleString() : 'Date unavailable',
    status: tx.status || 'Unknown',
  };
}
