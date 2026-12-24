/**
 * The Products views (D-096): Drafts, Live, Paused, Re-check, Check before live (D-233), Weights to check (D-129), then US clearance (D-072) and
 * every product. Counts when the page has them.
 */
export function listingTabs(counts?: {
  draft: number;
  live: number;
  paused: number;
  recheck?: number | null;
  weights?: number;
  held?: number;
}): {
  href: string;
  label: string;
  key: string;
  count?: number;
}[] {
  return [
    { key: 'draft', href: '/admin/catalog?status=draft', label: 'Drafts', count: counts?.draft },
    { key: 'live', href: '/admin/catalog?status=live', label: 'Live', count: counts?.live },
    { key: 'paused', href: '/admin/catalog?status=paused', label: 'Paused', count: counts?.paused },
    { key: 'recheck', href: '/admin/listings', label: 'Re-check', count: counts?.recheck ?? undefined },
    // D-233: listings the gate keeps off the store until a person looks
    { key: 'held', href: '/admin/catalog?held=1', label: 'Check before live', count: counts?.held },
    // D-129: listings whose price rests on a missing or doubtful weight
    { key: 'weights', href: '/admin/catalog?weights=1', label: 'Weights to check', count: counts?.weights },
    // D-140 (L1): names with a brand, shop or search words, to rename
    { key: 'names', href: '/admin/catalog/names', label: 'Names to tidy' },
    // founder 2026-10-24: listings filed under a category (or type) their names don't fit
    { key: 'categories', href: '/admin/catalog/categories', label: 'Categories to check' },
    { key: 'us', href: '/admin/catalog?us=1', label: 'US clearance' },
    { key: 'all', href: '/admin/catalog', label: 'All' },
  ];
}
