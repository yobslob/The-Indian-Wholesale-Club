import styles from './home-hero.module.css';

/**
 * The wreath's bulbs and the candles in the Christmas posters (D-219): real lights in the photo, made to breathe. One dot
 * or glow per light, placed in % of the stage (home-hero.module.css), so it stays on its bulb whatever the crop. Measured
 * from the posters' brightest points and checked by eye at 2x. Two sets, one per picture, switched by the same media
 * query as the <picture>'s sources: never both. Server-drawn; opacity and scale only, paused off screen (`data-album`).
 */
type Spot = readonly [x: number, y: number];

const WIDE_BULBS: readonly Spot[] = [
  [76.9, 6.9],
  [91.7, 11.2],
  [91.1, 3.2],
  [84.4, 26.7],
  [78.9, 5.9],
  [78.8, 23.9],
  [78.1, 17.5],
  [78.6, 13.0],
  [91.0, 17.5],
  [83.0, 25.3],
  [92.2, 25.5],
  [89.9, 8.3],
  [84.5, 31.6],
  [80.2, 25.2],
];
const WIDE_CANDLES: readonly Spot[] = [
  [42.3, 54.6],
  [43.9, 57.6],
];
const TALL_BULBS: readonly Spot[] = [
  [76.4, 11.4],
  [98.0, 13.2],
  [74.2, 13.7],
  [85.8, 21.2],
  [83.6, 20.0],
  [75.0, 3.2],
  [77.5, 4.9],
  [97.4, 7.6],
  [75.6, 18.8],
  [86.8, 25.3],
  [98.4, 3.1],
  [68.8, 10.1],
  [94.8, 5.8],
];
const TALL_CANDLES: readonly Spot[] = [
  [9.9, 65.7],
  [14.4, 68.9],
];

function Lights({
  bulbs,
  candles,
  className,
}: {
  bulbs: readonly Spot[];
  candles: readonly Spot[];
  className: string;
}): React.JSX.Element {
  return (
    <span className={className}>
      {candles.map(([x, y]) => (
        <i key={`c${x}`} className={styles.candle} style={{ left: `${x}%`, top: `${y}%` }} />
      ))}
      {bulbs.map(([x, y], i) => (
        <i
          key={`b${x}-${y}`}
          className={styles.bulb}
          style={{ left: `${x}%`, top: `${y}%`, '--i': i } as React.CSSProperties}
        />
      ))}
    </span>
  );
}

export function HeroGlints(): React.JSX.Element {
  return (
    <span className={styles.glints} aria-hidden="true">
      <Lights bulbs={WIDE_BULBS} candles={WIDE_CANDLES} className={styles.glintsWide} />
      <Lights bulbs={TALL_BULBS} candles={TALL_CANDLES} className={styles.glintsTall} />
    </span>
  );
}
