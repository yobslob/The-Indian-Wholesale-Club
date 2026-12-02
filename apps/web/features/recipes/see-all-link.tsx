import Link from 'next/link';

/**
 * The way to every recipe (founder 2026-12-02: "a better minimalistic see all button on recipes"): the words and a small
 * round arrow, no box or underline; the arrow fills and nudges on hover. `label` finishes the name for screen readers.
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
    <Link
      href={href}
      prefetch={false}
      className="font-ui text-ink group inline-flex min-h-11 flex-none items-center gap-2 text-[14px] font-medium"
    >
      {text}
      <span className="sr-only"> {label}</span>
      <span
        aria-hidden="true"
        className="border-ink group-hover:bg-ink group-hover:text-paper grid size-7 place-items-center rounded-full border text-[13px] transition-colors duration-300"
      >
        <span className="transition-transform duration-300 group-hover:translate-x-0.5">→</span>
      </span>
    </Link>
  );
}
