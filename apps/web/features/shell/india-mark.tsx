import { INDIA_MARK } from '@repo/shared/india-map/mark';

/**
 * India's outline once per page as a symbol (D-161), for the bag's bar, which draws it with `<use href="#india-mark">`, so the
 * path rides in the HTML once and never in the JavaScript.
 */
export function IndiaSymbol(): React.JSX.Element {
  return (
    <svg width="0" height="0" aria-hidden="true" focusable="false" className="absolute">
      <symbol id="india-mark" viewBox={INDIA_MARK.viewBox}>
        <path d={INDIA_MARK.path} vectorEffect="non-scaling-stroke" />
      </symbol>
    </svg>
  );
}
