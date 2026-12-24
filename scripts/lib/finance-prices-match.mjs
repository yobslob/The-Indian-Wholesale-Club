/**
 * scripts/lib/finance-prices-match.mjs (D-220, D-237): finance's rows (home & gifts, clothing, food) matched to the listings they
 * came from. A sheet is Products → Download Excel (name, shop ₹, weight) with no id, so a row finds its listing by name,
 * then by shop ₹, then by weight. Pure, no database (packages/shared/tests/finance-prices.test.ts).
 */

/** What a listing with no markup is divided by (D-128). */
const DIVISOR = { home: 0.5, clothing: 0.6, food: 0.8 };
/** The number that is the divisor's own price, so a listing needs none: 100% on cost, or a 20% margin for food (D-238). */
const OWN = { home: 100, food: 20 };
/** Where a type's number goes: a markup on cost, or for food a margin on the selling price. */
export const FIELD = { home: 'markup_pct', clothing: 'markup_pct', food: 'price_margin_pct' };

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

/**
 * The sheet's rows. A home row at 100% is the divisor's own price (cost ÷ 0.5), so it needs no markup; a clothing row at
 * 100% is not (its divisor is 0.6), so it keeps it. A food row's number is its margin (D-238); 20% is the divisor's own.
 * `none`: finance gave no final price (its "Unclear" rows).
 */
export function sheetRows(records, type) {
  return records.map((r) => {
    const markup = r.pct === '' ? null : Number(r.pct);
    return {
      type,
      row: Number(r.row),
      name: r.name,
      /** The name as the store's tidy rule leaves it (D-233), when that differs: the store may have it either way. */
      tidy: r.tidy || r.name,
      shopPaise: Math.round(Number(r.shop_inr) * 100),
      weightG: Number(r.weight_g),
      finalCents: r.final_usd === '' ? null : Math.round(Number(r.final_usd) * 100),
      markup: markup === OWN[type] ? null : markup,
      none: markup === null,
    };
  });
}

/** Letters and digits only: Excel drops a name's first apostrophe, and the store tidies a name's empty tail (D-233). */
export const nameKey = (name) => name.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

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
    let found = byName.get(nameKey(row.name)) ?? byName.get(nameKey(row.tidy)) ?? [];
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
 * What to write: each listing's markup, and which hand-set prices finance's price replaces. A listing whose rows want
 * different markups, or a name several listings share with none of them told apart, is ambiguous and stays as it is, unless
 * every row of that name wants the same.
 */
export function plan(matches) {
  const want = new Map();
  const byName = new Map();
  for (const m of matches) {
    if (m.row.none) continue;
    for (const l of m.listings) want.set(l.id, new Set(want.get(l.id)).add(m.row.markup));
    const k = nameKey(m.row.name);
    byName.set(k, new Set(byName.get(k)).add(m.row.markup));
  }
  const lines = matches.map((m) => {
    const l = m.listings;
    let verdict;
    if (l.length === 0) verdict = 'not found';
    else if (m.row.none) verdict = 'no final price';
    else if (l.some((x) => want.get(x.id).size > 1) || (!m.exact && l.length > 1 && byName.get(nameKey(m.row.name)).size > 1)) verdict = 'ambiguous';
    else if (l.some((x) => !x.price_auto)) verdict = 'match, was set by hand';
    else verdict = m.exact ? 'match' : 'match, shop ₹ moved';
    return { ...m, verdict };
  });
  const setMarkups = new Map();
  const setAuto = new Set();
  for (const line of lines) {
    if (!line.verdict.startsWith('match')) continue;
    for (const l of line.listings) {
      const field = FIELD[line.row.type];
      if ((l[field] ?? null) !== line.row.markup) setMarkups.set(l.id, { id: l.id, [field]: line.row.markup });
      if (!l.price_auto) setAuto.add(l.id);
    }
  }
  return { lines, setMarkups: [...setMarkups.values()], setAuto: [...setAuto] };
}

/** The price a listing gets (as the database's _auto_price_cents), for the report. */
export function previewCents(shopPaise, weightG, heavy, markup, rate, type) {
  if (shopPaise == null || weightG == null) return null;
  const g = heavy ? Math.floor((weightG + 1) / 2) : weightG;
  const cost = (shopPaise / 0.9 + 200 * g) / rate;
  if (markup == null) return Math.round(cost / DIVISOR[type]);
  return Math.round(type === 'food' ? cost / (1 - markup / 100) : cost * (1 + markup / 100));
}
