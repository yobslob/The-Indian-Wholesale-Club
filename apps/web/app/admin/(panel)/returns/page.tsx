import Link from 'next/link';

import { listReturns, RETURN_STATUSES, type ReturnStatus } from '@repo/db/admin';
import { formatUsd } from '@repo/shared/domain';

import { replacementSentAction, returnReceivedAction, returnRefundAction, returnRejectAction } from '@/features/admin/actions/after-sales';
import { Chip } from '@/features/admin/chips';
import { ConfirmButton } from '@/features/admin/confirm';
import { requireAdminPage } from '@/features/admin/guard';
import { Pager } from '@/features/admin/pager/pager';
import { plainParams } from '@/features/admin/pager/paging';
import { readPaging } from '@/features/admin/pager/read-paging';
import { button, Cell, Empty, input, PageHead, secondaryButton, Sub, Table, Tabs, When } from '@/features/admin/ui';

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const REASON: Record<string, string> = {
  damaged: 'Damaged (check the handover photos)',
  wrong: 'Wrong piece',
  changed_mind: 'Changed their mind',
  other_option: 'Another size or colour',
};

/**
 * Replacements (D-235), oldest first: what the customer asked for and why. Email them the next steps (a fee only for another
 * size or colour); once the new piece left, mark it sent (they are emailed). Or say no with a reason. A
 * return asked for before D-235 is still received and refunded here (D-071).
 */
export default async function ReturnsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<React.JSX.Element> {
  const { client } = await requireAdminPage();
  const params = plainParams(await searchParams);
  const status: ReturnStatus = RETURN_STATUSES.find((s) => s === params.status) ?? 'requested';
  const { page, size, offset } = await readPaging('returns', params);
  const { rows, total } = await listReturns(client, status, offset, size);

  return (
    <div className="space-y-4">
      <PageHead title="Replacements" />
      <Tabs
        items={RETURN_STATUSES.map((s) => ({ key: s, href: `/admin/returns?status=${s}`, label: s[0]!.toUpperCase() + s.slice(1) }))}
        current={status}
      />
      {status === 'requested' ? (
        <p className="text-ink-muted text-[14px]">
          Email the customer the next steps. Damaged or wrong: they pay nothing. Another size or colour: tell them the overseas
          handling fee (Settings → After the sale) and charge it only once they say yes. When the new piece leaves, mark it sent: they get an email.
        </p>
      ) : null}
      {rows.length === 0 ? (
        <Empty>Nothing here.</Empty>
      ) : (
        <Table head={['Asked', 'Order', 'Piece', 'What they need', 'Refund', 'Next']}>
          {rows.map((r) => (
            <tr key={r.id}>
              <Cell><When iso={r.requested_at} /></Cell>
              <Cell>
                {r.order ? (
                  <Link href={`/admin/orders/${r.order.id}`} className="font-semibold">
                    {r.order.order_number}
                  </Link>
                ) : null}
                <Sub>{r.order?.email}</Sub>
              </Cell>
              <Cell>
                {r.item ? `${r.item.product_name} (${r.item.variant_label})${r.item.region_name ? ` · ${r.item.region_name}` : ''}` : '—'}
              </Cell>
              <Cell>
                {REASON[r.reason] ?? r.reason}
                {r.wish ? <Sub>“{r.wish}”</Sub> : null}
              </Cell>
              <Cell>
                {r.kind === 'return' ? formatUsd(r.refund_cents) : '—'}
                {Number(r.kept_pct) > 0 ? <Sub>{Number(r.kept_pct)}% kept</Sub> : null}
              </Cell>
              <Cell>
                {r.status === 'requested' && r.kind === 'replacement' ? (
                  <form action={replacementSentAction.bind(null, r.id)} className="flex gap-2">
                    <input name="note" placeholder="Parcel, fee paid (internal)" className={input} />
                    <button type="submit" className={button}>
                      Sent
                    </button>
                  </form>
                ) : null}
                {r.status === 'requested' && r.kind === 'return' ? (
                  <form action={returnReceivedAction.bind(null, r.id)}>
                    <button type="submit" className={button}>
                      Received
                    </button>
                  </form>
                ) : null}
                {r.status === 'received' && r.order ? (
                  <ConfirmButton
                    label={`Refund ${formatUsd(r.refund_cents)}…`}
                    className={button}
                    title={`Refund ${formatUsd(r.refund_cents)}?`}
                    confirm={`Refund ${formatUsd(r.refund_cents)}`}
                    action={returnRefundAction.bind(null, r.id)}
                    mail={{
                      subject: `Your refund for order ${r.order.order_number}`,
                      text: `We've refunded ${formatUsd(r.order.refunded_cents + r.refund_cents)} to your card so far. Banks usually take 5 to 10 days to show it.`,
                    }}
                  >
                    The returned {r.item?.product_name ?? 'piece'} on order {r.order.order_number}, as fixed when it was asked for
                    {Number(r.kept_pct) > 0 ? ` (${Number(r.kept_pct)}% kept for bringing it back)` : ''}. Stripe sends it to the card first.
                  </ConfirmButton>
                ) : null}
                {r.status === 'requested' || r.status === 'received' ? (
                  <form action={returnRejectAction.bind(null, r.id)} className="mt-2 flex gap-2">
                    <input name="note" required placeholder="Why (internal)" className={input} />
                    <button type="submit" className={secondaryButton}>
                      Reject
                    </button>
                  </form>
                ) : null}
                {r.status === 'refunded' ? (
                  <>
                    <Chip tone="ok">Refunded</Chip> <When iso={r.decided_at} inline />
                  </>
                ) : null}
                {r.status === 'replaced' ? (
                  <>
                    <Chip tone="ok">Sent</Chip> <When iso={r.decided_at} inline />
                    {r.note ? `: ${r.note}` : ''}
                  </>
                ) : null}
                {r.status === 'rejected' ? (
                  <>
                    <Chip tone="mute">Rejected</Chip> <When iso={r.decided_at} inline />
                    {r.note ? `: ${r.note}` : ''}
                  </>
                ) : null}
              </Cell>
            </tr>
          ))}
        </Table>
      )}
      <Pager list="returns" path="/admin/returns" params={params} page={page} size={size} total={total} keys />
    </div>
  );
}
