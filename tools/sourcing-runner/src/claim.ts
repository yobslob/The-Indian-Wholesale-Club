import { log } from './log';

/**
 * `run --targets --only "Gujarat:"`: the waiting targets whose name begins so, and no others (D-245). The database hands
 * out whatever waits, best tier first, so everything waiting is claimed, and the rest goes back before any search.
 */
export async function claimOnly<T extends { id: string; name: string }>(
  only: string,
  first: T[],
  next: () => Promise<T[]>,
  release: (id: string) => Promise<void>,
): Promise<T[]> {
  const claimed = new Map<string, T>();
  let left: T[] = [];
  try {
    for (let batch = first; batch.some((t) => !claimed.has(t.id)); batch = await next())
      for (const t of batch) claimed.set(t.id, t);
  } finally {
    // also when a claim fails: what is not this run's must not stay held for six hours
    left = [...claimed.values()].filter((t) => !t.name.toLowerCase().startsWith(only.toLowerCase()));
    for (let i = 0; i < left.length; i += 20) await Promise.all(left.slice(i, i + 20).map((t) => release(t.id)));
  }
  const mine = [...claimed.values()].filter((t) => !left.includes(t));
  log(`run: ${mine.length} targets begin with "${only}"; the ${left.length} others stay in the queue`);
  return mine;
}
