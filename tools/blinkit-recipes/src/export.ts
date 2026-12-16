import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { ingredientsWithoutProducts } from '@repo/shared/sourcing/auto';

import type { BlinkitPack, BlinkitProduct, BlinkitRecipe, BlinkitRecipeCard } from '@repo/shared/sourcing/auto';

/**
 * The run's tables, made again from `recipes.jsonl` and `list.json` at the end of every run (and with --export):
 * - recipes.json: every recipe whole (the list's card and tags with its page), the input for IWC's own drafts;
 * - recipes.csv: one row a recipe; recipe-lines.csv: one row per product offered under an ingredient, in Blinkit's
 *   order; products.csv: each product once (other packs included), with the recipes and ingredients it serves.
 */

export type Row = BlinkitRecipe & { card: BlinkitRecipeCard | null };

const cell = (v: unknown): string => {
  const s = v === null || v === undefined ? '' : Array.isArray(v) ? v.join('; ') : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};
const csv = (header: string[], rows: unknown[][]): string =>
  '﻿' + [header, ...rows].map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n';
const inr = (paise: number | null) => (paise === null ? null : paise / 100);
const tag = (r: Row, type: string) => r.card?.tags[type] ?? [];

export function writeTables(out: string, rows: Row[]): { recipes: number; lines: number; products: number } {
  writeFileSync(join(out, 'recipes.json'), JSON.stringify(rows, null, 1));

  writeFileSync(
    join(out, 'recipes.csv'),
    csv(
      ['blinkit_id', 'name', 'url', 'photo_file', 'photo_url', 'banner_file', 'banner_url', 'prep_minutes', 'cook_minutes',
        'servings', 'kcal', 'protein_g', 'fat_g', 'carbs_g', 'cuisine', 'diet', 'meal_time', 'course', 'ingredients',
        'without_products', 'lines', 'products', 'steps', 'about'],
      rows.map((r) => [
        r.id, r.name, r.url, r.card?.photoFile, r.card?.photoUrl, r.bannerFile, r.bannerUrl, r.card?.prepMinutes,
        r.cookMinutes, r.servings, r.nutrition.kcal, r.nutrition.proteinG, r.nutrition.fatG, r.nutrition.carbsG,
        tag(r, 'cuisine'), tag(r, 'diet_type'), tag(r, 'meal_time'), tag(r, 'menu_category'), r.ingredientNames,
        ingredientsWithoutProducts(r), r.lines.length, r.lines.reduce((n, l) => n + l.products.length, 0), r.steps.length, r.about,
      ]),
    ),
  );

  const packWords = (p: BlinkitPack) => `${p.pack ?? '?'} ₹${inr(p.pricePaise) ?? '?'} (${p.productId})`;
  const lineRows: unknown[][] = [];
  for (const r of rows)
    r.lines.forEach((l, i) => {
      const options = l.products.length ? l.products : [null];
      options.forEach((p, j) =>
        lineRows.push([
          r.id, r.name, i + 1, l.heading, l.amount, l.item, p ? j + 1 : null, p?.productId, p?.url, p?.name, p?.brand,
          p?.pack, p?.grams, !p || p.grams === null ? null : p.liquid ? 'ml' : 'g', inr(p?.pricePaise ?? null), inr(p?.mrpPaise ?? null),
          p?.inStock, p?.otherPacks.map(packWords), p?.image, l.place,
        ]),
      );
    });
  writeFileSync(
    join(out, 'recipe-lines.csv'),
    csv(
      ['blinkit_id', 'recipe', 'line', 'heading', 'amount', 'item', 'option', 'product_id', 'product_url', 'product',
        'brand', 'pack', 'pack_grams', 'unit', 'price_inr', 'mrp_inr', 'in_stock', 'other_packs', 'image', 'seen_in'],
      lineRows,
    ),
  );

  const products = new Map<string, { p: BlinkitPack; recipes: Set<number>; items: Set<string>; packOf: string | null }>();
  const note = (p: BlinkitPack, r: Row, item: string, packOf: string | null) => {
    const seen = products.get(p.productId) ?? { p, recipes: new Set(), items: new Set(), packOf };
    seen.recipes.add(r.id);
    seen.items.add(item);
    if (!packOf) seen.packOf = null;
    products.set(p.productId, seen);
  };
  const noteAll = (p: BlinkitProduct, r: Row, item: string) => {
    note(p, r, item, null);
    for (const o of p.otherPacks) note(o, r, item, p.productId);
  };
  for (const r of rows) {
    for (const l of r.lines) for (const p of l.products) noteAll(p, r, l.item);
    for (const t of r.tools) noteAll(t, r, 'tools');
  }
  writeFileSync(
    join(out, 'products.csv'),
    csv(
      ['product_id', 'url', 'product', 'brand', 'pack', 'pack_grams', 'unit', 'price_inr', 'mrp_inr', 'in_stock',
        'group', 'only_as_other_pack_of', 'recipes', 'items', 'image'],
      [...products.values()]
        .sort((a, b) => b.recipes.size - a.recipes.size)
        .map(({ p, recipes, items, packOf }) => [
          p.productId, p.url, p.name, p.brand, p.pack, p.grams, p.grams === null ? null : p.liquid ? 'ml' : 'g',
          inr(p.pricePaise), inr(p.mrpPaise), p.inStock, p.group, packOf, recipes.size, [...items], p.image,
        ]),
    ),
  );
  return { recipes: rows.length, lines: lineRows.length, products: products.size };
}
