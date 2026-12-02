/**
 * String lights (D-219, founder 2026-12-02: "I really liked how we added lights and fireworks while diwali"): the Diwali
 * night's lights brought back (D-174), a wire sagging across its box and bulbs hanging from it, twinkling out of step.
 * Server-drawn; the look is CSS by class (`.site-lights` under the store header, `.hc-lights` along Home's dusk card,
 * globals.css). Only opacity moves.
 */
export function StringLights({ className, bulbs }: { className: string; bulbs: number }): React.JSX.Element {
  // the wire is a quadratic curve; a bulb at t hangs from it at 4·sag·t(1−t)
  return (
    <div className={className} aria-hidden="true">
      <svg viewBox="0 0 100 10" preserveAspectRatio="none">
        <path d="M0 0 Q50 20 100 0" vectorEffect="non-scaling-stroke" />
      </svg>
      {Array.from({ length: bulbs }, (_, i) => {
        const t = (i + 0.5) / bulbs;
        return (
          <i
            key={i}
            style={
              {
                left: `${t * 100}%`,
                top: `${4 * 10 * t * (1 - t)}px`,
                '--i': i,
              } as React.CSSProperties
            }
          />
        );
      })}
    </div>
  );
}

/** Under the store header (site-header.tsx): slow, because the header is always on screen and no `data-album` can pause it. */
export function HeaderLights(): React.JSX.Element {
  return <StringLights className="site-lights" bulbs={21} />;
}

/**
 * D-219: decorate where people browse, never where they pay. A page that carries this (the bag with something in it,
 * signing in, the account, orders, a product page, the thank-you page) shows no season dress: CSS hides it with
 * `body:has([data-plain])`, so the cached header stays the same on every page and no script is needed.
 */
export function PlainPage(): React.JSX.Element {
  return <span data-plain="" hidden />;
}
