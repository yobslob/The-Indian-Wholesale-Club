import { siteUrl } from '@/lib/env';
import { errorMessage, logger } from '@/lib/logger';
import { storeClient } from '@/lib/supabase/store';

import { feedRow, HEADER, readFeedProducts } from './feed';

// Built per request, never at build time or into the page cache; the CDN keeps it a day.
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

const HEADERS = {
  'content-type': 'text/tab-separated-values; charset=utf-8',
  'cache-control': 'public, max-age=3600',
  'cdn-cache-control': 'max-age=86400, stale-while-revalidate=86400',
  // a file for Merchant Center, not a search result
  'x-robots-tag': 'noindex',
};

/**
 * D-223: every listing on sale, for Google Merchant Center's daily fetch (free listings on Google Shopping). Read whole
 * before the first byte goes out: Google takes a listing missing from the file as gone from the store, so a busy
 * database answers 503 (Google keeps yesterday's file) and never half a catalogue. Streamed, since it is past the 4.5 MB
 * a function may answer at once.
 */
export async function GET(): Promise<Response> {
  const base = siteUrl();
  try {
    const rows = await readFeedProducts(storeClient());
    const lines = [HEADER, ...rows.flatMap((p) => feedRow(p, base) ?? [])];
    const encoder = new TextEncoder();
    let at = 0;
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        if (at >= lines.length) return controller.close();
        controller.enqueue(encoder.encode(`${lines.slice(at, at + 500).join('\n')}\n`));
        at += 500;
      },
    });
    return new Response(body, { headers: HEADERS });
  } catch (error) {
    logger.warn('feed.google_failed', { error: errorMessage(error) });
    return new Response('Busy, try again in a minute.', { status: 503, headers: { 'retry-after': '60' } });
  }
}
