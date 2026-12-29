import { wasCents } from './pricing';

/**
 * D-203, Cook at home: a kit is a shortcut to pieces the store already sells. Its price is the sum of the ticked,
 * available pieces' store prices; its struck figure is that sum × food's factor (D-190's rule, applied to every kit),
 * display only. What a shopper chooses on the recipe's page is recipe-picks.ts (D-254).
 */

/** What the kit card knows about one IWC line. */
export interface KitPiece {
  variantId: string | null;
  priceCents: number | null;
  available: boolean;
}

export interface KitTotal {
  /** The ticked, available pieces' prices added up. */
  cents: number;
  /** The struck figure beside it: `wasCents(cents, 'food')`. 0 when the kit is empty. */
  wasCents: number;
  count: number;
}

/** Whether a piece can go in the bag at all. */
export function kitPieceBuyable(p: KitPiece): p is KitPiece & { variantId: string; priceCents: number } {
  return p.available && p.variantId !== null && p.priceCents !== null;
}

/** The kit's total, struck figure and count for the ticked pieces (`ticked` holds variant ids). */
export function kitTotal(pieces: readonly KitPiece[], ticked: ReadonlySet<string> | null = null): KitTotal {
  let cents = 0;
  let count = 0;
  for (const p of pieces) {
    if (!kitPieceBuyable(p)) continue;
    if (ticked && !ticked.has(p.variantId)) continue;
    cents += p.priceCents;
    count += 1;
  }
  return { cents, wasCents: cents > 0 ? kitWasCents(cents) : 0, count };
}

/** The struck figure for a kit price (rule 2 of the plan). */
export function kitWasCents(kitCents: number): number {
  return wasCents(kitCents, 'food');
}

/** The page's "Time" fact: "40 min", "1 h 15 min". */
export function cookTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** The soak, in the words one plans by: "30 min soak", "8 h soak". Null when there is none. */
export function soakTime(soakHours: number | null): string | null {
  return soakHours ? `${cookTime(soakHours * 60)} soak` : null;
}

/** For a card's corner: "40 min", "1 h 15 min + soak"; how long a soak is stands on the recipe. */
export function recipeTime(minutes: number, soakHours: number | null = null): string {
  return `${cookTime(minutes)}${soakHours ? ' + soak' : ''}`;
}
