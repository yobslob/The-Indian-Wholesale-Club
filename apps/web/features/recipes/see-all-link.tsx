import Link from 'next/link';

import { seeAllPill } from '@/features/catalog/product-row';

/**
 * The way to every recipe: the pill Home's rows had before D-212 removed them (product-row.tsx's seeAllPill; founder
 * 2026-12-02: "make the see all button like how it was in the horizontal rows on home page"). `label` finishes the name
 * for screen readers.
 */
export function SeeAllLink({
  href,
  text = 'See all',
  label,
}: {
  href: string;
  text?: string;
  label: string;
}): React.JSX.Element {
  return (
    <Link href={href} prefetch={false} className={seeAllPill}>
      {text}
      <span className="sr-only"> {label}</span>
      <span aria-hidden="true" className="-mr-1 transition-transform duration-300 group-hover:translate-x-1">
        →
      </span>
    </Link>
  );
}
