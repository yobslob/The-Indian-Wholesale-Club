import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { z } from 'zod';

import { PRODUCT_TYPES } from '@repo/shared/domain';

/** The redo's kinds of work: each type's photos made again, and `cut`, food's tile pictures (D-259). */
export const JOBS = [...PRODUCT_TYPES, 'cut'] as const;
export type Job = (typeof JOBS)[number];

/**
 * The redo's work, one folder per photo under out/<type>/<media id>/, so any step can stop and carry on:
 *   item.json      what the photo is (written by `fetch`, then `publish` adds what it did)
 *   before.png     the photo as customers see it now (its 1200 copy; `cut`: before.avif, the copy itself with any
 *                  transparency it has)
 *   after.png      the new photo, result.json what the GPU step found (tools/photo-worker/redo.py)
 *   whole.png      `cut` only: the whole photo in the cut-out's place, for a cut-out turned down
 *   decision.json  the founder's approve or reject (the review page)
 * Each file has one writer. Once a photo is done (live and its old copies swept, kept, removed, or changed meanwhile)
 * its two PNGs are deleted (`tidy`); item.json stays, so `fetch` never takes the photo again.
 */

export const itemSchema = z.object({
  media_id: z.string().uuid(),
  product_id: z.string().uuid(),
  type: z.enum(JOBS),
  name: z.string(),
  category: z.string(),
  wears: z.string().nullable(),
  path: z.string(),
  alt: z.string(),
  main: z.boolean(),
  /** Set by `publish`: the new path (null for a kept photo), when, and the replaced photo whose copies the sweep
   * deletes (null when none is replaced: kept, or home's plain photo that stays second). */
  published: z
    .object({
      path: z.string().nullable(),
      at: z.string(),
      redo: z.string(),
      old_path: z.string().nullable(),
      swept: z.boolean().optional(),
    })
    .optional(),
  /** Set by `publish` when the listing changed the photo meanwhile: left alone. */
  stale: z.boolean().optional(),
});
export type Item = z.infer<typeof itemSchema>;

export const resultSchema = z.object({
  /** made: after.png is ready; none: nothing to change (no person in a clothing photo); failed: see note. */
  status: z.enum(['made', 'none', 'failed']),
  note: z.string().default(''),
  /** The automatic checks passed (a face really changed, the product untouched…): `publish --auto` takes it. */
  pass: z.boolean().default(false),
  checks: z.record(z.string(), z.union([z.number(), z.boolean(), z.string()])).default({}),
  house_model: z.string().nullable().default(null),
  /** What was done (D-164): face (drawn again), crop (cut under the chin), fresh (the light refresh), scene. Results
   * made before it have none: clothing's were faces, food's and home's scenes. */
  mode: z.enum(['face', 'crop', 'fresh', 'scene', 'cut', 'whole']).optional(),
});
export type Result = z.infer<typeof resultSchema>;

/** The founder's choice: `remove` takes the photo off the listing (a portrait whose face cannot be cut away). */
export const decisionSchema = z.object({ ok: z.boolean(), at: z.string(), remove: z.boolean().optional() });

export interface Work {
  dir: string;
  item: Item;
  result: Result | null;
  decision: z.infer<typeof decisionSchema> | null;
}

const read = <S extends z.ZodTypeAny>(file: string, schema: S): z.output<S> | null => {
  if (!existsSync(file)) return null;
  try {
    return schema.parse(JSON.parse(readFileSync(file, 'utf8')));
  } catch {
    return null;
  }
};

export const readItem = (dir: string): Item | null => read(join(dir, 'item.json'), itemSchema);

export const typeDir = (out: string, type: Job): string => join(out, type);

export function itemDir(out: string, item: Pick<Item, 'type' | 'media_id'>): string {
  return join(out, item.type, item.media_id);
}

export function writeItem(dir: string, item: Item): void {
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, 'item.json'), `${JSON.stringify(item, null, 2)}\n`);
}

const BEFORE = ['before.png', 'before.avif'] as const;

/** The photo as it was fetched, or null once it is finished and gone. */
export const beforeFile = (dir: string): string | null =>
  BEFORE.map((file) => join(dir, file)).find((file) => existsSync(file)) ?? null;

/** A finished photo's PNGs go (a few MB each; 13k listings would fill the laptop's disk); its JSON files stay. */
export function tidy(dir: string): void {
  for (const file of [...BEFORE, 'after.png', 'whole.png']) rmSync(join(dir, file), { force: true });
}

/** Done with: nothing left for the GPU, the review page or the sweep. */
export const finished = (item: Item): boolean =>
  !!item.stale || (!!item.published && (!item.published.old_path || !!item.published.swept));

export function writeDecision(dir: string, ok: boolean, remove = false): void {
  const decision = { ok, at: new Date().toISOString(), ...(remove ? { remove } : {}) };
  writeFileSync(join(dir, 'decision.json'), `${JSON.stringify(decision)}\n`);
}

/** What a made photo is, for the database's mark and the way it goes live. */
export function modeOf(w: Work): 'face' | 'crop' | 'fresh' | 'scene' | 'cut' | 'whole' {
  return w.result?.mode ?? (w.item.type === 'clothing' ? 'face' : 'scene');
}

/** Every photo of a type in the work folder, a listing's photos together (its main photo first). */
export function allWork(out: string, type: Job): Work[] {
  const base = typeDir(out, type);
  if (!existsSync(base)) return [];
  return readdirSync(base, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .flatMap((d) => {
      const dir = join(base, d.name);
      const item = readItem(dir);
      if (!item) return [];
      return [
        {
          dir,
          item,
          result: read(join(dir, 'result.json'), resultSchema),
          decision: read(join(dir, 'decision.json'), decisionSchema),
        },
      ];
    })
    .sort(
      (a, b) =>
        a.item.product_id.localeCompare(b.item.product_id) ||
        Number(b.item.main) - Number(a.item.main) ||
        a.item.path.localeCompare(b.item.path),
    );
}

/** The plan's paging point, so the next `fetch` carries on after the last listing read. */
export const cursorFile = (out: string, type: Job): string => join(typeDir(out, type), 'cursor.txt');
