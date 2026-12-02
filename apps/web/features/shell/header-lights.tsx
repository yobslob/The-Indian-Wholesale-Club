/**
 * String lights under the navbar (D-219, founder 2026-12-02: "I really liked how we added lights and fireworks while
 * diwali"): the Diwali night's lights brought back (D-174), a wire sagging across the page and bulbs hanging from it,
 * twinkling out of step. Server-drawn in the store header (site-header.tsx); the look is CSS (`.site-lights`,
 * globals.css). Only opacity moves, slowly, because the header is always on screen and no `data-album` can pause it.
 */
const BULBS = 21;

export function HeaderLights(): React.JSX.Element {
  // the wire is a quadratic curve; a bulb at t hangs from it at 4·sag·t(1−t)
  return (
    <div className="site-lights" aria-hidden="true">
      <svg viewBox="0 0 100 10" preserveAspectRatio="none">
        <path d="M0 0 Q50 20 100 0" vectorEffect="non-scaling-stroke" />
      </svg>
      {Array.from({ length: BULBS }, (_, i) => {
        const t = (i + 0.5) / BULBS;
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

/**
 * D-219: decorate where people browse, never where they pay. A page that carries this (the bag with something in it,
 * signing in, the account, orders, a product page, the thank-you page) shows no season dress: CSS hides it with
 * `body:has([data-plain])`, so the cached header stays the same on every page and no script is needed.
 */
export function PlainPage(): React.JSX.Element {
  return <span data-plain="" hidden />;
}
