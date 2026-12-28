import { listStoreFoodsWithoutState } from '@repo/db/admin';

import { sayStateAction } from '../actions/states';
import { requireAdminPage } from '../guard';
import { panel, secondaryButton } from '../styles';

/** D-246, Products → Drafts, after a search for a brand: its store foods say their state in one press. */
export async function SayState({ words }: { words: string }): Promise<React.JSX.Element | null> {
  const { client } = await requireAdminPage();
  const states = await listStoreFoodsWithoutState(client, words);
  if (!states.length) return null;
  return (
    <div className={`${panel} space-y-3`}>
      {states.map((s) => (
        <form key={s.regionId} action={sayStateAction.bind(null, words, s.regionId)} className="flex flex-wrap items-center gap-3">
          <p className="text-sm">
            {s.ids.length} draft {s.ids.length === 1 ? 'food' : 'foods'} with “{words}” in the name{' '}
            {s.ids.length === 1 ? 'says' : 'say'} no state. Only for a brand that is {s.state}’s own.
          </p>
          <button type="submit" className={secondaryButton}>
            Say {s.state} on {s.ids.length === 1 ? 'it' : `all ${s.ids.length}`}
          </button>
        </form>
      ))}
    </div>
  );
}
