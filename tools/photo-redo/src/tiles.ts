import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { tilePictureFor } from '@repo/shared/domain';

import { allWork, modeOf, tidy, writeItem, type Work } from './items';
import { errorText, log } from './log';
import { deleteCopies, stem } from './publish';
import { several } from './several';

import type { Db } from './db';
import type { Store } from './store';

/** Tile pictures going live at once: each one's two copies take the laptop a second or two, and there are thousands. */
const AT_ONCE = 4;
/** Their AVIF effort: seven times faster than the redo's 6 for 5 % more bytes (39 KB the 1200 copy, less than the photo's
 * own 46; 12 live foods, 2026-12-31). */
const TILE_EFFORT = 3;

/** A tile picture to put up (D-259): the cut-out, or for one turned down the whole photo in the same place. */
const tileFile = (w: Work): string =>
  join(w.dir, w.decision?.ok === false && modeOf(w) === 'cut' ? 'whole.png' : 'after.png');
const tileReady = (w: Work, auto: boolean): boolean =>
  w.result?.status === 'made' && (!!w.decision || (auto && w.result.pass)) && existsSync(tileFile(w));

/**
 * Tiles (D-259): every settled tile picture goes up beside its photo and every tile shows it. The photo stays where it is,
 * on the product's page and in the store, so nothing is replaced and nothing is swept.
 */
export async function publishTiles(out: string, db: Db, store: Store, auto: boolean): Promise<void> {
  const work = allWork(out, 'cut').filter((w) => !w.item.published && !w.item.stale);
  const ready = work.filter((w) => tileReady(w, auto));
  let live = 0;
  await several(ready, AT_ONCE, async (w) => {
    try {
      if (!(await tileLive(db, store, w))) return;
      live += 1;
      if (live % 200 === 0) log(`  ${live} live`);
    } catch (error) {
      log(`  ${w.item.name}: ${errorText(error)}`);
    }
  });
  log(`cut: ${live} tile pictures live, ${work.length - ready.length} waiting for review or work`);
}

async function tileLive(db: Db, store: Store, w: Work): Promise<boolean> {
  const { item } = w;
  const tile = tilePictureFor(item.path, randomUUID().slice(0, 6));
  await store.putCopies(tile, readFileSync(tileFile(w)), TILE_EFFORT);
  let ok: boolean;
  try {
    ok = await db.tile(item.path, tile);
  } catch (error) {
    // the answer can be lost after the change was made: the copies go only if no tile shows them
    const shown = await db.inUse([stem(tile)]).catch(() => null);
    if (!shown) throw new Error(`${errorText(error)} (${tile} may be left for \`audit --delete\`)`);
    ok = shown.has(stem(tile));
    if (!ok) {
      await deleteCopies(store, tile);
      throw error;
    }
  }
  if (ok) writeItem(w.dir, { ...item, published: { path: tile, at: new Date().toISOString(), redo: 'cut', old_path: null } });
  else {
    await deleteCopies(store, tile);
    writeItem(w.dir, { ...item, stale: true });
    log(`  ${item.name}: the photo changed since it was fetched; left alone`);
  }
  tidy(w.dir);
  return ok;
}

/**
 * `undo --type cut [--product <id>]`: tiles show the photo itself again, one listing's or all. The next `publish` leaves
 * them so (`fetch --again` starts them over); the pictures' own copies go with `audit --delete`.
 */
export async function undo(out: string, db: Db, product: string | null): Promise<void> {
  const todo = allWork(out, 'cut').filter((w) => w.item.published && (!product || w.item.product_id === product));
  let back = 0;
  await several(todo, AT_ONCE, async (w) => {
    const { published: _was, ...item } = w.item;
    try {
      if (!(await db.tile(item.path, null))) return log(`  ${item.name}: changed since; left alone`);
      writeItem(w.dir, item);
      back += 1;
    } catch (error) {
      log(`  ${item.name}: ${errorText(error)}`);
    }
  });
  log(`cut: ${back} of ${todo.length} tiles show their photo again`);
}
