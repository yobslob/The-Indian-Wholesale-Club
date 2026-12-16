'use client';

import { track as vercelEvent } from '@vercel/analytics';
import { Analytics as VercelAnalytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { usePathname } from 'next/navigation';
import { useReportWebVitals } from 'next/web-vitals';
import { useEffect, useState } from 'react';

import { useCart } from '@/features/cart/store';
import { bagChanges, cleanHref, isPrivatePath, mayMeasure, scrub, worth } from '@/lib/analytics';
import { platformOf } from '@/lib/platform';

import { happened, pageOpened } from './google-tag';
import { listen, track, type Tracked } from './track';

import type { Metrics } from './analytics';

/** Told to Vercel as well (cookieless, so Europe is in it): the few that matter, at $0.03 a thousand. Two facts at most. */
const FOR_VERCEL: Record<string, (p: Tracked['params']) => Record<string, string | number>> = {
  came_from: (p) => ({ platform: String(p.platform), country: String(p.country) }),
  add_to_cart: (p) => ({ type: String(Array.isArray(p.items) ? (p.items[0]?.item_category ?? '') : ''), value: Number(p.value) }),
  begin_checkout: (p) => ({ value: Number(p.value) }),
  add_shipping_info: (p) => ({ value: Number(p.value) }),
  payment_problem: () => ({}),
  add_to_wishlist: () => ({}),
  sign_up: () => ({}),
};

const VITALS = ['LCP', 'INP', 'CLS', 'FCP', 'TTFB'];
const MOST_ERRORS = 5;
const OFF = 'iwc-metrics-off';

/** ?metrics=off on any page stops counting this browser (the founders' own), ?metrics=on counts it again. */
function browserIsCounted(): boolean {
  try {
    const asked = new URLSearchParams(location.search).get('metrics');
    if (asked === 'off') localStorage.setItem(OFF, '1');
    if (asked === 'on') localStorage.removeItem(OFF);
    return localStorage.getItem(OFF) === null;
  } catch {
    return true;
  }
}

function googleMayMeasure(): boolean {
  const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
  const { globalPrivacyControl = false } = navigator as { globalPrivacyControl?: boolean };
  return mayMeasure(timeZone ?? '', globalPrivacyControl);
}

/** Where on the page a link or button is: the header, the footer, or its section's id. */
function areaOf(el: Element): string {
  if (el.closest('.site-panel')) return 'panel';
  if (el.closest('.site-top')) return 'header';
  if (el.closest('footer')) return 'footer';
  return el.closest('section[id], [id][aria-labelledby]')?.id || 'page';
}

/** What a button or link says, without its drawings and the words kept for later ("Added"). */
function labelOf(el: Element): string {
  const said = el.getAttribute('aria-label');
  if (said) return scrub(said, 60);
  const copy = el.cloneNode(true) as Element;
  for (const hidden of copy.querySelectorAll('[aria-hidden="true"]')) hidden.remove();
  return scrub(copy.textContent ?? '', 60);
}

/** One listener for every tap, so no page component carries a handler for it. Private pages say nothing of their taps. */
function onTap(e: MouseEvent): void {
  if (isPrivatePath(location.pathname) || !(e.target instanceof Element)) return;
  const el = e.target.closest('a[href], button, summary');
  if (!el) return;
  const label = labelOf(el);
  const card = el.closest('.product-card');
  if (el instanceof HTMLAnchorElement) {
    if (el.origin !== location.origin) return; // links out are Google's own "click"
    if (card) {
      const item_name = scrub(card.querySelector('.product-card-name')?.textContent ?? label);
      return track('select_item', { item_list_name: areaOf(el), items: [{ item_name }] });
    }
    return track('navigation_click', { link_url: cleanHref(el.href).replace(location.origin, ''), link_text: label, area: areaOf(el) });
  }
  if (label) track('button_click', { button: label, area: areaOf(el) });
}

function onError(e: ErrorEvent | PromiseRejectionEvent): void {
  const error: unknown = 'reason' in e ? e.reason : (e.error ?? e.message);
  errors += 1;
  if (errors > MOST_ERRORS) return;
  track('exception', { description: scrub(error instanceof Error ? `${error.name}: ${error.message}` : String(error)), fatal: false });
}
let errors = 0;

/** Once a visit: the platform it came from. A reload, or a tab brought back, is the same visit. */
function cameFrom(): void {
  try {
    if (sessionStorage.getItem('iwc-came')) return;
    sessionStorage.setItem('iwc-came', '1');
  } catch {
    // storage blocked: said on every full page load
  }
  // the country the store is set to (D-224), which a VPN or a choice on Profile can make another than Google's guess
  const country = document.documentElement.dataset.market ?? '';
  track('came_from', { platform: platformOf(location.href, document.referrer, navigator.userAgent), country });
}

/** The bag is one store, so every way of adding (a card's +, a recipe's kit, the product page) is seen here. */
function watchBag(): () => void {
  return useCart.subscribe((now, before) => {
    if (now.lines === before.lines || document.visibilityState === 'hidden') return; // another tab's change is that tab's
    if (now.lines.length === 0 && location.pathname.startsWith('/checkout')) return; // emptied by the order
    const { added, removed } = bagChanges(before.lines, now.lines);
    if (added.length) track('add_to_cart', worth(added));
    if (removed.length) track('remove_from_cart', worth(removed));
  });
}

/** The page this visit landed on: the speed numbers are its own, whatever page they are ready on. */
const landedOn = typeof window === 'undefined' ? '' : location.pathname;

/**
 * Google's page-speed numbers from real visits, free here (Vercel charges for the same detail). One function for good:
 * given a new one on each draw, Next would report every number again.
 */
function onVital(m: { name: string; value: number; rating?: string }): void {
  if (!VITALS.includes(m.name) || isPrivatePath(landedOn)) return;
  track('web_vitals', { metric: m.name, value: Math.round(m.name === 'CLS' ? m.value * 1000 : m.value), rating: m.rating, landing_page: landedOn });
}

/** The engine (D-222, D-223): the only place that knows Google and Vercel. Pages only call `track`. */
export default function AnalyticsRun({ google, vercel }: Metrics): React.JSX.Element | null {
  const path = usePathname();
  const [counted] = useState(browserIsCounted);
  const [toGoogle] = useState(() => counted && google !== null && googleMayMeasure());
  const toVercel = vercel && counted;

  useEffect(() => (toGoogle && google ? pageOpened(google) : undefined), [google, toGoogle, path]);

  useEffect(() => {
    if (!toGoogle && !toVercel) return;
    const stop = [
      listen((event) => {
        const facts = FOR_VERCEL[event.name];
        if (toVercel && facts) vercelEvent(event.name, facts(event.params));
        if (toGoogle) happened(event);
      }),
      watchBag(),
    ];
    cameFrom();
    document.addEventListener('click', onTap, { capture: true, passive: true });
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onError);
    return () => {
      for (const s of stop) s();
      document.removeEventListener('click', onTap, { capture: true });
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onError);
    };
  }, [toGoogle, toVercel]);

  useReportWebVitals(onVital);

  return toVercel ? (
    <>
      <VercelAnalytics beforeSend={(e) => ({ ...e, url: cleanHref(e.url) })} />
      <SpeedInsights beforeSend={(e) => ({ ...e, url: cleanHref(e.url) })} />
    </>
  ) : null;
}
