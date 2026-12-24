import Link from 'next/link';

import { Cell, Empty, Table, When } from '../ui';

import type { PlacePiece } from '@repo/db/admin';

const STEP: Record<PlacePiece['step'], string> = { to_buy: 'To buy', bought: 'Bought', packed: 'Packed, to ship' };

/** D-240: the open pieces of the states' own stores, the ones a store cannot get first. */
export function PlacePieces({ rows }: { rows: PlacePiece[] }): React.JSX.Element {
  if (!rows.length) return <Empty>No open piece ships from a state&rsquo;s own store.</Empty>;
  return (
    <Table head={['Store', 'Piece', 'Order', 'Ordered', 'Step']}>
      {rows.map((r) => (
        <tr key={r.pickup_id}>
          <Cell>{r.city}</Cell>
          <Cell>
            <span className="font-semibold">{r.product_name}</span>
            <span className="text-ink-muted block text-xs">
              {r.variant_label} × {r.quantity}
              {r.item_url ? (
                <>
                  {' · '}
                  <a href={r.item_url} target="_blank" rel="noreferrer" className="underline">
                    shop page
                  </a>
                </>
              ) : null}
            </span>
          </Cell>
          <Cell>
            <Link href={`/admin/orders/${r.order_id}`} className="underline">
              {r.order_number}
            </Link>
          </Cell>
          <Cell>
            <When iso={r.ordered_on} />
          </Cell>
          <Cell className={r.problem ? 'text-danger' : ''}>{r.problem ?? STEP[r.step]}</Cell>
        </tr>
      ))}
    </Table>
  );
}
