import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import sharp from 'sharp';

import { copyFor } from '@repo/shared/domain';

import { beforeFile, cursorFile, itemDir, readItem, typeDir, writeItem, type Item, type Job } from './items';
import { errorText, log } from './log';
import { several } from './several';

import type { Db, RedoListing } from './db';
import type { Store } from './store';

interface Fetched {
  dir: string;
  item: Item;
  image: Buffer;
}

/** Photos read from the store at once: a cut-out is one photo a listing, and there are thousands. */
const AT_ONCE = 8;

/**
 * `fetch`: the next listings with photos to do, each photo's 1200 copy from the photo store (the original is not
 * kept, D-141) saved as before.png with its item.json. Pages on from where the last fetch stopped (`--again` starts
 * over: photos already here are skipped, so only the ones not done, a failed one, come back). `cut` always starts over:
 * its plan leaves out what is cut already, and a new listing may stand anywhere in it.
 */
export async function fetchPhotos(
  out: string,
  db: Db,
  store: Store,
  type: Job,
  opts: { limit: number; again: boolean },
): Promise<number> {
  mkdirSync(typeDir(out, type), { recursive: true });
  const cursor = cursorFile(out, type);
  const fromStart = opts.again || type === 'cut';
  let after = !fromStart && existsSync(cursor) ? readFileSync(cursor, 'utf8').trim() || null : null;
  let got = 0;
  while (got < opts.limit) {
    const plan = await db.plan(type, after, type === 'cut' ? 200 : 25);
    if (!plan.listings.length) {
      log(`${type}: no more listings with photos to do`);
      break;
    }
    // one listing at a time where a listing goes live whole; a cut-out's page side by side
    for (let i = 0; i < plan.listings.length && got < opts.limit; ) {
      const next = plan.listings.slice(i, i + (type === 'cut' ? Math.min(AT_ONCE, opts.limit - got) : 1));
      i += next.length;
      for (const fetched of await several(next, AT_ONCE, (listing) => fetchListing(out, store, type, listing, opts.again))) {
        for (const f of fetched) {
          rmSync(f.dir, { recursive: true, force: true });
          mkdirSync(f.dir, { recursive: true });
          writeFileSync(join(f.dir, type === 'cut' ? 'before.avif' : 'before.png'), f.image);
          writeItem(f.dir, f.item);
          got += 1;
        }
      }
      after = next[next.length - 1]!.product_id;
      writeFileSync(cursor, after);
    }
    if (type === 'cut') log(`  ${got} fetched`);
  }
  log(`${type}: ${got} photos fetched into ${typeDir(out, type)}`);
  return got;
}

async function fetchListing(out: string, store: Store, type: Job, listing: RedoListing, again: boolean): Promise<Fetched[]> {
  const fetched: Fetched[] = [];
  let failed = false;
  for (const photo of listing.photos) {
    const item: Item = {
      media_id: photo.id,
      product_id: listing.product_id,
      type,
      name: listing.name,
      category: listing.category,
      wears: listing.wears,
      path: photo.path,
      alt: photo.alt,
      main: photo.main,
    };
    const dir = itemDir(out, item);
    const had = readItem(dir);
    // a photo changed while it waited (left alone by publish) comes back as the photo it is now
    const changed = had && had.path !== photo.path && (had.stale || type === 'cut');
    // `cut --again`: one put back by `undo`, its files gone, may be cut again
    const undone = type === 'cut' && again && beforeFile(dir) === null;
    if (had && !changed && !undone) continue;
    try {
      const bytes = await store.get(`product-media/${copyFor(photo.path, 1200)}`);
      // a shop's transparent backdrop made white: the GPU step reads RGB, where it would turn black. A cut-out keeps it
      const image = type === 'cut' ? bytes : await sharp(bytes).flatten({ background: '#ffffff' }).png().toBuffer();
      fetched.push({ dir, item, image });
    } catch (error) {
      failed = true;
      log(`  ${listing.name}: ${errorText(error)}`);
    }
  }
  // clothing goes live a whole listing at a time (publish.ts): a photo missing here would keep the shop's face
  // beside the house model's, so the listing waits for `fetch --again`
  if (failed && type === 'clothing') {
    log(`  ${listing.name}: not fetched (a photo could not be read)`);
    return [];
  }
  return fetched;
}
