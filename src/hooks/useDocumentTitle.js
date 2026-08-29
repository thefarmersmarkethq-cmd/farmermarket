import { usePageMeta } from './usePageMeta';

/**
 * Legacy title-only hook. Kept for backwards compatibility —
 * now delegates to usePageMeta so every route gets consistent
 * <title>, description, canonical and Open Graph handling.
 */
export function useDocumentTitle(title) {
  usePageMeta({ title });
}
