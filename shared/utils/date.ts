/**
 * Date, Time & Freshness Utilities
 * Formats dates, relative timestamps, and harvest freshness indicators.
 */

/**
 * Format a date string or timestamp to a readable date (e.g. "30 Aug 2026" or "Aug 30, 2026")
 */
export function formatDate(
  dateInput?: string | number | Date | null,
  options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }
): string {
  if (!dateInput) return '';

  try {
    const date = new Date(dateInput);
    if (isNaN(date.getTime())) return String(dateInput);
    return date.toLocaleDateString('en-NG', options);
  } catch {
    return String(dateInput);
  }
}

/**
 * Format date with time (e.g. "30 Aug, 2:30 PM")
 */
export function formatDateTime(dateInput?: string | number | Date | null): string {
  if (!dateInput) return '';

  try {
    const date = new Date(dateInput);
    if (isNaN(date.getTime())) return String(dateInput);
    return date.toLocaleDateString('en-NG', {
      day: 'numeric',
      month: 'short',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    });
  } catch {
    return String(dateInput);
  }
}

/**
 * Calculate relative time (e.g. "just now", "10 mins ago", "2 hours ago", "Yesterday", "3 days ago")
 */
export function formatRelativeTime(dateInput?: string | number | Date | null): string {
  if (!dateInput) return '';

  try {
    const date = new Date(dateInput);
    if (isNaN(date.getTime())) return String(dateInput);

    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHours = Math.floor(diffMin / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffSec < 45) return 'just now';
    if (diffMin < 60) return `${diffMin} min${diffMin === 1 ? '' : 's'} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;

    return formatDate(date);
  } catch {
    return String(dateInput);
  }
}

/**
 * Format produce harvest freshness (e.g. "Harvested Today", "Harvested Yesterday", "Harvested 2 days ago")
 */
export function formatHarvestFreshness(harvestDateInput?: string | null): string {
  if (!harvestDateInput) return 'Fresh Harvest';

  const lower = harvestDateInput.toLowerCase().trim();
  if (lower === 'today' || lower === 'yesterday') {
    return `Harvested ${harvestDateInput}`;
  }

  try {
    const harvestDate = new Date(harvestDateInput);
    if (isNaN(harvestDate.getTime())) {
      return `Harvested ${harvestDateInput}`;
    }

    const now = new Date();
    // Clear time components for pure day comparison
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const harvestDay = new Date(harvestDate.getFullYear(), harvestDate.getMonth(), harvestDate.getDate());

    const diffDays = Math.round((today.getTime() - harvestDay.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays <= 0) return 'Harvested Today';
    if (diffDays === 1) return 'Harvested Yesterday';
    if (diffDays < 7) return `Harvested ${diffDays} days ago`;

    return `Harvested ${formatDate(harvestDate, { day: 'numeric', month: 'short' })}`;
  } catch {
    return `Harvested ${harvestDateInput}`;
  }
}

/**
 * Format estimated delivery ETA (e.g. "25–35 mins" or "2–4 hrs")
 */
export function formatDeliveryETA(deliveryType: 'standard' | 'express' = 'standard'): string {
  return deliveryType === 'express' ? '25–45 mins' : '2–4 hours';
}
