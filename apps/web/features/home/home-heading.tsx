import Link from 'next/link';

/** A Home section's heading, its one line and its way on (docs/brand.md §Type). */
export function HomeHeading({ id, title, sub, href, link }: { id: string; title: string; sub?: string; href?: string; link?: string }): React.JSX.Element {
  return (
    <div className="section-head">
      <div>
        <h2 id={id} className="section-title">
          {title}
        </h2>
        {sub ? <p>{sub}</p> : null}
      </div>
      {href && link ? (
        <Link href={href} prefetch={false} className="soft-button">
          {link}
          <span className="sr-only"> {title}</span>
        </Link>
      ) : null}
    </div>
  );
}
