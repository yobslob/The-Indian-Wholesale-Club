/**
 * Supabase origin (hosted *.supabase.co or local http://127.0.0.1:54321) for
 * images, auth and the Content-Security-Policy.
 */
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL)
  : null;
// A NEXT_PUBLIC_ value ships to every browser: stop the build on anything but the plain project address, so a pasted
// database connection string (with its password) never reaches the page (found 2026-10-12).
if (
  supabaseUrl &&
  (!['http:', 'https:'].includes(supabaseUrl.protocol) || supabaseUrl.username || supabaseUrl.password || supabaseUrl.pathname !== '/')
) {
  throw new Error(
    'NEXT_PUBLIC_SUPABASE_URL must be the project address only, like https://<project-ref>.supabase.co ' +
      '(Supabase → Project Settings → Data API → Project URL), not the database connection string.',
  );
}
const supabaseOrigin = supabaseUrl ? supabaseUrl.origin : 'https://*.supabase.co';

/** The photo store's public address (lib/photo-store.ts), e.g. https://pub-<id>.r2.dev; null when not set up. */
const photoStorePublic = process.env.PHOTO_STORE_PUBLIC_URL ? process.env.PHOTO_STORE_PUBLIC_URL.replace(/\/+$/, '') : null;
// Read when the site is built (turbo.json passes it to the build): without it /media/s/ has no route and every stored
// photo is a 404 (production, 2026-10-21), so a production build stops instead.
if (process.env.VERCEL_ENV === 'production' && !photoStorePublic) {
  throw new Error('PHOTO_STORE_PUBLIC_URL is not set for this build (docs/ops.md §Photos; turbo.json build env)');
}

/**
 * D-140, the photo fix: photos come from the site's own address, so a page never names a storage host and needs no
 * second connection. `/media/s/<bucket>/<path>` is a stored photo's AVIF copy in the photo store (Cloudflare R2; no
 * charge for its traffic); `/media/<bucket>/<path>` a photo still in Supabase's storage (only the two public photo
 * buckets). Every photo path is new and never overwritten (PR-6), so the CDN may keep them a year (headers below).
 * `/media/jpeg/...` is a route (app/media/jpeg), not a rewrite.
 */
function mediaRewrites() {
  return [
    ...(photoStorePublic ? [{ source: '/media/s/:path*', destination: `${photoStorePublic}/:path*` }] : []),
    ...(supabaseUrl
      ? [
          {
            source: '/media/:bucket(product-media|review-media)/:path*',
            destination: `${supabaseUrl.origin}/storage/v1/object/public/:bucket/:path*`,
          },
        ]
      : []),
  ];
}

/**
 * /clothing, /food and /home-and-gifts with any of ?state=, ?category=, ?for= → /see-all/<type>/<state>/<category>/<for>
 * ("all" when absent; ?for= is women or men, D-140). The rules with the most filters come first; a filter that is not a
 * plain slug is left out, as the page always did (browseParams). R-6: no ?show=: an old link lands on the first page.
 */
function seeAllRewrites() {
  const filters = { state: '[a-z0-9-]{1,80}', category: '[a-z0-9-]{1,80}', for: 'women|men' };
  const keys = Object.keys(filters);
  const sets = [];
  for (let mask = 0; mask < 1 << keys.length; mask += 1) sets.push(keys.filter((_, i) => mask & (1 << i)));
  const base = sets
    .sort((a, b) => b.length - a.length)
    .map((used) => ({
      source: '/:type(clothing|food|home-and-gifts)',
      ...(used.length
        ? { has: used.map((k) => ({ type: 'query', key: k, value: `(?<${k}>${filters[k]})` })) }
        : {}),
      destination: `/see-all/:type/${keys.map((k) => (used.includes(k) ? `:${k}` : 'all')).join('/')}`,
    }));
  return [
    // D-247: ?page=2 and on is a page of its own, for a reader without JavaScript and a search engine; drawn when asked, not kept
    { source: '/:type(clothing|food|home-and-gifts)', has: [{ type: 'query', key: 'page', value: '[1-9]\\d{0,2}' }], destination: '/see-more/:type' },
    // D-247: a Food sub-category's own page, so its own pieces and guide are in it from the server (category~sub: a slug has no ~)
    {
      source: '/:type(food)',
      has: [
        { type: 'query', key: 'category', value: `(?<category>${filters.category})` },
        { type: 'query', key: 'sub', value: `(?<sub>${filters.category})` },
      ],
      missing: [
        { type: 'query', key: 'state' },
        { type: 'query', key: 'for' },
      ],
      destination: '/see-all/:type/all/:category~:sub/all',
    },
    ...base,
  ];
}

/**
 * D-187: the 7-day store's and the vendor pages' old addresses, permanent, with no page cache and no function. The first
 * rule that matches wins, so each more specific one comes first (tests/redirects.test.ts). The query goes along by
 * itself: /7-day-delivery/food?category=sweets → /food?category=sweets.
 */
function oldAddresses() {
  const type = ':type(food|home-and-gifts)';
  return [
    { source: '/7-day-delivery/search', destination: '/search', permanent: true },
    { source: `/7-day-delivery/${type}/all`, destination: '/:type', permanent: true },
    { source: `/7-day-delivery/${type}/:category`, destination: '/:type?category=:category', permanent: true },
    { source: `/7-day-delivery/${type}`, destination: '/:type', permanent: true },
    { source: '/7-day-delivery', destination: '/food', permanent: true },
    // D-235: a delivered piece is replaced, not returned
    { source: '/shipping-returns', destination: '/shipping', permanent: true },
    // D-239: stars are given on the order's own page
    { source: '/account/reviews/:path*', destination: '/account', permanent: true },
    { source: '/vendor/:path*', destination: '/', permanent: true },
  ];
}

/**
 * D-218: the two Home & gifts sections announced on 2026-12-02 have addresses of their own to share. Temporary (307),
 * so a browser keeps nothing should they become pages of their own; no page cache and no function either way.
 */
function shortAddresses() {
  return [
    { source: '/cookware', destination: '/home-and-gifts?category=thaali-and-serveware', permanent: false },
    { source: '/spiritual', destination: '/home-and-gifts?category=pooja-and-spiritual', permanent: false },
  ];
}

/**
 * D-223: short addresses for the social profiles and posts, each landing with its platform written in the link, so a tap
 * from a bio is counted as that platform and never as "direct": /ig is Home, /ig/food the Food page. No page cache and
 * no function. The same list as SHORT_LINKS (lib/platform.ts; tests/analytics.test.ts holds them together).
 */
function platformAddresses() {
  const platforms = { ig: 'instagram', tt: 'tiktok', fb: 'facebook', x: 'x', yt: 'youtube', wa: 'whatsapp', pin: 'pinterest' };
  return Object.entries(platforms).map(([short, name]) => ({
    source: `/${short}/:path*`,
    destination: `/:path*?utm_source=${name}&utm_medium=social`,
    permanent: false,
  }));
}

// React Fast Refresh needs eval in development only.
const devEval = process.env.NODE_ENV === 'production' ? '' : " 'unsafe-eval'";

const SECURITY_HEADERS = [
  {
    key: 'Strict-Transport-Security',
    value: 'max-age=63072000; includeSubDomains; preload',
  },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // D-233: another site's window can't reach into this one; popups (Stripe's bank and wallet windows) still can answer
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
  {
    key: 'Permissions-Policy',
    value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()',
  },
];

// No plugins (<object>/<embed>), no <base> pointing scripts elsewhere, and no framing by another site (the modern form
// of X-Frame-Options).
const LOCKED_DOWN = ["object-src 'none'", "base-uri 'self'", "frame-ancestors 'self'"];

// E-3: violations are reported to the site itself (app/api/csp-report): report-uri for Firefox and Safari, report-to
// (with the Reporting-Endpoints header below) for Chrome and Edge. A short summary goes to the logs; nothing is stored.
const REPORTING = ['report-uri /api/csp-report', 'report-to csp'];
const REPORTING_ENDPOINTS = { key: 'Reporting-Endpoints', value: 'csp="/api/csp-report"' };

/**
 * E-3: exactly what Stripe's Content Security Policy guide (docs.stripe.com/security/guide, read 2026-11-03) lists for
 * Stripe.js, which runs the Payment Element (cards, Apple Pay, Google Pay), the Express Checkout Element and 3-D Secure
 * (the guide adds nothing more for either), plus Link. Stripe.js: scripts and frames from js.stripe.com and *.js.stripe.com (frames on other origins for speed),
 * hooks.stripe.com frames for 3-D Secure and redirects, api.stripe.com for its calls. Link: link.com and *.link.com
 * frames, calls and images. maps.googleapis.com is listed only for the Address Element with one's own Maps key: not used.
 */
const STRIPE = {
  script: 'https://js.stripe.com https://*.js.stripe.com',
  frame: 'https://js.stripe.com https://*.js.stripe.com https://hooks.stripe.com https://link.com https://*.link.com',
  connect: 'https://api.stripe.com https://link.com https://*.link.com',
  img: 'https://*.link.com',
};

/**
 * D-228: Google Analytics, on only where its measurement ID is set (production). What Google's CSP guide lists for GA4
 * without its ads features. A wrong ID would record nothing without a word, so the build stops instead.
 */
const gaId = process.env.NEXT_PUBLIC_GA_ID;
if (gaId && !/^G-[A-Z0-9]+$/.test(gaId)) {
  throw new Error('NEXT_PUBLIC_GA_ID must be the GA4 measurement ID, like G-XXXXXXXXXX (not a GTM- container or the stream ID)');
}
const NO_ANALYTICS = { script: '', img: '', connect: '' };
const ANALYTICS = gaId
  ? {
      script: ' https://*.googletagmanager.com',
      img: ' https://*.google-analytics.com https://*.googletagmanager.com',
      connect: ' https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com',
    }
  : NO_ANALYTICS;

const supabaseWs = supabaseOrigin.replace(/^http/, 'ws');

/** The Content-Security-Policy of every page but the importer; `connectExtra`: what else it may connect to. */
const siteCsp = (connectExtra, analytics) =>
  [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${devEval} ${STRIPE.script}${analytics.script}`,
    `frame-src 'self' ${STRIPE.frame}`,
    "style-src 'self' 'unsafe-inline'",
    "font-src 'self' data:",
    `img-src 'self' data: blob: ${supabaseOrigin} ${STRIPE.img}${analytics.img}`,
    `connect-src 'self' ${supabaseOrigin}${connectExtra} ${STRIPE.connect}${analytics.connect}`,
    ...LOCKED_DOWN,
    ...REPORTING,
  ].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
  // No "X-Powered-By: Next.js" on every answer: it only tells a scanner what to try.
  poweredByHeader: false,
  transpilePackages: ['@repo/db', '@repo/shared'],
  // Lint and typecheck run once, before the build (check.mjs, CI); `next build` repeating
  // them cost time on every build (engineering.md P7). Never deploy without CI passing.
  eslint: { ignoreDuringBuilds: true },
  typescript: { ignoreBuildErrors: true },
  // Admin photo uploads (region photos, up to 8 MB) go through server actions; the default limit is 1 MB.
  experimental: {
    serverActions: { bodySizeLimit: '10mb' },
    // The build prerenders every state and See all page from the production database (PR-1). Fewer at once per worker
    // and a retry keep a busy moment of the database (statement timeout, 2026-10-18) from failing the whole deploy.
    staticGenerationMaxConcurrency: 1,
    staticGenerationRetryCount: 3,
  },
  // Room for a page's reads to wait out a busy database during the build (features/catalog/data.ts, 2026-11-04).
  staticPageGenerationTimeout: 240,
  // D-140: Vercel's image resizer is off. Its allowance (5,000 photos a month) ran out and photos answered 402
  // (2026-10-18). Every photo is served as fixed copies made when it is stored (lib/photo-copies.ts), straight from
  // Supabase's CDN; anything still drawn with next/image is served as it is, so the allowance can never run out again.
  images: { unoptimized: true },
  // The See all pages and their filters are served from one cached route (app/(store)/see-all), like the state pages,
  // instead of rendering on every request; the address in the browser stays /clothing?state=kerala (D-011, PR-1).
  async rewrites() {
    return { beforeFiles: [...mediaRewrites(), ...seeAllRewrites()] };
  },
  // D-110: Spices became Food; old links keep working.
  async redirects() {
    return [{ source: '/spices', destination: '/food', permanent: true }, ...oldAddresses(), ...shortAddresses(), ...platformAddresses()];
  },
  async headers() {
    return [
      {
        // D-140: photos from the site's own address, kept by Vercel's CDN for a year (mediaRewrites). Supabase's answers
        // set a cookie, which Vercel never caches (checked 2026-10-20); R2's public address sets none. Not the JPEG route,
        // which says itself what may be kept: this line kept its "not found" for a year too (D-231).
        source: '/media/:path((?!jpeg/).*)',
        headers: [
          { key: 'x-vercel-enable-rewrite-caching', value: '1' },
          { key: 'CDN-Cache-Control', value: 'max-age=31536000' },
        ],
      },
      {
        // Every page but the importer, whose preview shows the source site's photos before they are copied (D-110).
        // No websocket here: store pages open no live connection (§10 Y-3).
        source: '/((?!admin/import).*)',
        headers: [{ key: 'Content-Security-Policy', value: siteCsp('', ANALYTICS) }, REPORTING_ENDPOINTS, ...SECURITY_HEADERS],
      },
      {
        // Later rules win. Only the admin's live Today (features/admin/live-feed.tsx) may open the Supabase socket.
        source: '/admin/:path*',
        headers: [{ key: 'Content-Security-Policy', value: siteCsp(` ${supabaseWs}`, NO_ANALYTICS) }],
      },
      {
        source: '/admin/import',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              `script-src 'self' 'unsafe-inline'${devEval}`,
              "style-src 'self' 'unsafe-inline'",
              "font-src 'self' data:",
              `img-src 'self' data: blob: https: ${supabaseOrigin}`,
              `connect-src 'self' ${supabaseOrigin} ${supabaseWs}`,
              ...LOCKED_DOWN,
            ].join('; '),
          },
          ...SECURITY_HEADERS,
        ],
      },
      {
        // The emails' logo and fonts (D-094) load inside email apps, from another origin; they never change between
        // deploys of the same name, so a day of caching is safe.
        source: '/email/:file*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Cache-Control', value: 'public, max-age=86400' },
        ],
      },
      // D-2: a search's page is the same for everyone (search-url.ts gives each search one address; the page holds
      // nothing about the visitor), so Vercel's CDN keeps it 5 minutes. Browsers still get no-store (Next's own
      // Cache-Control); CDN-Cache-Control is for the CDN alone. Free: no page-cache (ISR) writes, and a repeat search
      // costs no function call or database read. The Try again address (?retry=1) and a search without words are never
      // kept, so a busy moment is never kept either once a person presses Try again.
      {
        source: '/search',
        has: [{ type: 'query', key: 'q' }],
        missing: [{ type: 'query', key: 'retry' }],
        headers: [{ key: 'CDN-Cache-Control', value: 'max-age=300, stale-while-revalidate=600' }],
      },
    ];
  },
};

module.exports = nextConfig;
