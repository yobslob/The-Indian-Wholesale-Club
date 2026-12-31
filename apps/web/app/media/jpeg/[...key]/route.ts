import sharp from 'sharp';

import { jpegWidth } from '@repo/shared/domain';

import { logger } from '@/lib/logger';
import { copyKey } from '@/lib/photo-read';
import { readPhotoFile } from '@/lib/photo-store';

const YEAR = { 'cache-control': 'public, max-age=31536000, immutable', 'cdn-cache-control': 'max-age=31536000' };
/** No such photo: kept five minutes, so a wrong address asked for again and again costs one read. */
const MISSING = { 'cache-control': 'public, max-age=300', 'cdn-cache-control': 'max-age=300' };
/** The store could not answer: kept by nobody, and whoever asked (Google's photo crawler) knows to come back. */
const BUSY = { 'cache-control': 'no-store', 'cdn-cache-control': 'no-store', 'retry-after': '120' };

/**
 * GET /media/jpeg/<copy key as .jpg>?w=<width> (D-140): a stored photo's AVIF copy as a JPEG, for what can't show AVIF
 * (Google's shopping pages, email clients, an old browser; `photoJpegUrl`). Made on the first request and then kept a year
 * by the CDN and the browser (photo paths are never reused), so it costs one conversion per photo and width in each CDN
 * region. Only the widths in `JPEG_WIDTHS` are made: any other is sent to the next one up (a cached redirect, no
 * conversion), so no one can make the server convert the same photo at a thousand widths. Anything else is a 404. Only a
 * photo is kept a year, never a refusal (D-231): next.config.js leaves this route's caching to it.
 */
export async function GET(request: Request, { params }: { params: Promise<{ key: string[] }> }): Promise<Response> {
  const key = copyKey((await params).key.map(decodeURIComponent).join('/'));
  const url = new URL(request.url);
  const width = Number(url.searchParams.get('w') ?? 640);
  if (!key || !Number.isInteger(width) || width < 1) return new Response(null, { status: 404, headers: MISSING });
  const made = jpegWidth(width);
  // one address per photo and width (any other query, or none, is a new address to the CDN)
  if (url.search !== `?w=${made}`) {
    const to = new URL(url.pathname, url);
    to.searchParams.set('w', String(made));
    return new Response(null, { status: 308, headers: { location: to.pathname + to.search, ...YEAR } });
  }
  const avif = await readPhotoFile(key);
  if (avif === 'missing') return new Response(null, { status: 404, headers: MISSING });
  if (avif === 'busy') {
    logger.warn('photo.read_failed', { key });
    return new Response(null, { status: 503, headers: BUSY });
  }
  // a JPEG has no transparency: a tile's cut-out (D-259), or a shop's own, stands on white, as Google asks, never on black
  const jpeg = await sharp(avif)
    .resize({ width, withoutEnlargement: true })
    .flatten({ background: '#ffffff' })
    .jpeg({ quality: 80, mozjpeg: true })
    .toBuffer();
  return new Response(new Uint8Array(jpeg), { headers: { 'content-type': 'image/jpeg', ...YEAR } });
}
