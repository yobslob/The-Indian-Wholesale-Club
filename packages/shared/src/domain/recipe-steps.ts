/**
 * D-254, Cook mode: which ingredients a step uses, with their amounts, so nobody scrolls back up with wet hands. Read from the
 * step's words. An ingredient is given where it is first used; "the rest of the fried onions" later on is not an amount. Pure.
 */
export interface Amounted {
  label: string;
  amount: string;
}

/** Say nothing alone about which ingredient is meant. */
const COMMON = new Set(['powder', 'masala', 'seed', 'whole', 'dried', 'dry', 'leaf', 'leave', 'red', 'green', 'black', 'white', 'fresh', 'paste', 'raw', 'sauce', 'boiled', 'grated', 'small', 'large', 'ground', 'roasted', 'cold', 'hot', 'warm', 'sweet', 'brown', 'thick', 'cooked', 'soft', 'for', 'to', 'the', 'and', 'or', 'of', 'oil']);
const fold = (w: string): string => w.replace(/ies$/, 'i').replace(/oes$/, 'o').replace(/(.{3})s$/, '$1');
const words = (text: string): string[] => text.toLowerCase().split(/[^a-z]+/).filter(Boolean).map(fold);

export function stepIngredients<T extends Amounted>(steps: readonly { text: string }[], lines: readonly T[]): T[][] {
  const left = new Set(lines);
  return steps.map((s) => {
    let text = ` ${words(s.text).join(' ')} `;
    const found = new Set<T>();
    // the full name first, the longest first: "fried onions" is not "onions"
    const named = [...lines].map((l) => ({ l, own: words(l.label) })).sort((a, b) => b.own.length - a.own.length);
    for (const { l, own } of named) {
      const phrase = ` ${own.join(' ')} `;
      if (own.length > 0 && text.includes(phrase)) {
        found.add(l);
        text = text.replaceAll(phrase, ' ');
      }
    }
    for (const { l, own } of named) {
      if (found.has(l)) continue;
      // "add the masala" is the dish's own blend, whatever its name
      if (own.includes('masala')) {
        if (own[0] !== 'garam' && text.includes(' masala ')) found.add(l);
        continue;
      }
      const telling = own.filter((w) => !COMMON.has(w));
      if ((telling.length > 0 ? telling : own).some((w) => text.includes(` ${w} `))) found.add(l);
    }
    const now = lines.filter((l) => found.has(l) && left.has(l));
    for (const l of now) left.delete(l);
    return now;
  });
}
