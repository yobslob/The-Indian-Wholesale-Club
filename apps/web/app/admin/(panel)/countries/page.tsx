import { listFxRates, listShipCountries } from '@repo/db/admin';

import { updateCountryAction } from '@/features/admin/actions/countries';
import { CheckRates } from '@/features/admin/check-rates';
import { requireAdminPage } from '@/features/admin/guard';
import { Cell, input, PageHead, Table } from '@/features/admin/ui';

/**
 * D-208, Admin → Countries: every country ShipGlobal serves, the freight a kg its prices carry (ShipGlobal's cheapest 1 kg
 * quote rounded up to the next ₹500, read 2026-11-24; the US ₹2,000 by the founder's word) and whether IWC sells there
 * (D-209 closed the sanctioned and the empty ones). D-255: the currency its shoppers see and the rate, checked every day by
 * the timer; a rate that jumped more than 10% is held here and not shown. The service and days are ShipGlobal's, for the desk only.
 */
export default async function CountriesPage({ searchParams }: { searchParams: Promise<{ rates?: string }> }): Promise<React.JSX.Element> {
  const { client } = await requireAdminPage();
  const checked = (await searchParams).rates;
  const [countries, rates] = await Promise.all([listShipCountries(client), listFxRates(client)]);
  const rateOf = new Map(rates.map((x) => [x.currency, x]));
  const held = rates.filter((x) => x.held !== null);
  const old = rates.filter((x) => Date.now() - Date.parse(x.rate_at) > 2 * 86_400_000);
  const open = countries.filter((c) => c.open).length;
  return (
    <div className="space-y-4">
      <PageHead title="Countries" />
      <p className="text-ink-muted text-sm">
        {open} of {countries.length} open. A price abroad = its US price with this freight a kg instead of ₹2,000 (D-208).
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <span className="text-ink-muted">
          Shoppers see each country&apos;s own currency (an estimate; the card is charged in US dollars). The rates are checked every day.
        </span>
        <CheckRates updated={checked && /^\d{1,3}$/.test(checked) ? Number(checked) : null} />
      </div>
      {held.length > 0 ? (
        <p className="text-caution text-sm">
          Moved more than 10% at once, so the last rate stays for up to a week: {held.map((x) => `${x.currency} ${Number(x.per_usd)} → ${Number(x.held)}`).join(', ')}.
        </p>
      ) : null}
      {old.length > 0 ? (
        <p className="text-caution text-sm">
          Not updated for two days: {old.map((x) => x.currency).join(', ')}. After a week those countries see US dollars.
        </p>
      ) : null}
      <Table head={['Country', 'ShipGlobal (1 kg)', 'Days', 'Freight ₹/kg', 'Shoppers see', 'Open', '']}>
        {countries.map((c) => (
          <tr key={c.iso2}>
            <Cell>
              {c.name} <span className="text-ink-muted">{c.iso2}</span>
            </Cell>
            <Cell>
              {c.service ?? '—'}
              {c.inr_quote_1kg ? ` · ₹${c.inr_quote_1kg.toLocaleString('en-IN')}` : ''}
            </Cell>
            <Cell>{c.days_min ? `${c.days_min}–${c.days_max}` : '—'}</Cell>
            <Cell>
              <form action={updateCountryAction} id={`c-${c.iso2}`} className="contents">
                <input type="hidden" name="iso2" value={c.iso2} />
                <input name="rate" type="number" min={100} max={20000} step={500} defaultValue={c.inr_per_kg ?? ''} className={`${input} w-28`} />
              </form>
            </Cell>
            <Cell>
              <Shown rate={c.currency ? rateOf.get(c.currency) : undefined} />
            </Cell>
            <Cell>
              <input type="checkbox" name="open" form={`c-${c.iso2}`} defaultChecked={c.open} aria-label={`${c.name} open`} />
            </Cell>
            <Cell>
              <button type="submit" form={`c-${c.iso2}`} className="font-ui text-sm font-semibold underline">
                Save
              </button>
            </Cell>
          </tr>
        ))}
      </Table>
    </div>
  );
}

const day = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

/** "PHP · 64.265 per $1 · Dec 30", or US dollars. */
function Shown({ rate }: { rate: { currency: string; per_usd: number; rate_at: string } | undefined }): React.JSX.Element {
  if (!rate) return <span className="text-ink-muted">US dollars</span>;
  return (
    <>
      {rate.currency} <span className="text-ink-muted">{Number(rate.per_usd)} per $1 · {day.format(new Date(rate.rate_at))}</span>
    </>
  );
}
