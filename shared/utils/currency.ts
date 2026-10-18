/**
 * Currency & Financial Calculations Utility (Kobo <-> Naira)
 * All backend and internal financial values are strictly stored as integers in KOBO (100 Kobo = ₦1.00).
 */

export const DELIVERY_FEES_KOBO = {
  standard: 85000, // ₦850.00
  express: 150000, // ₦1,500.00
  riderBase: 125000, // ₦1,250.00 base payout for courier
} as const;

export const DEFAULT_PLATFORM_FEE_PERCENT = 5; // 5%
export const MIN_TOPUP_KOBO = 10000; // ₦100.00 minimum top-up
export const MIN_TOPUP_NAIRA = 100;

/**
 * Format Kobo integer to Nigerian Naira display string (e.g. 150000 -> "₦1,500.00")
 */
export function formatKoboToNaira(kobo?: number | null, includeDecimals = true): string {
  if (kobo === null || kobo === undefined || isNaN(kobo)) {
    return includeDecimals ? '₦0.00' : '₦0';
  }

  const naira = kobo / 100;
  return formatNaira(naira, includeDecimals);
}

/**
 * Format Naira numeric amount to formatted string (e.g. 1500 -> "₦1,500.00")
 */
export function formatNaira(naira?: number | null, includeDecimals = true): string {
  if (naira === null || naira === undefined || isNaN(naira)) {
    return includeDecimals ? '₦0.00' : '₦0';
  }

  const sign = naira < 0 ? '-' : '';
  const absNaira = Math.abs(naira);

  const options: Intl.NumberFormatOptions = {
    minimumFractionDigits: includeDecimals ? 2 : 0,
    maximumFractionDigits: includeDecimals ? 2 : 0,
  };

  const formattedNumber = absNaira.toLocaleString('en-NG', options);
  return `${sign}₦${formattedNumber}`;
}

/**
 * Parse any Naira input (string or number) into integer Kobo.
 * e.g. "₦1,500.50" -> 150050, 1500 -> 150000
 */
export function parseNairaToKobo(value: number | string | null | undefined): number {
  if (value === null || value === undefined) {
    return 0;
  }

  if (typeof value === 'number') {
    if (isNaN(value)) return 0;
    return Math.round(value * 100);
  }

  // Clean string: remove "₦", commas, whitespace
  const cleaned = value.replace(/[₦,\s]/g, '').trim();
  const parsed = parseFloat(cleaned);
  if (isNaN(parsed)) {
    return 0;
  }

  return Math.round(parsed * 100);
}

/**
 * Convert Kobo integer to numeric Naira (e.g. 150000 -> 1500)
 */
export function parseKoboToNaira(kobo?: number | null): number {
  if (kobo === null || kobo === undefined || isNaN(kobo)) {
    return 0;
  }
  return Number((kobo / 100).toFixed(2));
}

/**
 * Get delivery fee in Kobo for a given delivery type
 */
export function getDeliveryFeeKobo(deliveryType: 'standard' | 'express' = 'standard'): number {
  return deliveryType === 'express' ? DELIVERY_FEES_KOBO.express : DELIVERY_FEES_KOBO.standard;
}

/**
 * Calculate items subtotal in Kobo
 */
export function calculateSubtotalKobo(
  items: Array<{ priceKobo?: number; priceValue?: number; quantity: number }>
): number {
  if (!items || !Array.isArray(items)) {
    return 0;
  }

  return items.reduce((total, item) => {
    const unitKobo = item.priceKobo !== undefined ? item.priceKobo : parseNairaToKobo(item.priceValue || 0);
    const qty = Math.max(0, item.quantity || 0);
    return total + unitKobo * qty;
  }, 0);
}

/**
 * Calculate grand total in Kobo
 */
export function calculateTotalKobo(
  subtotalKobo: number,
  deliveryFeeKobo: number,
  discountKobo = 0
): number {
  const safeSubtotal = Math.max(0, subtotalKobo || 0);
  const safeDelivery = Math.max(0, deliveryFeeKobo || 0);
  const safeDiscount = Math.max(0, discountKobo || 0);
  return Math.max(0, safeSubtotal + safeDelivery - safeDiscount);
}

/**
 * Calculate farmer earnings after deducting platform commission
 */
export function calculateFarmerEarningsKobo(
  subtotalKobo: number,
  platformFeePercentage = DEFAULT_PLATFORM_FEE_PERCENT
): number {
  const safeSubtotal = Math.max(0, subtotalKobo || 0);
  const commission = Math.round((safeSubtotal * platformFeePercentage) / 100);
  return Math.max(0, safeSubtotal - commission);
}

/**
 * Validate wallet top-up input
 */
export function validateTopUpAmount(nairaAmount: number | string): {
  isValid: boolean;
  error?: string;
  koboAmount?: number;
} {
  const kobo = parseNairaToKobo(nairaAmount);

  if (isNaN(kobo) || kobo <= 0) {
    return {
      isValid: false,
      error: 'Please enter a valid amount',
      koboAmount: 0,
    };
  }

  if (kobo < MIN_TOPUP_KOBO) {
    return {
      isValid: false,
      error: `Minimum top-up amount is ₦${MIN_TOPUP_NAIRA.toLocaleString()}`,
      koboAmount: kobo,
    };
  }

  return {
    isValid: true,
    koboAmount: kobo,
  };
}
