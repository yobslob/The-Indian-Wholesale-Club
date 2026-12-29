/**
 * D-233: the nightly look at the live store, as a customer and a search engine see it (scripts/live-audit.ts fetches, this
 * judges; pure, so tests/live-audit.test.ts proves each rule finds what it is for). It shares its words with the pages
 * (claims.ts, tidyName, parseWeight) and nothing with the database, so a gate that was switched off is noticed too.
 */
import { FIRST_ORDER_WORDS } from '../domain/claims';
import { tidyName } from '../sourcing/title';
import { parseWeight, withoutNutrients } from '../sourcing/weight';

export interface Finding {
  /** 'fail' stops the run with an email to the founder; 'note' is only listed. */
  level: 'fail' | 'note';
  where: string;
  what: string;
}
const fail = (where: string, what: string): Finding => ({ level: 'fail', where, what });
const note = (where: string, what: string): Finding => ({ level: 'note', where, what });

/** A page as fetched: its address on the site, status, headers (lower case names) and HTML. */
export interface LivePage {
  path: string;
  status: number;
  headers: Record<string, string>;
  html: string;
}

const decode = (s: string): string =>
  s.replace(/&amp;/g, '&').replace(/&#x27;|&#39;|&rsquo;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
/** The words a customer reads: no scripts, styles or tags. */
export const visibleText = (html: string): string =>
  decode(html.replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const meta = (html: string, name: string): string | null => {
  const tag = (html.match(/<meta\b[^>]*>/gi) ?? []).find((t) => new RegExp(`(?:name|property)="${name}"`, 'i').test(t));
  const content = tag && /content="([^"]*)"/i.exec(tag)?.[1];
  return content ? decode(content) : null;
};

const SHOPS = /\b(amazon|flipkart|myntra|ajio|meesho|nykaa|blinkit|zepto|instamart|bigbasket|jiomart|snapdeal)\b/i;
const UNFINISHED = /coming soon\.|being written|to fill\b|lorem ipsum|\bTODO\b|\bundefined\b|\bNaN\b|\[object /i;

/** What any store page must be, whatever it is about. */
export function checkPage(p: LivePage): Finding[] {
  if (p.status !== 200) return [fail(p.path, `answers ${p.status}`)];
  const out: Finding[] = [];
  const text = visibleText(p.html);
  const unfinished = UNFINISHED.exec(text)?.[0];
  if (unfinished) out.push(fail(p.path, `shows unfinished words: "${unfinished}"`));
  const shop = SHOPS.exec(text)?.[0];
  if (shop) out.push(fail(p.path, `names a shop: "${shop}" (D-003)`));
  if (!meta(p.html, 'description')) out.push(fail(p.path, 'has no description for search engines'));
  if (!meta(p.html, 'og:image')) out.push(fail(p.path, 'has no picture for a shared link'));
  for (const h of ['strict-transport-security', 'content-security-policy', 'x-content-type-options', 'cross-origin-opener-policy'])
    if (!p.headers[h]) out.push(fail(p.path, `is missing the ${h} header`));
  if (p.headers['access-control-allow-origin'] === '*') out.push(fail(p.path, 'may be read by any website (access-control-allow-origin: *)'));
  return out;
}

/** What the pages must say together: each one's own description, and the same promises everywhere. */
export function checkTogether(pages: readonly LivePage[]): Finding[] {
  const out: Finding[] = [];
  const text = (path: string): string => visibleText(pages.find((p) => p.path === path)?.html ?? '');
  const seen = new Map<string, string>();
  for (const p of pages) {
    const d = meta(p.html, 'description');
    if (!d) continue;
    const other = seen.get(d);
    if (other) out.push(fail(p.path, `has the same description as ${other}`));
    else seen.set(d, p.path);
  }
  // D-251: Home no longer says the offer; a page that does says it whole
  for (const p of pages) {
    const said = visibleText(p.html);
    if (/% off your first order/i.test(said) && !said.includes(FIRST_ORDER_WORDS.full)) out.push(fail(p.path, `does not say the offer as "${FIRST_ORDER_WORDS.full}"`));
  }
  const saving = /every order saves (\d+)%/i.exec(text('/terms'))?.[1];
  if (saving && !text('/').includes(`${saving}%`)) out.push(fail('/terms', `promises a ${saving}% saving Home does not offer`));
  if (!/ask for a replacement from your order page/i.test(text('/shipping'))) out.push(fail('/shipping', 'does not say what to do about a damaged piece (D-235)'));
  for (const p of pages)
    if (/\breturns? (policy|within|a piece)|\bcan come back\b|you get everything back, shipping included/i.test(visibleText(p.html))) out.push(fail(p.path, 'still promises a return (D-235)'));
  if (!/delivery days/i.test(text('/shipping'))) out.push(fail('/shipping', 'does not say the delivery days (Settings)'));
  if (!/[\w.+-]+@[\w-]+\.[\w.]+/.test(text('/contact'))) out.push(fail('/contact', 'has no email address (Settings, Customers see this)'));
  return out;
}

/** One line for each thing to fix, naming every page that has it: a header missing everywhere is one problem, not fourteen. */
export function grouped(found: readonly Finding[]): Finding[] {
  const by = new Map<string, Finding & { on: string[] }>();
  for (const f of found) {
    const one = by.get(`${f.level}|${f.what}`);
    if (one) one.on.push(f.where);
    else by.set(`${f.level}|${f.what}`, { ...f, on: [f.where] });
  }
  return [...by.values()]
    .map(({ level, what, on }) => ({ level, what, where: on.length > 3 ? `${on.length} pages (${on.slice(0, 3).join(', ')}, …)` : on.join(', ') }))
    .sort((a, b) => a.level.localeCompare(b.level));
}

/** One listing of the product feed (/feeds/google.tsv). */
export interface FeedRow {
  id: string;
  title: string;
  description: string;
  link: string;
  available: boolean;
  cents: number;
  type: string;
}

export function readFeed(tsv: string): FeedRow[] {
  const [first = '', ...lines] = tsv.split('\n').filter(Boolean);
  const head = first.trim().split('\t');
  const at = (r: string[], name: string): string => r[head.indexOf(name)] ?? '';
  return lines.map((l) => {
    const r = l.split('\t');
    return {
      id: at(r, 'id'),
      title: at(r, 'title'),
      description: at(r, 'description'),
      link: at(r, 'link'),
      available: at(r, 'availability') === 'in_stock',
      cents: Math.round(Number.parseFloat(at(r, 'price')) * 100),
      type: at(r, 'product_type').split(' > ')[0] ?? '',
    };
  });
}

/** The database's own limits (quality_settings), a little wider: an approved listing may pass them. */
const MANY_DEAR = 40;
/** A small protein bar can honestly be this cheap; more of them than this means weights are read wrong again. */
const FEW = 12;
/** Worth a look: a ₹10 packet can cost this little, and so can a packet whose weight was read wrong. */
const TOO_CHEAP_CENTS = 60;

/** The whole catalogue in one read. A few findings are listed one by one; a rule that finds many says how many. */
export function checkFeed(rows: readonly FeedRow[], least: number): Finding[] {
  const out: Finding[] = [];
  const say = (level: Finding['level'], what: string, found: readonly FeedRow[]): void => {
    if (found.length === 0) return;
    const names = found.slice(0, 5).map((r) => `${r.title.slice(0, 60)} ($${(r.cents / 100).toFixed(2)})`);
    out.push({ level, where: 'catalogue', what: `${found.length} ${what}: ${names.join('; ')}${found.length > 5 ? '; …' : ''}` });
  };
  if (rows.length < least) out.push(fail('catalogue', `only ${rows.length} listings are on the store; at least ${least} were expected`));
  const food = rows.filter((r) => r.type.startsWith('Food'));
  say('fail', 'listings name a shop (D-003)', rows.filter((r) => SHOPS.test(`${r.title} ${r.description}`)));
  say('fail', 'names end on an empty label or a shop', rows.filter((r) => tidyName(r.title, r.type.startsWith('Food')) !== r.title));
  const thin = food.filter((r) => r.cents < 150 && withoutNutrients(r.title.toLowerCase()) !== r.title.toLowerCase() && parseWeight(r.title) === null);
  say(thin.length > FEW ? 'fail' : 'note', 'foods look priced on a nutrient claim, not the pack', thin);
  say('note', `foods cost under $${(TOO_CHEAP_CENTS / 100).toFixed(2)}`, food.filter((r) => r.cents < TOO_CHEAP_CENTS));
  const dear = rows.filter((r) => r.cents > (r.type.startsWith('Food') ? 15_000 : 40_000));
  say(dear.length > MANY_DEAR ? 'fail' : 'note', 'listings cost more than the check’s limit (approved, or the gate is off)', dear);
  const twins = new Map<string, FeedRow[]>();
  for (const r of rows) if (!r.type.startsWith('Clothing')) twins.set(`${r.title.toLowerCase()}|${r.cents}`, [...(twins.get(`${r.title.toLowerCase()}|${r.cents}`) ?? []), r]);
  say('note', 'listings look like another one (same name and price)', [...twins.values()].flatMap((g) => g.slice(1)));
  const gone = food.filter((r) => !r.available).length;
  if (food.length > 0 && gone / food.length > 0.25) out.push(note('catalogue', `${gone} of ${food.length} foods are sold out`));
  return out;
}
