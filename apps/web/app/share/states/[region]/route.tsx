import { ImageResponse } from 'next/og';

import { getLaunchCached } from '@/features/catalog/data';
import { LAUNCH, openingTime } from '@/features/launch/words';
import { SITE_NAME } from '@/lib/site';

/**
 * D-240: the picture a link to the state's opening shows in WhatsApp, Instagram and Facebook: the store's wine with the
 * headline and the hour. Drawn when an app first asks and kept a day by the CDN; a state without a launch answers 404 (its
 * page shares its main photo).
 */
export async function GET(_request: Request, { params }: { params: Promise<{ region: string }> }): Promise<Response> {
  const slug = (await params).region;
  const { launch } = await getLaunchCached();
  if (launch?.slug !== slug) return new Response('Not found', { status: 404 });
  const [first, second] = launch.open ? LAUNCH.hereLines(launch.name) : LAUNCH.soonLines(launch.name);
  return new ImageResponse(
    (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: '100%', height: '100%', padding: '64px 72px', background: '#57141B', color: '#F4EFE6' }}>
        <div style={{ fontSize: 32 }}>{SITE_NAME}</div>
        <div style={{ display: 'flex', flexDirection: 'column', fontSize: 108, lineHeight: 1, letterSpacing: -3 }}>
          <span>{first}</span>
          <span>{second}</span>
        </div>
        <div style={{ fontSize: 40 }}>{launch.open ? LAUNCH.open : LAUNCH.opens(openingTime(launch.opens_at))}</div>
      </div>
    ),
    { width: 1200, height: 630, headers: { 'cache-control': 'public, max-age=3600', 'cdn-cache-control': 'max-age=86400' } },
  );
}
