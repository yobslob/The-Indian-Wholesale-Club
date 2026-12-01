import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { readAllPages } from '../src/admin';

/** A read like the API's: `from`/`to` honoured, never more than `cap` rows a request. */
function fakeRead(total: number, cap = 1000) {
  const rows = Array.from({ length: total }, (_, i) => i);
  const calls: [number, number][] = [];
  let inFlight = 0;
  let mostInFlight = 0;
  const read = async (from: number, to: number) => {
    calls.push([from, to]);
    inFlight += 1;
    mostInFlight = Math.max(mostInFlight, inFlight);
    await new Promise((r) => setTimeout(r, 1));
    inFlight -= 1;
    return rows.slice(from, Math.min(to + 1, from + cap));
  };
  return { read, calls, mostInFlight: () => mostInFlight };
}

describe('readAllPages (the Excel export past the API’s 1,000 rows)', () => {
  it('returns every row in order when there are more than 1,000 (the live clothing view: 2,326)', async () => {
    const f = fakeRead(2326);
    const all = await readAllPages(f.read);
    assert.equal(all.length, 2326);
    assert.deepEqual(all, Array.from({ length: 2326 }, (_, i) => i));
    assert.deepEqual(f.calls, [
      [0, 999],
      [1000, 1999],
      [2000, 2999],
    ]);
  });

  it('reads one page after another, never side by side (D-146)', async () => {
    const f = fakeRead(4201);
    assert.equal((await readAllPages(f.read)).length, 4201);
    assert.equal(f.mostInFlight(), 1);
  });

  it('asks once more after an exact multiple of the page, and stops on the empty page', async () => {
    const f = fakeRead(2000);
    assert.equal((await readAllPages(f.read)).length, 2000);
    assert.equal(f.calls.length, 3);
  });

  it('reads an empty view in one request', async () => {
    const f = fakeRead(0);
    assert.deepEqual(await readAllPages(f.read), []);
    assert.equal(f.calls.length, 1);
  });

  it('stops at max even when the read ignores the range', async () => {
    let calls = 0;
    const full = async () => {
      calls += 1;
      return Array.from({ length: 1000 }, (_, i) => i);
    };
    assert.equal((await readAllPages(full, { max: 20_000 })).length, 20_000);
    assert.equal(calls, 20);
  });

  it('asks only up to max for the last page', async () => {
    const f = fakeRead(5000);
    assert.equal((await readAllPages(f.read, { max: 2500 })).length, 2500);
    assert.deepEqual(f.calls.at(-1), [2000, 2499]);
  });
});
