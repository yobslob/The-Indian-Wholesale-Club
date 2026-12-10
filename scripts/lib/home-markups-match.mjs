/**
 * scripts/lib/home-markups-match.mjs (D-220): the founder's home decor sheet's rows matched to the listings they came
 * from. The sheet is Products → Download Excel (name, shop ₹, weight) with no id, so a row finds its listing by name,
 * then by shop ₹, then by weight. Pure, no database.
 */

/** A small CSV reader (quoted fields, commas and quotes inside them). */
export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') (field += '"'), i++;
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') row.push(field), (field = '');
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field), rows.push(row), (row = []), (field = '');
    } else field += c;
  }
  if (field !== '' || row.length) row.push(field), rows.push(row);
  const [head, ...body] = rows.filter((r) => r.some((v) => v !== ''));
  return body.map((r) => Object.fromEntries(head.map((h, k) => [h, r[k] ?? ''])));
}

/** The sheet's rows: markup null when the sheet prices it as the divisor does (100%) or not at all. */
export function sheetRows(records) {
  return records.map((r) => {
    const markup = r.markup_pct === '' ? null : Number(r.markup_pct);
    return {
      row: Number(r.row),
      name: r.name,
      shopPaise: Math.round(Number(r.shop_inr) * 100),
      weightG: Number(r.weight_g),
      finalCents: r.final_usd === '' ? null : Math.round(Number(r.final_usd) * 100),
      markup: markup === 100 ? null : markup,
      unclear: r.unclear === 'yes',
    };
  });
}

export const nameKey = (name) => name.normalize('NFKC').replace(/\s+/g, ' ').trim().toLowerCase();

/** The listings' shop prices and weights (its product's and every active option's). */
function shopPrices(l) {
  return new Set([l.shop_price_paise, ...l.options.map((o) => o.shop_price_paise)].filter((v) => v != null));
}
function weights(l) {
  return new Set(l.options.map((o) => o.weight_g).filter((v) => v != null));
}

/**
 * Each row → the listings it names. Narrowed by ₹, then weight, only while something is left; a row whose name has
 * one listing takes it even if the shop price moved since the sheet (the weekly check). Several rows that are one
 * duplicated listing (same name, ₹, weight) take every one of those listings.
 */
export function matchRows(rows, listings) {
  const byName = new Map();
  for (const l of listings) {
    const k = nameKey(l.name);
    byName.set(k, [...(byName.get(k) ?? []), l]);
  }
  return rows.map((row) => {
    let found = byName.get(nameKey(row.name)) ?? [];
    if (found.length > 1) {
      const sameShop = found.filter((l) => shopPrices(l).has(row.shopPaise));
      if (sameShop.length) found = sameShop;
    }
    if (found.length > 1) {
      const sameWeight = found.filter((l) => weights(l).has(row.weightG));
      if (sameWeight.length) found = sameWeight;
    }
    const exact = found.length > 0 && found.every((l) => shopPrices(l).has(row.shopPaise));
    return { row, listings: found, exact };
  });
}

/**
 * What to write: each listing's markup (one wanted value; two rows wanting different ones is ambiguous), the unclear
 * rows' listings to archive, and a line per row for the report.
 */
export function plan(matches) {
  const want = new Map();
  for (const m of matches) {
    if (m.row.unclear) continue;
    for (const l of m.listings) want.set(l.id, [...(want.get(l.id) ?? []), m.row.markup]);
  }
  const setMarkups = [];
  const conflicted = new Set();
  for (const [id, values] of want) {
    if (new Set(values).size > 1) conflicted.add(id);
  }
  const lines = matches.map((m) => {
    const l = m.listings;
    let verdict;
    if (l.length === 0) verdict = 'not found';
    else if (m.row.unclear) verdict = m.exact || l.length === 1 ? 'archive' : 'ambiguous';
    else if (l.some((x) => conflicted.has(x.id)) || (!m.exact && l.length > 1)) verdict = 'ambiguous';
    else if (l.some((x) => !x.price_auto)) verdict = 'priced by hand';
    else verdict = m.exact ? 'match' : 'match, shop ₹ moved';
    return { ...m, verdict };
  });
  const done = new Set();
  for (const line of lines) {
    if (!line.verdict.startsWith('match')) continue;
    for (const l of line.listings) {
      if (done.has(l.id)) continue;
      done.add(l.id);
      if ((l.markup_pct ?? null) !== line.row.markup) setMarkups.push({ id: l.id, markup_pct: line.row.markup });
    }
  }
  const archive = [
    ...new Set(lines.filter((x) => x.verdict === 'archive').flatMap((x) => x.listings.filter((l) => l.status !== 'archived').map((l) => l.id))),
  ];
  return { lines, setMarkups, archive };
}

/** The price a listing gets (D-220's formula, as the database's _auto_price_cents), for the report. */
export function previewCents(shopPaise, weightG, heavy, markup, rate) {
  if (shopPaise == null || weightG == null) return null;
  const g = heavy ? Math.floor((weightG + 1) / 2) : weightG;
  const cost = (shopPaise / 0.9 + 200 * g) / rate;
  return Math.round(markup == null ? cost / 0.5 : cost * (1 + markup / 100));
}
