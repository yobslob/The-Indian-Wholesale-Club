/**
 * Every row of a read the API cuts at `size` rows a request (`max_rows`, 1,000 locally and on the hosted project):
 * pages of `size` one after another until a short one comes back. Sequential on purpose: each page of a
 * set-returning function recomputes the whole set, so pages side by side would stack that work against the 8 s
 * statement limit (D-146). `max` stops a read whose `from`/`to` is ignored (it would return full pages forever).
 */
export async function readAllPages<T>(
  readPage: (from: number, to: number) => Promise<readonly T[]>,
  { size = 1000, max = 100_000 }: { size?: number; max?: number } = {},
): Promise<T[]> {
  const all: T[] = [];
  for (let from = 0; from < max; from += size) {
    const rows = await readPage(from, Math.min(from + size, max) - 1);
    all.push(...rows);
    if (rows.length < Math.min(size, max - from)) break;
  }
  return all;
}
