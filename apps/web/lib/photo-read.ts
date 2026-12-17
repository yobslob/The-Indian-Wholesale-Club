/**
 * Reading a stored photo for its JPEG (app/media/jpeg). Pure, so it has unit tests (tests/photo-read.test.ts).
 */

/** A JPEG's address names the copy it is made from: `….w1200.jpg`, or `….w1200.avif` in emails and apps from before D-231. */
const JPEG_KEY = /^((?:product-media|review-media)\/[^?#]+\/s\/[^/]+\.w(?:640|1200))\.(?:avif|jpg)$/;

/** The copy's key in the photo store for a JPEG's address, or null when it names none. */
export const copyKey = (key: string): string | null => {
  const copy = JPEG_KEY.exec(key)?.[1];
  return copy ? `${copy}.avif` : null;
};

/** The file; `missing` when the store says there is none; `busy` when nobody could say (it may well be there). */
export type PhotoRead = Uint8Array<ArrayBuffer> | 'missing' | 'busy';

/**
 * Asks each way to the file in turn until one answers. Only a 404 means there is no such photo: a refusal (429, 403, 5xx)
 * or a lost connection is a busy store, never a missing photo. Told apart since Google, asking for 15,000 photos at once,
 * was given "not found" for photos that exist, and the CDN kept that answer (D-231).
 */
export async function readFirst(ways: readonly (() => Promise<Response>)[]): Promise<PhotoRead> {
  for (const ask of ways) {
    try {
      const res = await ask();
      if (res.status === 404) return 'missing';
      if (res.ok) return new Uint8Array(await res.arrayBuffer());
    } catch {
      // no answer in time: the next way
    }
  }
  return 'busy';
}
