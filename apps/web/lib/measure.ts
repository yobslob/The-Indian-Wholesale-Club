import 'server-only';

import { gaIds } from './analytics';
import { analyticsId, analyticsSecret } from './env';
import { errorMessage, logger } from './logger';

export interface ServerEvent {
  name: string;
  params: Record<string, unknown>;
}

/**
 * D-223: events told to Google Analytics by our server (its Measurement Protocol): what happens where Google's own tag
 * is off (the bag, checkout, signing in) and a paid order. Sent only for a visitor the tag already numbered, never for a
 * browser sending Global Privacy Control, and never with a name, email, phone or address. Best effort: it can't fail a page.
 */
export async function tellGoogle(headers: Headers, events: ServerEvent[]): Promise<void> {
  const id = analyticsId();
  const secret = analyticsSecret();
  if (!id || !secret || headers.get('sec-gpc') === '1') return;
  const ids = gaIds(headers.get('cookie') ?? '', id);
  if (!ids) return;
  const visit = { ...(ids.sessionId ? { session_id: ids.sessionId } : {}), engagement_time_msec: 100 };
  try {
    const res = await fetch(`https://www.google-analytics.com/mp/collect?measurement_id=${id}&api_secret=${encodeURIComponent(secret)}`, {
      method: 'POST',
      body: JSON.stringify({
        client_id: ids.clientId,
        consent: { ad_user_data: 'DENIED', ad_personalization: 'DENIED' },
        events: events.map((e) => ({ name: e.name, params: { ...e.params, ...visit } })),
      }),
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) logger.warn('measure.refused', { status: res.status });
  } catch (error) {
    // the message only: the address holds the secret
    logger.warn('measure.not_sent', { error: errorMessage(error) });
  }
}
