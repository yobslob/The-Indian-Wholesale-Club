import 'server-only';

import { z } from 'zod';

import { listFxCurrencies, setFxRates, type FxResult } from '@repo/db/server';

import { logger } from '@/lib/logger';

import type { IwcClient } from '@repo/db';

/**
 * D-255: the day's rate of every currency the store shows prices in, from Frankfurter's v2 (free, no key; the central banks'
 * own rates, blended; the ECB alone has only 30 of them). set_fx_rates refuses a rate 10% from the last, so one bad answer
 * never shows. Nothing is rebuilt: a shopper's browser asks for its own rate (/api/country/money).
 */
const SOURCE = 'https://api.frankfurter.dev/v2/rates?base=USD&quotes=';
const answerSchema = z.array(z.object({ base: z.literal('USD'), quote: z.string(), rate: z.number().positive() }));

export async function checkWorldRates(client: IwcClient): Promise<FxResult> {
  const currencies = await listFxCurrencies(client);
  const res = await fetch(SOURCE + currencies.join(','), { cache: 'no-store', signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`world rates answered ${res.status}`);
  const rates = answerSchema.parse(await res.json());
  const result = await setFxRates(client, Object.fromEntries(rates.map((x) => [x.quote, x.rate])));
  if (result.held.length > 0 || result.missing.length > 0) logger.warn('world_rates.incomplete', { ...result });
  return result;
}
