/**
 * A pack as the site shows it, and what it costs per 100 g or 100 ml (docs/brand.md §The tile). Shops write the same pack a
 * dozen ways ("200g", "200.0 Grams", "200 g (Pack of 1)"); display only, the value filters and orders use is unchanged.
 */
interface Amount {
  /** In g or ml. */
  total: number;
  unit: 'g' | 'ml';
  label: string;
}

const UNIT = '(kgs?|kilograms?|gms?|grams?|grms?|g|ml|millilitres?|ltrs?|lit(?:re|er)s?|l)';
const ONE = new RegExp(`^(\\d+(?:\\.\\d+)?)\\s*${UNIT}$`, 'i');
const TIMES = new RegExp(`^(\\d+)\\s*[x×]\\s*(\\d+(?:\\.\\d+)?)\\s*${UNIT}$`, 'i');
const TIMES_AFTER = new RegExp(`^(\\d+(?:\\.\\d+)?)\\s*${UNIT}\\s*[x×]\\s*(\\d+)$`, 'i');

const sized = (n: number, unit: string): { value: number; unit: 'g' | 'ml' } => {
  const u = unit.toLowerCase();
  const big = u.startsWith('k') || u.startsWith('l');
  return { value: n * (big ? 1000 : 1), unit: u.startsWith('k') || u.startsWith('g') ? 'g' : 'ml' };
};
const say = (value: number, unit: 'g' | 'ml'): string => {
  const round = (x: number): string => String(Math.round(x * 100) / 100);
  return value >= 1000 ? `${round(value / 1000)} ${unit === 'g' ? 'kg' : 'L'}` : `${round(value)} ${unit}`;
};

/** The amount a pack states, or null when it does not say one plainly ("200 g (Pack of 2)": is that 200 or 400?). */
export function packAmount(pack: string | null | undefined): Amount | null {
  if (!pack) return null;
  const text = pack
    .trim()
    .replace(/\s*\(\s*pack of 1\s*\)$/i, '')
    // "1 pack (100 g)", "1 pc (24 g)"
    .replace(/^1\s*(?:packs?|pcs?|pieces?|units?)\s*\(([^)]+)\)$/i, '$1')
    .trim();
  const one = ONE.exec(text);
  if (one) {
    const a = sized(Number(one[1]), one[2]!);
    return a.value > 0 ? { total: a.value, unit: a.unit, label: say(a.value, a.unit) } : null;
  }
  const times = TIMES.exec(text);
  const after = times ? null : TIMES_AFTER.exec(text);
  const [count, each, unit] = times ? [times[1], times[2], times[3]] : after ? [after[3], after[1], after[2]] : [];
  if (!count || !each || !unit) return null;
  const a = sized(Number(each), unit);
  const total = a.value * Number(count);
  return total > 0 ? { total, unit: a.unit, label: `${Number(count)} × ${say(a.value, a.unit)}` } : null;
}

export const packLabel = (pack: string): string => packAmount(pack)?.label ?? pack;

const IN_NAME = new RegExp(`(\\d+(?:\\.\\d+)?)\\s*${UNIT}\\b(?!\\s*(?:protein|fibre|fiber|sugar|carbs?))`, 'gi');

/** The name gives amounts of the same kind, and none of them (nor any of them times a count) is the pack's. */
function contradicted(name: string, pack: Amount): boolean {
  const said = [...name.matchAll(IN_NAME)].map((m) => sized(Number(m[1]), m[2]!)).filter((a) => a.unit === pack.unit && a.value >= 10);
  return said.length > 0 && !said.some((a) => Math.abs(pack.total / a.value - Math.round(pack.total / a.value)) < 0.02 && pack.total / a.value < 60);
}

/** The pack as a tile may state it: null when the name gives another amount, because one of the two is wrong. */
export function tilePack(pack: string | null | undefined, name: string): string | null {
  if (!pack) return null;
  const a = packAmount(pack);
  return a && contradicted(name, a) ? null : packLabel(pack);
}

/** US cents for 100 g or 100 ml; null when the pack does not say, or holds less than 10 (a sachet's figure only misleads), or the
 * name states another amount: one of the two is wrong, and a figure worked out from it would be too. */
export function per100(cents: number, pack: string | null | undefined, name = ''): { cents: number; unit: 'g' | 'ml' } | null {
  const a = packAmount(pack);
  if (!a || a.total < 10 || contradicted(name, a)) return null;
  return { cents: Math.round((cents * 100) / a.total), unit: a.unit };
}

/** The Pack filter's boxes: every spelling of one pack is one box that turns them all on or off. */
export function samePacks<T extends { value: string; count: number }>(sizes: T[]): { label: string; values: string[]; count: number }[] {
  const boxes = new Map<string, { label: string; values: string[]; count: number; total: number }>();
  for (const s of sizes) {
    const a = packAmount(s.value);
    const label = a?.label ?? s.value;
    const box = boxes.get(label) ?? { label, values: [], count: 0, total: a?.total ?? Number.MAX_SAFE_INTEGER };
    box.values.push(s.value);
    box.count += s.count;
    boxes.set(label, box);
  }
  return [...boxes.values()].sort((x, y) => x.total - y.total || x.label.localeCompare(y.label));
}

/** What a bag line says a piece is: its option, or its pack when the option is only "One size". */
export const lineLabel = (label: string, pack: string | null | undefined): string =>
  /^one\s*-?\s*size$/i.test(label.trim()) && pack ? packLabel(pack) : label;
