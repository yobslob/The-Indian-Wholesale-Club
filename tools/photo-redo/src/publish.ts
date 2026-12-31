import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { storeKeys } from '@repo/shared/domain';

import { allWork, beforeFile, finished, modeOf, tidy, writeItem, type Job, type Work } from './items';
import { errorText, log } from './log';
import { publishTiles } from './tiles';

import type { Db } from './db';
import type { Store } from './store';

/** A replaced photo's copies are deleted this long after the switch: store pages are cached for 5 minutes. */
const SWEEP_AFTER_MS = 10 * 60_000;

export const stem = (path: string): string => path.replace(/\.[A-Za-z0-9]+$/, '');

export const deleteCopies = (store: Store, path: string): Promise<void[]> =>
  Promise.all(storeKeys('product-media', path).map((k) => store.delete(k)));

/** Ready to go live: approved on the review page, or with --auto passed by the automatic checks and not rejected;
 * and its new photo is there (redo.py clears it while it makes the photo again). */
const approved = (w: Work, auto: boolean): boolean =>
  w.result?.status === 'made' &&
  existsSync(join(w.dir, 'after.png')) &&
  (w.decision ? w.decision.ok : auto && w.result.pass);

/** Removed on the review page (D-164): taken off the listing. */
const removed = (w: Work): boolean => w.decision?.remove === true;

/** Kept as it is: nothing to change, or a portrait the founder chose to keep. */
const keeps = (w: Work): boolean =>
  (w.result?.status === 'none' && w.decision?.ok !== false) ||
  (w.result?.status === 'failed' && w.result.mode === 'crop' && !!w.decision && !w.decision.remove);

/** Settled: goes live, is removed, or is marked as looked at. */
const settled = (w: Work, auto: boolean): boolean => removed(w) || approved(w, auto) || keeps(w);

/**
 * `publish`: every approved photo goes live. Its two copies are written under a new path, the listing pointed at it
 * (only if the photo is still the one fetched; else the copies are deleted and the photo left alone), and the old
 * copies deleted by the sweep 10 minutes later. Clothing goes a whole listing at a time, so a listing never shows two
 * different faces: until each of its photos is settled, none of them goes.
 */
export async function publish(
  out: string,
  db: Db,
  store: Store,
  type: Job,
  opts: { auto: boolean; models: string },
): Promise<void> {
  if (type === 'cut') return publishTiles(out, db, store, opts.auto);
  const { auto } = opts;
  const work = allWork(out, type).filter((w) => !w.item.published && !w.item.stale);
  // a face drawn on a house model removed from this machine never goes out: redo.py makes it again on another
  const models = new Set(work.flatMap((w) => (w.result?.house_model ? [w.result.house_model] : [])));
  const removedModels = [...models].filter((m) => !existsSync(join(opts.models, 'house-models', m, 'front.jpg')));
  if (removedModels.length)
    log(`${type}: photos drawn on ${removedModels.join(', ')} (no longer in ${opts.models}) wait: run redo.py again`);
  const byListing = new Map<string, Work[]>();
  for (const w of work) byListing.set(w.item.product_id, [...(byListing.get(w.item.product_id) ?? []), w]);
  let live = 0;
  let kept = 0;
  let gone = 0;
  let waiting = 0;
  for (const photos of byListing.values()) {
    const ready = photos.filter(
      (w) => removed(w) || (settled(w, auto) && !removedModels.includes(w.result?.house_model ?? '')),
    );
    if (type === 'clothing' && ready.length < photos.length) {
      waiting += photos.length;
      continue;
    }
    waiting += photos.length - ready.length;
    for (const w of ready) {
      try {
        if (removed(w)) gone += (await remove(db, w)) ? 1 : 0;
        else if (approved(w, auto)) live += (await goLive(db, store, w)) ? 1 : 0;
        else kept += (await keep(db, w)) ? 1 : 0;
      } catch (error) {
        log(`  ${w.item.name}: ${errorText(error)}`);
      }
    }
  }
  log(
    `${type}: ${live} new photos live, ${gone} removed, ${kept} marked as nothing to change, ${waiting} waiting for ` +
      `review or work`,
  );
  await sweep(out, db, store, type);
}

async function goLive(db: Db, store: Store, w: Work): Promise<boolean> {
  const { item } = w;
  const path = `products/${item.product_id}/s/${randomUUID()}.jpg`;
  await store.putCopies(path, readFileSync(join(w.dir, 'after.png')));
  const mode = modeOf(w);
  // a home scene goes first with the plain photo kept second; everything else replaces its photo
  const scene = mode === 'scene' && item.type === 'home';
  const redo = mode === 'fresh' ? 'fresh' : mode === 'scene' ? (item.type === 'home' ? 'scene' : 'food') : 'face';
  let ok: boolean;
  try {
    ok = scene
      ? (await db.scene(item.media_id, item.path, path, item.alt || item.name)) !== null
      : await db.set(item.media_id, item.path, path, redo === 'scene' ? 'food' : redo);
  } catch (error) {
    // the answer can be lost after the change was made: the new copies go only if no listing shows them
    const shown = await db.inUse([stem(path)]).catch(() => null);
    if (!shown) throw new Error(`${errorText(error)} (${path} may be left for \`audit --delete\`)`);
    if (!shown.has(stem(path))) {
      await deleteCopies(store, path);
      throw error;
    }
    ok = true;
  }
  if (!ok) {
    await deleteCopies(store, path);
    writeItem(w.dir, { ...item, stale: true });
    tidy(w.dir);
    log(`  ${item.name}: the photo changed since it was fetched; left alone`);
    return false;
  }
  writeItem(w.dir, {
    ...item,
    published: {
      path,
      at: new Date().toISOString(),
      redo,
      old_path: scene ? null : item.path,
    },
  });
  return true;
}

async function keep(db: Db, w: Work): Promise<boolean> {
  const ok = await db.set(w.item.media_id, w.item.path, null, 'kept');
  writeItem(w.dir, ok ? { ...w.item, published: { path: null, at: new Date().toISOString(), redo: 'kept', old_path: null } }
                      : { ...w.item, stale: true });
  return ok;
}

async function remove(db: Db, w: Work): Promise<boolean> {
  const ok = await db.drop(w.item.media_id, w.item.path);
  const at = new Date().toISOString();
  writeItem(w.dir, ok ? { ...w.item, published: { path: null, at, redo: 'removed', old_path: w.item.path } }
                      : { ...w.item, stale: true });
  if (!ok) log(`  ${w.item.name}: not removed (its only photo, or changed since it was fetched)`);
  return ok;
}

/** Deletes the copies of photos replaced over 10 minutes ago, once no listing shows them (checked again here), and
 * the PNGs of every finished photo in the work folder. */
export async function sweep(out: string, db: Db, store: Store, type: Job): Promise<number> {
  const deleted = await sweepCopies(out, db, store, type);
  const done = allWork(out, type).filter((w) => finished(w.item) && beforeFile(w.dir));
  for (const w of done) tidy(w.dir);
  if (done.length) log(`${type}: ${done.length} finished photos' PNGs deleted from the work folder`);
  return deleted;
}

async function sweepCopies(out: string, db: Db, store: Store, type: Job): Promise<number> {
  const due = allWork(out, type).filter(
    (w) =>
      w.item.published?.old_path &&
      !w.item.published.swept &&
      Date.now() - new Date(w.item.published.at).getTime() > SWEEP_AFTER_MS,
  );
  if (!due.length) {
    log(`${type}: no replaced photos due for deleting`);
    return 0;
  }
  const shown = await db.inUse(due.map((w) => stem(w.item.published!.old_path!)));
  let deleted = 0;
  for (const w of due) {
    const old = w.item.published!.old_path!;
    try {
      if (!shown.has(stem(old))) {
        await deleteCopies(store, old);
        deleted += 1;
      }
      writeItem(w.dir, { ...w.item, published: { ...w.item.published!, swept: true } });
    } catch (error) {
      log(`  ${w.item.name}: old copies not deleted: ${errorText(error)}`);
    }
  }
  log(`${type}: ${deleted} replaced photos' copies deleted`);
  return deleted;
}
