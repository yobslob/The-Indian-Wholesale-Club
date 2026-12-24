import { ratingsFrom } from '@repo/shared/domain';

import { Stars } from './stars';

import type { ReviewsSummary } from '@repo/db/store';

/**
 * Ratings on the product page (D-239): the average and how many gave each star, all of them from customers who received the
 * piece (the order page asks them, rate-pieces.tsx). Nothing at all until there is one.
 */
export function ReviewsSection({ reviews }: { reviews: ReviewsSummary }): React.JSX.Element | null {
  if (reviews.count === 0 || reviews.average === null) return null;
  const average = reviews.average.toFixed(1);
  return (
    <section aria-labelledby="reviews" className="py-[clamp(28px,3.4vw,56px)]">
      <h2 id="reviews" className="font-heading mb-[clamp(18px,2vw,28px)] text-[clamp(26px,2.2vw,38px)] font-medium leading-tight tracking-[-0.025em]">
        Ratings
      </h2>
      <div className="bg-surface max-w-[420px] rounded-lg p-[clamp(18px,2vw,32px)]">
        <p className="font-heading m-0 text-6xl font-medium leading-none tracking-[-0.04em]">{average}</p>
        <Stars rating={reviews.average} label={`${average} out of 5`} />
        <p className="text-ink-muted m-0 text-sm">{ratingsFrom(reviews.count)}</p>
        <div className="font-ui mt-4 grid gap-1.5 text-xs font-medium" aria-hidden="true">
          {(['5', '4', '3', '2', '1'] as const).map((star) => {
            const n = reviews.histogram[star] ?? 0;
            return (
              <div key={star} className="grid grid-cols-[14px_1fr_28px] items-center gap-2">
                {star}
                <i className="bg-line rounded-pill block h-1.5 overflow-hidden">
                  <b className="bg-ink block h-full" style={{ width: `${(n / reviews.count) * 100}%` }} />
                </i>
                {n}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
