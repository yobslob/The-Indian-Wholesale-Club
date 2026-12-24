import { StateSignUp } from './sign-up';
import { CLOSED, LAUNCH, openingTime } from './words';

/** D-240: what a closed state's page says in place of its shelf: that it opens, when it is known, and the sign-up. */
export function ClosedState({
  slug,
  name,
  opensAt,
}: {
  slug: string;
  name: string;
  opensAt: string | null;
}): React.JSX.Element {
  return (
    <section
      aria-label={CLOSED.head(name)}
      className="bg-surface mb-8 grid gap-5 rounded-lg p-[clamp(18px,2.4vw,40px)] md:grid-cols-2 md:items-center"
    >
      <div>
        <h2 className="font-heading text-[clamp(22px,2vw,34px)] font-medium leading-tight tracking-[-0.02em]">
          {CLOSED.head(name)}
        </h2>
        <p className="text-ink-muted mb-0 mt-2 max-w-[44ch] text-[15px]">
          {opensAt ? (
            <b className="text-ink font-semibold">{LAUNCH.opens(openingTime(opensAt))}. </b>
          ) : null}
          {CLOSED.body}
        </p>
      </div>
      <StateSignUp state={slug} name={name} />
    </section>
  );
}
