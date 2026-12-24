import { ImageResponse } from 'next/og';

import { getLaunchCached } from '@/features/catalog/data';
import { LaunchArt } from '@/features/launch/launch-art';
import { dressOf, LAUNCH, openingTime } from '@/features/launch/words';
import { SITE_NAME } from '@/lib/site';

/**
 * D-240: the picture a link to the state's opening shows in WhatsApp, Instagram and Facebook: the hero's evening with the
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
      <div style={{ display: 'flex', width: '100%', height: '100%', background: '#1d1a38', color: '#f6eee3', position: 'relative' }}>
        <div style={{ display: 'flex', position: 'absolute', top: 0, left: 0, width: 1200, height: 630 }}>
          <LaunchArt art={dressOf(slug).art} size={{ width: 1200, height: 750 }} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', padding: '64px 72px', width: 780 }}>
          <div style={{ fontSize: 28, color: '#f3c26b' }}>{SITE_NAME}</div>
          <div style={{ fontSize: 80, lineHeight: 1.05, marginTop: 34 }}>{first}</div>
          <div style={{ fontSize: 80, lineHeight: 1.05, color: '#f3c26b' }}>{second}</div>
          <div style={{ fontSize: 32, marginTop: 34 }}>{launch.open ? LAUNCH.open : LAUNCH.opens(openingTime(launch.opens_at))}</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, headers: { 'cache-control': 'public, max-age=3600', 'cdn-cache-control': 'max-age=86400' } },
  );
}
