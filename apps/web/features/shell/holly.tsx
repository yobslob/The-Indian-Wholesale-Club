/**
 * A sprig of holly beside a heading (D-219): two leaves and three berries in a hairline, in the heading's own ink. Only on
 * the empty bag and the 404, where nothing is being bought; hidden wherever a page is plain (`[data-plain]`,
 * header-lights.tsx), and hidden with visibility, so nothing moves when the bag turns out to hold something. Static.
 */
export function Holly(): React.JSX.Element {
  return (
    <svg className="season-holly" viewBox="-14 -11 28 20" aria-hidden="true">
      <path d="M0 0C2-3 4-2.6 5-4.4 5.6-2.8 7-2.8 8-4 8.6-2.6 10-2.3 12 0 10 2.3 8.6 2.6 8 4 7 2.8 5.6 2.8 5 4.4 4 2.6 2 3 0 0ZM0 0H10.5" transform="rotate(-24)" />
      <path d="M0 0C2-3 4-2.6 5-4.4 5.6-2.8 7-2.8 8-4 8.6-2.6 10-2.3 12 0 10 2.3 8.6 2.6 8 4 7 2.8 5.6 2.8 5 4.4 4 2.6 2 3 0 0ZM0 0H10.5" transform="scale(-1 1) rotate(-24)" />
      <circle cx="-2.2" cy="3" r="2" />
      <circle cx="2.2" cy="3.4" r="2" />
      <circle cx="0" cy="6.6" r="2" />
    </svg>
  );
}
