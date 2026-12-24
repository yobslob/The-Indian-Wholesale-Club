import Link from 'next/link';

import { getLaunchAdmin, getStatesAdmin, getWaitlistCounts, type AdminState } from '@repo/db/admin';

import { approveRegionAction } from '@/features/admin/actions/regions';
import { requireAdminPage } from '@/features/admin/guard';
import { LaunchForm, RemoveSignUp } from '@/features/admin/states/forms';
import { LaunchPanel } from '@/features/admin/states/launch-panel';
import { StateSwitch } from '@/features/admin/states/switch';
import { button, Cell, PageHead, panel, SectionTitle, Table } from '@/features/admin/ui';

const n = (x: number): string => x.toLocaleString('en-US');
const many = (x: number, what: string): string => `${n(x)} ${what}${x === 1 ? '' : 's'}`;
const status = (s: AdminState): string => (s.closed_at ? 'Closed' : s.is_live ? 'Open' : s.pieces ? 'Coming soon, still selling' : 'Coming soon');

/** A date and hour as New York's clock shows them, for the form's boxes. */
function eastern(iso: string | null): { day: string; hour: string } {
  if (!iso) return { day: '', hour: '09:00' };
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date(iso))
      .map((x) => [x.type, x.value]),
  );
  return { day: `${p.year}-${p.month}-${p.day}`, hour: `${p.hour}:${p.minute}` };
}

/**
 * Admin → States (D-240): what each state sells and what waits for its opening, Close and Open, the opening the site
 * announces, and the sign-ups. A state's page (its words, photos, own store) opens from its name; words show to customers
 * only after approval (D-019).
 */
export default async function StatesAdminPage(): Promise<React.JSX.Element> {
  const { client } = await requireAdminPage();
  const [{ global, states }, launch, signUps] = await Promise.all([getStatesAdmin(client), getLaunchAdmin(client), getWaitlistCounts(client)]);
  const open = states.filter((s) => !s.closed_at);
  const selling = open.reduce((sum, s) => sum + s.pieces, 0);
  const announced = states.find((s) => s.id === launch.region_id);
  return (
    <div className="space-y-6">
      <PageHead
        title="States"
        sub={`On sale now: ${many(global.pieces, 'piece')} and ${many(global.recipes, 'recipe')} from all of India, ${many(selling, 'piece')} of the states' own.`}
        actions={
          open.length > 0 ? (
            <StateSwitch states={open.map((s) => ({ id: s.id, name: s.name }))} to="closed" label={`Close all ${open.length} states…`} title={`Close ${open.length} states?`}>
              <p>
                {many(selling, 'piece')} and the states&rsquo; own recipes leave the store. The {many(global.pieces, 'piece')} and {many(global.recipes, 'recipe')} from all of India stay on sale.
              </p>
              <p>Each piece is remembered: opening a state brings back exactly its own. Afterwards, Recipes → Pick again gives the recipes that stay pieces that are still on sale.</p>
            </StateSwitch>
          ) : null
        }
      />

      <section className={`${panel} space-y-4`}>
        <SectionTitle>The opening the site announces</SectionTitle>
        <LaunchForm states={states.map((s) => ({ id: s.id, name: s.name }))} state={launch.region_id ?? ''} {...eastern(launch.opens_at)} />
        {announced && launch.opens_at ? (
          <LaunchPanel slug={announced.slug} name={announced.name} opensAt={launch.opens_at} shown={launch.shown} isOpen={announced.is_live} />
        ) : (
          <p className="text-ink-muted text-sm">Pick the state and its hour, save, then read its words before the site shows them.</p>
        )}
      </section>

      <Table head={['State', 'Now', { label: 'On sale', right: true }, { label: 'Waiting', right: true }, { label: 'Asked to hear', right: true }, 'Its store', 'Words', '']}>
        {states.map((s) => (
          <tr key={s.id}>
            <Cell>
              <Link href={`/admin/regions/${s.id}`} className="font-semibold underline">
                {s.name}
              </Link>
              {s.greeting ? <span className="text-ink-muted block text-xs">{s.greeting}</span> : null}
            </Cell>
            <Cell className={s.closed_at ? 'text-caution' : ''}>{status(s)}</Cell>
            <Cell className="text-right">
              {n(s.pieces)}
              {s.recipes ? <span className="text-ink-muted block text-xs">{many(s.recipes, 'recipe')}</span> : null}
            </Cell>
            <Cell className="text-right">
              {n(s.waiting_pieces)}
              {s.waiting_recipes ? <span className="text-ink-muted block text-xs">{many(s.waiting_recipes, 'recipe')}</span> : null}
              {s.kept_back ? <span className="text-danger block text-xs">{s.kept_back} did not come back</span> : null}
            </Cell>
            <Cell className="text-right">{n(signUps[s.id]?.waiting ?? 0)}</Cell>
            <Cell>{s.store_city ? `${s.store_city}${s.store_ready ? '' : ' (not ready)'}` : '—'}</Cell>
            <Cell className={s.content_status === 'draft' ? 'text-caution' : ''}>
              {s.content_status === 'draft' ? (
                <form action={approveRegionAction.bind(null, s.id)}>
                  <button type="submit" className={button}>
                    Approve
                  </button>
                </form>
              ) : (
                'approved'
              )}
            </Cell>
            <Cell>
              {s.closed_at ? (
                <StateSwitch states={[{ id: s.id, name: s.name }]} to="open" label="Open…" title={`Open ${s.name}?`} main>
                  <p>
                    {many(s.waiting_pieces, 'piece')} and {many(s.waiting_recipes, 'recipe')} go on sale, and its page opens to everyone.
                  </p>
                  {s.store_city && !s.store_ready ? <p className="text-danger">Its store in {s.store_city} is not marked ready: orders for its pieces would wait.</p> : null}
                </StateSwitch>
              ) : (
                <StateSwitch states={[{ id: s.id, name: s.name }]} to="closed" label="Close…" title={`Close ${s.name}?`}>
                  <p>
                    Its {many(s.pieces, 'piece')} and {many(s.recipes, 'recipe')} leave the store until you open it again. Pieces from all of India stay.
                  </p>
                </StateSwitch>
              )}
            </Cell>
          </tr>
        ))}
      </Table>
      <RemoveSignUp />
    </div>
  );
}
