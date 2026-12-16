import { FlightArt } from './flight-art';

/**
 * The flight (founder 2026-10-30: "a plane flying from india to us carrying a banner of diwali or free delivery on
 * 49.99"; then "make it smaller the path to be straight, instead of a hut make US border outlined in states"; D-224:
 * "generate the map for each country … and change accordingly on the home page as country is changed"): a small band,
 * India's gold outline on the left, the shopper's country with its states on the right, a straight dashed line between
 * them, and a side-view plane crossing it at a steady speed towing a cloth banner (flight-art.tsx). The banner says the
 * free-delivery line (from the store's policy).
 */
export function Flight({
  free,
  compact = false,
}: {
  free: string | null;
  /** Inside a card (Home's wide season window, D-174): the phone drawing at every width, so the banner stays readable. */
  compact?: boolean;
}): React.JSX.Element {
  return (
    <section aria-label="From India to your door" className="flight-band">
      <FlightArt free={free} compact={compact} />
    </section>
  );
}
