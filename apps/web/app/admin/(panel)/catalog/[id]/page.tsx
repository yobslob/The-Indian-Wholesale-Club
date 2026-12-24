import Link from 'next/link';
import { notFound } from 'next/navigation';

import { getAdminProduct } from '@repo/db/admin';
import { formatUsd, PRODUCT_TYPE_LABEL } from '@repo/shared/domain';
import { siteLabel } from '@repo/shared/sourcing';

import {
  addVariantAction,
  setProductStatusAction,
  setQtyAction,
  setProductCuratedAction,
  setProductHeavyAction,
  setStatePageOnlyAction,
  updateProductAction,
} from '@/features/admin/actions/catalog';
import { PRODUCT_STATUS, StatusChip } from '@/features/admin/chips';
import { requireAdminPage } from '@/features/admin/guard';
import { HeldReasons } from '@/features/admin/held-listings';
import { ProductPhotos } from '@/features/admin/product-photos';
import { DetailsForm, SourcesTable } from '@/features/admin/product-sourcing';
import {
  button,
  Cell,
  Field,
  input,
  PageHead,
  rupees,
  Sub,
  Table,
  When,
} from '@/features/admin/ui';
import { SizesWeightForm, sizeOptions, WeightBadge, WeightForm } from '@/features/admin/weight';

type Params = Promise<{ id: string }>;
type SearchParams = Promise<{ note?: string }>;

const money = (cents: number) => (cents / 100).toFixed(2);

/** Product editor: fields, publish state, photos, variants and stock (flows.md §2, §9). */
export default async function AdminProductPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}): Promise<React.JSX.Element> {
  const { client } = await requireAdminPage();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const product = await getAdminProduct(client, id);
  if (!product) notFound();
  const statuses = ['draft', 'live', 'paused', 'archived'] as const;
  const sizes = sizeOptions(product.variants);
  // Why it did not publish (setProductStatusAction).
  const note = (await searchParams).note?.slice(0, 300);

  return (
    <div className="space-y-6">
      <PageHead back={{ href: '/admin/catalog', label: 'Products' }} title={product.name} />
      {note ? (
        <p
          role="status"
          className="border-caution/25 bg-caution/[0.08] text-caution rounded-xl border px-3.5 py-3 text-[14px]"
        >
          {note}
        </p>
      ) : null}
      {product.held_for?.length ? (
        // D-233: why the gate keeps it off the store; fixed, it goes back by itself
        <div role="status" className="border-caution/25 bg-caution/[0.08] rounded-xl border px-3.5 py-3">
          <HeldReasons codes={product.held_for} />
          <Link href="/admin/catalog?held=1" className="text-[13px] underline">
            Check before live
          </Link>
        </div>
      ) : null}
      <p>
        <StatusChip map={PRODUCT_STATUS} status={product.status} />{' '}
        {PRODUCT_TYPE_LABEL[product.product_type]}
        {product.published_at ? (
          <>
            {' '}
            · first published <When iso={product.published_at} inline />
          </>
        ) : (
          ''
        )}
        {product.status === 'live' ? (
          <>
            {' '}
            ·{' '}
            <Link href={`/search?q=${encodeURIComponent(product.name)}`} className="underline">
              find it in the store
            </Link>
          </>
        ) : null}
      </p>
      {product.source_url ? (
        <p className="text-[14px]">
          Imported from{' '}
          <a href={product.source_url} target="_blank" rel="noreferrer" className="underline">
            {siteLabel(product.source_site ?? '')}
          </a>{' '}
          · price and stock checked <When iso={product.source_checked_at} inline />, then every week
          by the sourcing runner (D-118)
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        {statuses
          .filter((s) => s !== product.status)
          .map((s) => (
            <form key={s} action={setProductStatusAction.bind(null, product.id, s)}>
              <button type="submit" className={s === 'live' ? button : 'min-h-11 underline'}>
                {s === 'live' ? 'Publish' : `Set ${s}`}
              </button>
            </form>
          ))}
      </div>
      {product.coming_soon ? (
        // D-135, D-187 (Y-9): no store page shows it until it is on sale
        <p>
          Coming soon, not on the store{product.coming_soon_note ? ` (${product.coming_soon_note})` : ''}.
        </p>
      ) : null}
      <form
        action={setProductCuratedAction.bind(null, product.id, !product.is_curated)}
        className="flex items-center gap-3"
      >
        <span>
          Curated for you: <strong>{product.is_curated ? 'yes' : 'no'}</strong> (shown on its region
          page)
        </span>
        <button type="submit" className="min-h-11 underline">
          {product.is_curated ? 'Remove from Curated for you' : 'Add to Curated for you'}
        </button>
      </form>
      <form
        action={setProductHeavyAction.bind(null, product.id, !product.heavy_item)}
        className="flex items-center gap-3"
      >
        <span>
          Heavy-item shipping: <strong>{product.heavy_item ? 'yes' : 'no'}</strong> (priced on half its weight; the
          other half added in the bag)
        </span>
        <button type="submit" className="min-h-11 underline">
          {product.heavy_item ? 'Price it on its whole weight' : 'Make it a heavy item'}
        </button>
      </form>
      {product.store ? (
        <form action={setStatePageOnlyAction.bind(null, product.id, !product.state_page_only)} className="flex items-center gap-3">
          <span>
            Ships from the store in <strong>{product.store.city}</strong>.{' '}
            {product.region_id ? null : (
              <>
                Shows <strong>{product.state_page_only ? `on ${product.store.region?.name ?? 'its state'}'s page only` : 'in the whole store'}</strong>.
              </>
            )}
          </span>
          {product.region_id ? null : (
            <button type="submit" className="min-h-11 underline">
              {product.state_page_only ? 'Show it in the whole store' : `Only on ${product.store.region?.name ?? 'its state'}'s page`}
            </button>
          )}
        </form>
      ) : null}

      <ProductPhotos
        productId={product.id}
        media={product.media}
        variants={product.variants.map((v) => ({ id: v.id, options: v.options as Record<string, unknown> }))}
      />

      <form
        action={updateProductAction.bind(null, product.id)}
        className="grid max-w-2xl gap-3 sm:grid-cols-2"
      >
        <Field label="Name">
          <input name="name" required defaultValue={product.name} className={input} />
        </Field>
        <Field label="Craft / style">
          <input name="craft" defaultValue={product.craft ?? ''} className={input} />
        </Field>
        <Field label="Price (USD): empty = automatic">
          <input
            name="price"
            type="number"
            step="0.01"
            min="0.01"
            defaultValue={product.price_auto ? '' : money(product.price_cents)}
            placeholder={product.price_auto ? money(product.price_cents) : ''}
            className={input}
          />
        </Field>
        <Field label="Shop price (₹, admin only)">
          <input
            name="shopPrice"
            type="number"
            step="0.01"
            min="0"
            defaultValue={
              product.shop_price_paise === null ? '' : (product.shop_price_paise / 100).toFixed(2)
            }
            className={input}
          />
        </Field>
        <div className="sm:col-span-2">
          <p className="text-ink-muted">
            {product.price_auto
              ? `Priced automatically: ${formatUsd(product.price_cents)} from the shop price and the weight (D-128)${product.markup_pct !== null ? `, at a ${product.markup_pct}% markup on cost (D-220)` : product.price_margin_pct !== null ? `, at a ${product.price_margin_pct}% margin (D-238)` : ''}. Type a price to set it by hand.`
              : `Priced by hand at ${formatUsd(product.price_cents)}. Empty the price to let it follow the shop price again.`}
          </p>
        </div>
        <Field label="Summary">
          <input name="summary" defaultValue={product.summary ?? ''} className={input} />
        </Field>
        <Field label="Description">
          <textarea
            name="description"
            rows={4}
            defaultValue={product.description ?? ''}
            className={input}
          />
        </Field>
        <Field label="Story">
          <textarea name="story" rows={4} defaultValue={product.story ?? ''} className={input} />
        </Field>
        <div className="sm:col-span-2">
          <button type="submit" className={button}>
            Save
          </button>
        </div>
      </form>

      <DetailsForm id={product.id} type={product.product_type} attributes={product.attributes} />

      <section className="space-y-2">
        <h2 className="font-heading text-[15px] font-semibold">Variants and stock</h2>
        <Table
          head={[
            'Variant',
            'SKU',
            'Listed',
            'Reserved',
            'Confirmed with shop',
            'Correct listed qty',
            'Weight (D-129)',
          ]}
        >
          {product.variants.map((v) => (
            <tr key={v.id}>
              <Cell>
                {v.label}
                {v.price_cents ? ` · $${money(v.price_cents)}` : ''}
                {v.shop_price_paise ? <Sub>shop {rupees(v.shop_price_paise)}</Sub> : null}
              </Cell>
              <Cell>{v.sku}</Cell>
              <Cell>{v.qty_listed}</Cell>
              <Cell>{v.qty_reserved}</Cell>
              <Cell>
                <When iso={v.qty_confirmed_at} />
              </Cell>
              <Cell>
                <form action={setQtyAction.bind(null, product.id, v.id)} className="flex gap-2">
                  <input
                    name="qty"
                    type="number"
                    min={v.qty_reserved}
                    defaultValue={v.qty_listed}
                    className="border-line min-h-11 w-20 rounded-sm border px-2"
                  />
                  <input
                    name="note"
                    placeholder="note"
                    className="border-line min-h-11 w-32 rounded-sm border px-2"
                  />
                  <button type="submit" className="min-h-11 underline">
                    Set
                  </button>
                </form>
              </Cell>
              <Cell>
                <WeightBadge
                  v={v}
                  type={product.product_type}
                  categoryWeightG={product.category?.default_weight_g ?? null}
                  note={v.weight_note}
                />
                <WeightForm
                  productId={product.id}
                  variantId={v.id}
                  grams={v.weight_g ?? v.weight_estimate_g}
                  weighed={v.weight_source === 'weighed'}
                  label={v.label}
                />
              </Cell>
            </tr>
          ))}
        </Table>
        {sizes.length > 1 ? <SizesWeightForm productId={product.id} variantIds={sizes} /> : null}
        <form
          action={addVariantAction.bind(null, product.id)}
          className="flex flex-wrap items-end gap-2"
        >
          <Field label="Label">
            <input name="label" required className={input} placeholder="Free size / 200 g" />
          </Field>
          <Field label="SKU">
            <input name="sku" required className={input} />
          </Field>
          <Field label="Pieces at the shop">
            <input name="qty" type="number" min="0" required className={input} />
          </Field>
          <Field label="Price override (USD)">
            <input name="price" type="number" step="0.01" className={input} />
          </Field>
          <Field label="Weight (g)">
            <input name="weightG" type="number" min="1" className={input} />
          </Field>
          <button type="submit" className={button}>
            Add variant
          </button>
        </form>
      </section>

      <SourcesTable client={client} productId={product.id} variants={product.variants} />
    </div>
  );
}
