'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';

import { MAX_QTY_PER_LINE } from './limits';

import type { PreviousPrice } from '@/features/catalog/previous-price';

/**
 * The cart lives on the device (storefront.md). Prices here are only for
 * display: checkout re-prices every line from the catalog on the server.
 */
export interface CartLine {
  variantId: string;
  productId: string;
  productName: string;
  productSlug: string;
  /** Null for an all-India piece (D-121). */
  regionSlug: string | null;
  regionName: string | null;
  variantLabel: string;
  unitPriceCents: number;
  imagePath: string | null;
  quantity: number;
  /** D-140: clothing, food or home (lines added before it have none). */
  productType?: string;
  /** D-208: the country unitPriceCents is for (absent: the US, or not yet repriced); country-bag.ts keeps it the visitor's. */
  priceCountry?: string;
  /** What this option really sold for before, when that is on record (features/catalog/previous-price.ts); never today. */
  previous?: PreviousPrice;
}

interface CartState {
  lines: CartLine[];
  promoCode: string | null;
  add: (line: Omit<CartLine, 'quantity'>, quantity: number) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  remove: (variantId: string) => void;
  setPromoCode: (code: string | null) => void;
  /** D-208: every line's price in `country` (pieces it has no price for keep theirs). */
  reprice: (country: string, prices: Record<string, number>) => void;
  clear: () => void;
}

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      promoCode: null,
      add: (line, quantity) =>
        set((state) => {
          const existing = state.lines.find((l) => l.variantId === line.variantId);
          if (!existing)
            return {
              lines: [...state.lines, { ...line, quantity: Math.min(quantity, MAX_QTY_PER_LINE) }],
            };
          return {
            lines: state.lines.map((l) =>
              l.variantId === line.variantId
                ? { ...l, ...line, quantity: Math.min(l.quantity + quantity, MAX_QTY_PER_LINE) }
                : l,
            ),
          };
        }),
      setQuantity: (variantId, quantity) =>
        set((state) => ({
          lines:
            quantity <= 0
              ? state.lines.filter((l) => l.variantId !== variantId)
              : state.lines.map((l) =>
                  l.variantId === variantId
                    ? { ...l, quantity: Math.min(quantity, MAX_QTY_PER_LINE) }
                    : l,
                ),
        })),
      remove: (variantId) =>
        set((state) => ({ lines: state.lines.filter((l) => l.variantId !== variantId) })),
      setPromoCode: (code) => set({ promoCode: code ? code.trim().toUpperCase() : null }),
      reprice: (country, prices) =>
        set((state) => ({
          lines: state.lines.map((l) =>
            prices[l.variantId] === undefined ? l : { ...l, unitPriceCents: prices[l.variantId]!, priceCountry: country },
          ),
        })),
      clear: () => set({ lines: [], promoCode: null }),
    }),
    { name: 'iwc-cart', version: 1 },
  ),
);

export function cartCount(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.quantity, 0);
}

export function cartSubtotalCents(lines: CartLine[]): number {
  return lines.reduce((sum, l) => sum + l.unitPriceCents * l.quantity, 0);
}

// D-140 (F8): the cards' − n + follow the bag in every open tab (another tab's change arrives as a storage event).
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === 'iwc-cart') void useCart.persist.rehydrate();
  });
  // E-1: a bag carried from the old vercel.app address arrives as #bag=… once; its reader loads only then
  if (window.location.hash.startsWith('#bag=')) void import('./bag-carry').then((m) => m.carryBagFromFragment());
}
