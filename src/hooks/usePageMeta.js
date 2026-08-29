import { useEffect } from 'react';
import { SITE_URL, SITE_NAME, DEFAULT_DESCRIPTION } from '../utils/siteConfig';

/**
 * Helpers to create/update <meta> and <link> tags in <head>.
 * Each returns a reference so the effect can restore the previous
 * value (or remove the tag entirely) on unmount.
 */

const setMeta = (key, content, attribute = 'name') => {
  const selector = `meta[${attribute}="${key}"]`;
  let el = document.head.querySelector(selector);
  const existed = Boolean(el);
  const previous = existed ? el.getAttribute('content') : null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attribute, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
  return { existed, previous, el };
};

const setLink = (rel, href) => {
  const selector = `link[rel="${rel}"]`;
  let el = document.head.querySelector(selector);
  const existed = Boolean(el);
  const previous = existed ? el.getAttribute('href') : null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
  return { existed, previous, el };
};

const restoreTag = (ref, valueAttr) => {
  if (ref.existed) {
    ref.el.setAttribute(valueAttr, ref.previous);
  } else {
    ref.el.remove();
  }
};

/**
 * usePageMeta — lightweight per-route <head> management.
 *
 * Sets document.title, meta description, robots, canonical URL and
 * the Open Graph tags (og:title, og:description, og:url, og:image)
 * for the current route. Restores the previous values on unmount.
 *
 * Usage (drop-in replacement for useDocumentTitle):
 *
 *   usePageMeta({
 *     title: 'About Us',
 *     description: '…',
 *     noindex: false,        // true for auth/error pages
 *     canonical: undefined,  // defaults to SITE_URL + current path
 *     image: undefined,      // absolute og:image URL override
 *   });
 *
 * No external dependencies — plain DOM manipulation only.
 */
export function usePageMeta({
  title,
  description,
  canonical,
  image,
  noindex = false,
} = {}) {
  useEffect(() => {
    const pageTitle = title ? `${title} | ${SITE_NAME}` : SITE_NAME;
    const pageDescription = description || DEFAULT_DESCRIPTION;
    const pageCanonical = canonical || `${SITE_URL}${window.location.pathname}`;

    const refs = [];

    // Title
    const prevTitle = document.title;
    document.title = pageTitle;

    // Standard meta
    refs.push({ ...setMeta('description', pageDescription, 'name'), valueAttr: 'content' });
    refs.push({ ...setMeta('robots', noindex ? 'noindex, nofollow' : 'index, follow', 'name'), valueAttr: 'content' });

    // Canonical
    refs.push({ ...setLink('canonical', pageCanonical), valueAttr: 'href' });

    // Open Graph
    refs.push({ ...setMeta('og:title', pageTitle, 'property'), valueAttr: 'content' });
    refs.push({ ...setMeta('og:description', pageDescription, 'property'), valueAttr: 'content' });
    refs.push({ ...setMeta('og:url', pageCanonical, 'property'), valueAttr: 'content' });
    if (image) {
      refs.push({ ...setMeta('og:image', image, 'property'), valueAttr: 'content' });
    }

    return () => {
      document.title = prevTitle;
      refs.forEach((ref) => restoreTag(ref, ref.valueAttr));
    };
  }, [title, description, canonical, image, noindex]);
}

export default usePageMeta;
