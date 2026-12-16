import { cleanHref, isPrivatePath, safeReferrer } from '@/lib/analytics';
import { withPlatform } from '@/lib/platform';

import type { Tracked } from './track';

type Tag = (...call: unknown[]) => void;
interface View {
  path: string;
  href: string;
  title: string | null;
}

/** Google's history listener waits a fixed second after the address changes (measured 2026-12-15); this outlasts it. */
const GOOGLE_DONE_MS = 1500;
/** Next writes a page's title a moment after its address. */
const TITLE_MS = 400;

// These outlive the component: the tag stays loaded while the customer moves between pages.
let loading: Promise<Tag> | null = null;
let tag: Tag | null = null;
/** The page being measured; on any other address Google's off switch is on. */
let open: string | null = null;
/** The last address counted, sent as the next one's referrer. */
let counted: string | null = null;
const views: View[] = [];
const events: Tracked[] = [];

const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

/** The page has loaded and the browser has a free moment (Safari has no requestIdleCallback). */
async function quiet(): Promise<void> {
  if (document.readyState !== 'complete') await new Promise((done) => window.addEventListener('load', done, { once: true }));
  if ('requestIdleCallback' in window) await new Promise((done) => requestIdleCallback(done, { timeout: 4000 }));
  else await wait(1500);
}

function load(id: string): Promise<Tag> {
  const queue: unknown[] = ((window as { dataLayer?: unknown[] }).dataLayer ??= []);
  // Google reads each call's `arguments` object and ignores a plain array.
  function gtag(..._call: unknown[]): void {
    // eslint-disable-next-line prefer-rest-params
    queue.push(arguments);
  }
  // Google's off switch, which it reads at each event.
  Object.defineProperty(window, `ga-disable-${id}`, {
    get: () => location.pathname !== open || isPrivatePath(location.pathname),
  });
  // Counting visits only: nothing for ads.
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'granted',
  });
  gtag('js', new Date());
  // Google ignores this line while the account's tag is set to configure itself; the off switch covers both.
  gtag('config', id, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
  return new Promise((done) => {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
    script.onload = () => done(gtag);
    document.head.append(script);
  });
}

const landing = (): string => withPlatform(cleanHref(location.href), document.referrer, navigator.userAgent);

/** Every page opened since the last send, then what happened on them, oldest first. */
function flush(send: (name: string, params: Record<string, unknown>) => void): void {
  for (const v of views.splice(0)) {
    const page_referrer = counted ?? safeReferrer(document.referrer, location.origin);
    send('page_view', { page_location: v.href, page_referrer, ...(v.title ? { page_title: v.title } : {}) });
    counted = v.href;
  }
  for (const e of events.splice(0)) send(e.name, { page_location: cleanHref(e.href), ...e.params });
}

/** On a page that may be measured: through Google's tag, once its own listener has finished with the page before. */
function throughTag(): void {
  if (!tag || open !== location.pathname) return;
  const gtag = tag;
  flush((name, params) => {
    // `set` as well: a scroll or click on this page must not carry a private page's address either.
    if (name === 'page_view') gtag('set', { page_referrer: params.page_referrer });
    gtag('event', name, params);
  });
}

/**
 * On a private page: through our own server (app/api/measure), which adds the visitor and visit numbers from Google's
 * cookies. Without those cookies the tag never ran for this visitor, so what waits stays here for the next open page.
 */
function throughServer(): void {
  if (!/(^|;\s*)_ga=/.test(document.cookie)) return;
  const batch: { name: string; params: Record<string, unknown> }[] = [];
  flush((name, params) => batch.push({ name, params }));
  if (batch.length === 0) return;
  void fetch('/api/measure', {
    method: 'POST',
    keepalive: true,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ events: batch.slice(-20) }),
  }).catch(() => undefined);
}

/**
 * A page opened. Pages are counted here, not by Google's own listener, which sends the page before as the referrer:
 * after an order or Stripe's return, a private address. A page left before the tag was ready still counts, so the link a
 * visitor came by is never lost. A new ?query on the same page (a filter) is counted by Google's listener.
 */
export function pageOpened(id: string): () => void {
  const path = location.pathname;
  const last = views.at(-1);
  // the same page again before it was sent is one view (React mounts twice in development)
  const view: View = last?.path === path ? last : { path, href: counted || last ? cleanHref(location.href) : landing(), title: null };
  if (view !== last) views.push(view);
  let here = true;
  const titled = setTimeout(() => (view.title = document.title), TITLE_MS);
  void (async () => {
    if (isPrivatePath(path)) {
      await wait(TITLE_MS + 50);
      if (here) throughServer();
      return;
    }
    if (!loading) await quiet();
    if (!here) return;
    tag = await (loading ??= load(id));
    // Until `open` is this page, Google's own count of it is dropped; the second wait lets what its timer queued run.
    await wait(GOOGLE_DONE_MS);
    await wait(100);
    if (!here) return;
    open = path;
    throughTag();
  })();
  return () => {
    here = false;
    clearTimeout(titled);
  };
}

export function happened(event: Tracked): void {
  events.push(event);
  if (isPrivatePath(location.pathname)) throughServer();
  else throughTag();
}
