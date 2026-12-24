import Link from 'next/link';

import { heldWords } from '@repo/shared/admin';
import { formatGrams, formatUsd } from '@repo/shared/domain';

import { approveHeldAction } from './actions/held';
import { PRODUCT_STATUS, StatusChip } from './chips';
import { button, Cell, Empty, rupees, Table } from './ui';

import type { HeldListings } from '@repo/db/admin';

/** Why a listing is held, each with what to do (D-233); on the tab and on the listing's own page. */
export function HeldReasons({ codes }: { codes: string[] }): React.JSX.Element {
  return (
    <ul className="grid gap-1.5">
      {codes.map((c) => (
        <li key={c} className="text-[13px] leading-snug">
          <b className="text-caution">{heldWords(c).what}.</b> {heldWords(c).todo}
        </li>
      ))}
    </ul>
  );
}

/**
 * D-233: Products → Check before live. Listings the database will not sell until a person looks: taken off the store by
 * a change or the nightly check, or drafts it would refuse. Fixing the cause puts a held one back by itself; ticking it
 * and approving says it is right as it is.
 */
export function HeldTable({ held, back }: { held: HeldListings; back: string }): React.JSX.Element {
  if (!held.rows.length) return <Empty>Nothing is waiting: every listing passed the check.</Empty>;
  return (
    <form action={approveHeldAction.bind(null, back)} className="space-y-3">
      <p className="text-ink-muted text-sm">
        {held.off_store} off the store, {held.total - held.off_store} drafts. Fix what is wrong and a listing goes back by itself; tick the
        ones that are right as they are and approve them.
      </p>
      <Table head={['', 'Product', 'Why', 'Options', { label: 'Price', right: true }]}>
        {held.rows.map((p) => (
          <tr key={p.id}>
            <Cell>
              {p.held_for.every((c) => heldWords(c).approvable) ? (
                <label className="grid min-h-11 min-w-11 cursor-pointer place-items-center">
                  <input type="checkbox" name="id" value={p.id} aria-label={`Approve ${p.name}`} className="size-[18px]" />
                </label>
              ) : null}
            </Cell>
            <Cell>
              <Link href={`/admin/catalog/${p.id}`} className="font-semibold">
                {p.name}
              </Link>{' '}
              <StatusChip map={PRODUCT_STATUS} status={p.status} />
              <span className="text-ink-muted block text-xs">{p.category}</span>
            </Cell>
            <Cell>
              <HeldReasons codes={p.held_for} />
            </Cell>
            <Cell>
              {p.variants.slice(0, 4).map((v) => (
                <span key={v.id} className="block text-[13px]">
                  {v.label}: {v.weight_g ? formatGrams(v.weight_g) : 'no weight'}
                  {v.shop_price_paise ? <span className="text-ink-muted"> · shop {rupees(v.shop_price_paise)}</span> : null}
                </span>
              ))}
              {p.variants.length > 4 ? <span className="text-ink-muted text-xs">and {p.variants.length - 4} more</span> : null}
            </Cell>
            <Cell className="text-right">{formatUsd(Math.max(p.price_cents, ...p.variants.map((v) => v.price_cents)))}</Cell>
          </tr>
        ))}
      </Table>
      <button type="submit" className={button}>
        Approve the ticked ones
      </button>
    </form>
  );
}
