import Link from 'next/link';

import { Countdown } from './countdown';
import { LaunchArt, LoneKite } from './launch-art';
import styles from './launch-hero.module.css';
import { StateSignUp } from './sign-up';
import { dressOf, LAUNCH, openingTime } from './words';

import type { Launch } from '@repo/db/store';

/**
 * D-240: what stands in the hero's picture while a launch is shown (home-hero.tsx keeps its frame, its panel and the four
 * doors). Before the opening: the headline, the hour, the days left and the sign-up. From the opening: the headline and one
 * button to the state. Which of the two follows the state itself, never the clock.
 */
export function LaunchPoster({ launch }: { launch: Launch }): React.JSX.Element {
  const dress = dressOf(launch.slug);
  const [first, second] = launch.open
    ? LAUNCH.hereLines(launch.name)
    : LAUNCH.soonLines(launch.name);
  return (
    <div className={styles.poster} data-launch={launch.open ? 'open' : 'soon'}>
      <LaunchArt art={dress.art} className={styles.art} />
      {dress.art === 'kites' ? <LoneKite className={styles.kite} /> : null}
      <div className={styles.words}>
        <p className={styles.kicker}>
          {launch.open ? LAUNCH.open : LAUNCH.opens(openingTime(launch.opens_at))}
        </p>
        <h2 className={styles.headline}>
          <span>{first}</span> <em>{second}</em>
        </h2>
        <p className={styles.line}>{launch.open ? dress.here : dress.soon}</p>
        {launch.open ? (
          <Link href={`/states/${launch.slug}`} className={styles.button}>
            {LAUNCH.shop(launch.name)}
          </Link>
        ) : (
          <>
            <Countdown to={launch.opens_at} />
            <StateSignUp state={launch.slug} name={launch.name} dark />
          </>
        )}
      </div>
    </div>
  );
}
