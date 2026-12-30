import { mediaPath } from '@repo/shared/domain';

/** Brand (D-009). The logo: features/shell/logo.tsx (D-226). */
export const SITE_NAME = 'The Indian Wholesale Club';
export const SITE_SHORT_NAME = 'IWC';

/** Customer info pages (storefront.md). No admin link anywhere (D-006). */
export const INFO_LINKS = [
  { href: '/about', label: 'About us' },
  { href: '/how-it-works', label: 'How it works' },
  { href: '/faq', label: 'FAQ' },
  { href: '/shipping', label: 'Shipping & replacements' },
  { href: '/contact', label: 'Contact' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms' },
] as const;

/**
 * IWC's own profiles (D-258): the footer of every page, the store's structured data (`sameAs`, json-ld.ts) and llms.txt.
 * Each platform's lasting address, without the tracking a shared link carries; Facebook's by the page's number, so it
 * holds when the page is renamed.
 */
export const SOCIAL_LINKS = [
  { id: 'instagram', name: 'Instagram', href: 'https://www.instagram.com/indianwholesaleclub/' },
  { id: 'tiktok', name: 'TikTok', href: 'https://www.tiktok.com/@indianwholesaleclub' },
  { id: 'youtube', name: 'YouTube', href: 'https://www.youtube.com/@IndianWholesaleClub-US' },
  { id: 'facebook', name: 'Facebook', href: 'https://www.facebook.com/profile.php?id=61597105930146' },
] as const;

/**
 * Links to an info page are not prefetched (D-116): from a store page they open the @info glass panel (D-092), whose
 * routes render on request (see `app/(store)/@info/`), so a prefetch would be a server call per link on every page.
 */
export const isInfoPath = (href: string): boolean => INFO_LINKS.some((l) => l.href === href);

/** What a shared link shows when its page has no photo of its own: the logo on the store's background (public/images/share.png). */
export const SHARE_IMAGE = { url: '/images/share.png', width: 1200, height: 630, alt: SITE_NAME };

/** A product or region photo's address on the site (`product-media`; packages/shared `mediaPath`, D-140). */
export function mediaUrl(storagePath: string): string {
  return mediaPath('product-media', storagePath);
}


/**
 * Only same-site relative paths are allowed as a post-login destination
 * (prevents open redirects such as //evil.example or https://…).
 */
export function safeNextPath(value: string | null | undefined, fallback: string): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\'))
    return fallback;
  return value;
}
