/**
 * ────────────────────────────────────────────────────────────────
 *  SITE CONFIGURATION  —  Farm-Connect / Farmers Market
 * ────────────────────────────────────────────────────────────────
 *  SITE_URL is a PLACEHOLDER domain. Replace it with the real
 *  production domain (e.g. https://farmersmarket.ng) before going
 *  live, then update the same placeholder in:
 *
 *    - index.html                      (canonical, og:url, JSON-LD)
 *    - public/robots.txt               (Sitemap: line)
 *    - public/sitemap.xml              (all <loc> entries)
 *    - public/llms.txt                 (all absolute URLs)
 *    - public/mcp-actions.json         ("site" field)
 *    - public/.well-known/agent.json   ("url" fields)
 *
 *  This module is the single source of truth used by the React app
 *  (canonical URLs, per-route meta tags, Open Graph overrides).
 */
export const SITE_URL = 'https://farmconnect.example.com';
export const SITE_NAME = 'Farmers Market';
export const SITE_TAGLINE = 'Fresh food, your budget, your terms.';
export const SITE_DESCRIPTION =
  'Farmers Market connects Nigerian households directly with local farms. Buy fresh produce at fair prices, on your terms — no middlemen, no markups.';
export const SITE_IMAGE = `${SITE_URL}/hero_farm.png`;
export const SITE_LOCALE = 'en_NG';

/** Default meta description used by usePageMeta when none is supplied. */
export const DEFAULT_DESCRIPTION = SITE_DESCRIPTION;
