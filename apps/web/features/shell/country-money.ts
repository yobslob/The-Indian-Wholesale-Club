'use client';

import type { LocalMoney } from '@repo/shared/domain';

/**
 * D-255: the currency and rate of the visitor's country, asked for once and kept for the tab half a day (the US never
 * asks). `undefined` = on its way, so prices wait; null = US dollars, also when the answer did not come (the next page asks
 * again), so a price is never left hidden for want of a rate.
 */
const KEY = 'iwc-money-';
const KEPT_MS = 12 * 60 * 60 * 1000;
const known = new Map<string, LocalMoney | null>();
const asking = new Set<string>();

function kept(country: string): LocalMoney | null | undefined {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY + country) ?? 'null') as { at: number; money: LocalMoney | null } | null;
    return v && Date.now() - v.at < KEPT_MS ? v.money : undefined;
  } catch {
    return undefined; // storage blocked: asked each page
  }
}

export const countryMoney = (country: string): LocalMoney | null | undefined => (country === 'us' ? null : known.get(country));

export function askCountryMoney(country: string, then: () => void): void {
  if (country === 'us' || known.has(country) || asking.has(country)) return;
  const saved = kept(country);
  if (saved !== undefined) {
    known.set(country, saved);
    return then();
  }
  asking.add(country);
  void fetch(`/api/country/money?country=${country}`)
    .then(async (r) => {
      if (!r.ok) throw new Error(String(r.status));
      const { money } = (await r.json()) as { money: LocalMoney | null };
      known.set(country, money);
      try {
        sessionStorage.setItem(KEY + country, JSON.stringify({ at: Date.now(), money }));
      } catch {
        // storage blocked
      }
    })
    .catch(() => known.set(country, null))
    .finally(() => {
      asking.delete(country);
      then();
    });
}
