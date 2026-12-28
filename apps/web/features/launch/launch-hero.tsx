import Link from 'next/link';

import { OwnName } from '@/features/regions/state-card';

import { Countdown } from './countdown';
import { StateSignUp } from './sign-up';
import { dressOf, LAUNCH, openingTime } from './words';

import type { Launch } from '@repo/db/store';

/**
 * D-240: a state's opening, at the top of Home while an admin shows it: over Home's room. Before the opening: the
 * headline, the hour, the days left and the sign-up; from the opening, one button to the state. Which of the two follows the
 * state itself, never the clock.
 */
export function LaunchPoster({ launch }: { launch: Launch }): React.JSX.Element {
  const dress = dressOf(launch.slug);
  const [first, second] = launch.open ? LAUNCH.hereLines(launch.name) : LAUNCH.soonLines(launch.name);
  return (
    <section aria-label={`${first} ${second}`} className="launch font-ui" data-launch={launch.open ? 'open' : 'soon'}>
      <div>
        <OwnName slug={launch.slug} className="launch-own" />
        <h2>
          {first} {second}
        </h2>
        <p>{launch.open ? dress.here : dress.soon}</p>
      </div>
      <div className="launch-act">
        <p className="launch-when">{launch.open ? LAUNCH.open : LAUNCH.opens(openingTime(launch.opens_at))}</p>
        {launch.open ? (
          <Link href={`/states/${launch.slug}`} className="main-button">
            {LAUNCH.shop(launch.name)}
          </Link>
        ) : (
          <>
            <Countdown to={launch.opens_at} />
            <StateSignUp state={launch.slug} name={launch.name} dark />
          </>
        )}
      </div>
    </section>
  );
}
