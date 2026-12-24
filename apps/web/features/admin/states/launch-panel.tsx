import { CLOSED, dressOf, LAUNCH, openingTime, SIGN_UP } from '@/features/launch/words';

import { showLaunchAction } from '../actions/states';
import { ConfirmButton } from '../confirm';
import { button, secondaryButton } from '../styles';

/** D-240, D-019: every word the site would show, so showing it is approving it. */
export function LaunchPanel({
  slug,
  name,
  opensAt,
  shown,
  isOpen,
}: {
  slug: string;
  name: string;
  opensAt: string;
  shown: boolean;
  isOpen: boolean;
}): React.JSX.Element {
  const dress = dressOf(slug);
  const rows: [string, string][] = [
    [
      'Before it opens',
      `${LAUNCH.opens(openingTime(opensAt))} · ${LAUNCH.soonLines(name).join(' ')} · ${dress.soon}`,
    ],
    [
      'Once it is open',
      `${LAUNCH.open} · ${LAUNCH.hereLines(name).join(' ')} · ${dress.here} · ${LAUNCH.shop(name)}`,
    ],
    ['The ad on the navbar', dress.ad.join(' ')],
    ['The sign-up', `${SIGN_UP.label(name)} · ${SIGN_UP.consent(name)} · ${SIGN_UP.done(name)}`],
    ['A closed state', `${CLOSED.head('Punjab')} ${CLOSED.body}`],
  ];
  return (
    <div className="space-y-3">
      <dl className="grid gap-x-4 gap-y-2 text-[14px] sm:grid-cols-[170px_1fr]">
        {rows.map(([where, words]) => (
          <div key={where} className="contents">
            <dt className="text-ink-muted">{where}</dt>
            <dd className="m-0">{words}</dd>
          </div>
        ))}
      </dl>
      {shown ? (
        <div className="flex flex-wrap items-center gap-3">
          <b className="text-[14px]">The site shows it: {isOpen ? 'open' : 'coming'}.</b>
          <form action={showLaunchAction.bind(null, false)}>
            <button type="submit" className={secondaryButton}>
              Take it off the site
            </button>
          </form>
        </div>
      ) : (
        <ConfirmButton
          label="Approve these words and show them"
          className={button}
          title={`Announce ${name} on the site?`}
          confirm="Show it"
          danger={false}
          action={showLaunchAction.bind(null, true)}
        >
          Home&rsquo;s picture becomes {name}&rsquo;s, in place of the season&rsquo;s, until you
          take it off. It opens nothing: {name} opens when you press Open below.
          {isOpen ? '' : ' Close the state first, or the site has nothing to announce.'}
        </ConfirmButton>
      )}
    </div>
  );
}
