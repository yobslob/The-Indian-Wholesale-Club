/**
 * The small drawings of Home's season (homecoming-windows.tsx, first-order-band.tsx): line art, no images, no requests.
 * Dressed for Christmas (D-219): a bauble, a snowflake, and New Year's firework (Diwali's, D-174), drawn only when
 * SEASON.fireworks is on. D-204: the arch windows and their drawings left Home.
 */

/** The buttons' arrow, in a hairline ring that fills on hover (D-176). */
export function Arrow(): React.JSX.Element {
  return (
    <span className="hc-go-ring" aria-hidden="true">
      <svg viewBox="0 0 16 16">
        <path d="M3.5 8h9M9 4.5 12.5 8 9 11.5" />
      </svg>
    </span>
  );
}

/** A bauble hanging from the garland on a thin thread, swinging a little from the thread's top. */
export function Bauble({ className }: { className: string }): React.JSX.Element {
  return (
    <svg className={`hc-bauble ${className}`} viewBox="-10 0 20 44" aria-hidden="true">
      <path className="hc-bauble-thread" d="M0 0V22" />
      <rect className="hc-bauble-cap" x="-2.5" y="21" width="5" height="4" rx="1" />
      <circle cx="0" cy="34" r="9" />
      <path className="hc-bauble-shine" d="M-5.5 31a6.5 6.5 0 0 1 4-4.5" />
    </svg>
  );
}

const at = (r: number, deg: number): string =>
  `${(r * Math.cos((deg * Math.PI) / 180)).toFixed(2)} ${(r * Math.sin((deg * Math.PI) / 180)).toFixed(2)}`;
// six spokes, each with a V near its tip
const FLAKE = [90, 150, 210, 270, 330, 30]
  .map((a) => `M0 0L${at(9, a)}M${at(7.6, a - 22)}L${at(5, a)}L${at(7.6, a + 22)}`)
  .join('');

/** A six-spoke snowflake in a hairline: falls behind the dusk card's words. */
export function Snowflake(): React.JSX.Element {
  return (
    <svg className="hc-flake-art" viewBox="-10 -10 20 20">
      <path d={FLAKE} />
    </svg>
  );
}

/** A firework: twelve rays that spread from the middle and fade, again and again (Diwali's, D-174; New Year, D-219). */
export function Burst({ className }: { className: string }): React.JSX.Element {
  const rays = Array.from({ length: 12 }, (_, i) => (i * 30 * Math.PI) / 180);
  return (
    <svg className={`hc-burst ${className}`} viewBox="-20 -20 40 40" aria-hidden="true">
      {rays.map((a) => (
        <path
          key={a}
          d={`M${(Math.cos(a) * 7).toFixed(2)} ${(Math.sin(a) * 7).toFixed(2)} L${(Math.cos(a) * 17).toFixed(2)} ${(Math.sin(a) * 17).toFixed(2)}`}
        />
      ))}
    </svg>
  );
}
