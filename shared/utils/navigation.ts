/**
 * Navigation & External Deep Linking Utilities
 * Provides helpers for Apple Maps, Google Maps GPS navigation, and phone dialer links.
 */

const Platform = {
  OS: typeof navigator !== 'undefined' && /iPhone|iPad|iPod/i.test(navigator.userAgent) ? 'ios' : 'android',
};
const Linking = {
  canOpenURL: async (_url: string) => true,
  openURL: async (url: string) => {
    if (typeof window !== 'undefined') {
      window.open(url, '_blank');
      return true;
    }
    return true;
  },
};

export interface LocationDestination {
  lat?: number;
  lng?: number;
  address?: string;
  label?: string;
}

/**
 * Generate Apple Maps URL for iOS devices
 */
export function getAppleMapsUrl(dest: LocationDestination): string {
  const { lat, lng, address, label } = dest;
  const encodedLabel = encodeURIComponent(label || address || 'Destination');

  if (lat !== undefined && lng !== undefined) {
    return `maps://?q=${encodedLabel}&ll=${lat},${lng}`;
  }

  const encodedAddress = encodeURIComponent(address || '');
  return `maps://?q=${encodedAddress}`;
}

/**
 * Generate Google Maps URL
 */
export function getGoogleMapsUrl(dest: LocationDestination): string {
  const { lat, lng, address } = dest;

  if (lat !== undefined && lng !== undefined) {
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  }

  const encodedAddress = encodeURIComponent(address || '');
  return `https://www.google.com/maps/search/?api=1&query=${encodedAddress}`;
}

/**
 * Generate platform-appropriate maps navigation link
 */
export function getMapsNavigationUrl(dest: LocationDestination): string {
  if (Platform.OS === 'ios') {
    return getAppleMapsUrl(dest);
  }
  return getGoogleMapsUrl(dest);
}

/**
 * Clean phone number and generate tel: dialer link
 */
export function getPhoneCallUrl(phone: string): string {
  if (!phone) return '';
  // Retain only valid telephone characters (+ and digits)
  const cleaned = phone.replace(/[^\d+]/g, '');
  return `tel:${cleaned}`;
}

/**
 * Open external maps application with destination coordinates or address
 */
export async function openMapsNavigation(dest: LocationDestination): Promise<boolean> {
  const primaryUrl = getMapsNavigationUrl(dest);
  const fallbackUrl = getGoogleMapsUrl(dest);

  try {
    const canOpenPrimary = await Linking.canOpenURL(primaryUrl);
    if (canOpenPrimary) {
      await Linking.openURL(primaryUrl);
      return true;
    }

    const canOpenFallback = await Linking.canOpenURL(fallbackUrl);
    if (canOpenFallback) {
      await Linking.openURL(fallbackUrl);
      return true;
    }

    return false;
  } catch (error) {
    console.warn('Failed to launch maps navigation:', error);
    try {
      await Linking.openURL(fallbackUrl);
      return true;
    } catch {
      return false;
    }
  }
}

/**
 * Launch phone dialer with provided telephone number
 */
export async function openPhoneDialer(phone: string): Promise<boolean> {
  const url = getPhoneCallUrl(phone);
  if (!url) return false;

  try {
    const canOpen = await Linking.canOpenURL(url);
    if (canOpen) {
      await Linking.openURL(url);
      return true;
    }
    return false;
  } catch (error) {
    console.warn('Failed to open phone dialer:', error);
    return false;
  }
}
