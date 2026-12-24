import { listOrderedPieces, listPlacePieces, listToOrder, listToWeigh, pilotPipelineCounts } from '@repo/db/admin';

import { requireAdminPage } from '@/features/admin/guard';
import { groupByShop } from '@/features/admin/to-order/group';
import { PipelineList } from '@/features/admin/to-order/pipeline';
import { PlacePieces } from '@/features/admin/to-order/place-pieces';
import { ToOrderList } from '@/features/admin/to-order/to-order-list';
import { Empty, PageHead, SectionTitle, Tabs } from '@/features/admin/ui';

type SearchParams = Promise<{ view?: string }>;

/**
 * The India desk's pieces (D-140, plan F3, A2): **To order** — every sold piece of a paid, open order not yet ordered
 * from its shop, grouped by shop, oldest first, with the shop item in use (D-118) and its price there now; **On the
 * way** — ordered, not at the hub yet; **To weigh** — at the hub, not weighed (D-130). Ordering a piece needs neither
 * its product page (D-115). D-154: food comes first, in its own lane, with its buy-by (2 hours) and ship-by (the next
 * day) times.
 */
export default async function ToOrderPage({ searchParams }: { searchParams: SearchParams }): Promise<React.JSX.Element> {
  const { client } = await requireAdminPage();
  const wanted = (await searchParams).view;
  const view = wanted === 'ordered' || wanted === 'weigh' || wanted === 'stores' ? wanted : 'order';
  const [toOrder, counts, pieces, atStores] = await Promise.all([
    listToOrder(client),
    pilotPipelineCounts(client),
    view === 'ordered' ? listOrderedPieces(client) : view === 'weigh' ? listToWeigh(client) : Promise.resolve([]),
    listPlacePieces(client), // D-240: what the states' own stores buy and ship; never the hub's to order
  ]);
  const groups = groupByShop(toOrder);
  const foodGroups = groupByShop(toOrder.filter((r) => r.buy_by));
  const otherGroups = groupByShop(toOrder.filter((r) => !r.buy_by));
  const waiting = toOrder.reduce((n, r) => n + r.quantity, 0);
  const tabs = [
    { key: 'order', href: '/admin/to-order', label: 'To order', count: toOrder.length },
    { key: 'ordered', href: '/admin/to-order?view=ordered', label: 'On the way to the hub', count: counts.ordered },
    { key: 'weigh', href: '/admin/to-order?view=weigh', label: 'At the hub, to weigh', count: counts.toWeigh },
    ...(atStores.length || view === 'stores' ? [{ key: 'stores', href: '/admin/to-order?view=stores', label: "The states' stores", count: atStores.length }] : []),
  ];

  return (
    <>
      <PageHead
        title="To order"
        sub={
          view === 'stores'
            ? 'Bought, packed and shipped by a state\'s own store at its desk. A piece it cannot get waits here for you: refund it from its order.'
            : view !== 'order'
            ? 'Mark a piece at the hub when it arrives, with its weight (one piece, packed) if you can.'
            : waiting
              ? `${toOrder.length} to order${waiting !== toOrder.length ? ` (${waiting} pieces)` : ''} from ${groups.length} shop${groups.length === 1 ? '' : 's'}, oldest first. Order each to the hub, then mark it ordered.`
              : 'Sold pieces wait here until they are ordered from their shop.'
        }
      />
      <Tabs items={tabs} current={view} />
      {view === 'stores' ? (
        <PlacePieces rows={atStores} />
      ) : view !== 'order' ? (
        <PipelineList rows={pieces} view={view} />
      ) : groups.length === 0 ? (
        <Empty>Nothing to order. Every sold piece is on its way to the hub.</Empty>
      ) : foodGroups.length === 0 ? (
        <ToOrderList groups={groups} />
      ) : (
        <div className="space-y-6">
          <section className="space-y-3">
            <SectionTitle>Food first: buy within 2 hours, ship the next day</SectionTitle>
            <ToOrderList groups={foodGroups} />
          </section>
          {otherGroups.length > 0 ? (
            <section className="space-y-3">
              <SectionTitle>Everything else</SectionTitle>
              <ToOrderList groups={otherGroups} />
            </section>
          ) : null}
        </div>
      )}
    </>
  );
}
