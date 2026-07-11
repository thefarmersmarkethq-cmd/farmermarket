/**
 * Formats a number as Nigerian Naira currency.
 * @param {number} amount
 * @returns {string}  e.g. "₦12,000"
 */
export const formatCurrency = (amount) => `₦${(amount ?? 0).toLocaleString()}`;

/**
 * Generates a collision-resistant unique ID using crypto.randomUUID().
 * Falls back to a timestamp+random combo on environments that don't support it.
 * @param {string} prefix - e.g. 'FM', 'WTX', 'PAY', 'TRX'
 * @returns {string}  e.g. "#FM-A1B2C3D4"
 */
export const generateId = (prefix = '') => {
  const uid =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase()
      : Math.random().toString(36).slice(2, 10).toUpperCase();
  return prefix ? `${prefix}-${uid}` : uid;
};
