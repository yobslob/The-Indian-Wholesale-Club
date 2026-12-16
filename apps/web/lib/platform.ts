import { scrub } from './analytics';

/** D-223: which platform a visit came from. Pure; tests/analytics.test.ts. */

/** Sites by their host name; the more specific first (gemini.google.com before google). */
const HOSTS: [RegExp, string][] = [
  [/(^|\.)instagram\.com$/, 'instagram'],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$/, 'facebook'],
  [/(^|\.)threads\.(net|com)$/, 'threads'],
  [/(^|\.)tiktok\.com$/, 'tiktok'],
  [/^(t\.co|(.*\.)?(x|twitter)\.com)$/, 'x'],
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'youtube'],
  [/(^|\.)(pinterest\.[a-z.]+|pin\.it)$/, 'pinterest'],
  [/(^|\.)(reddit\.com|redd\.it)$/, 'reddit'],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, 'whatsapp'],
  [/(^|\.)(t\.me|telegram\.org)$/, 'telegram'],
  [/(^|\.)(linkedin\.com|lnkd\.in)$/, 'linkedin'],
  [/(^|\.)snapchat\.com$/, 'snapchat'],
  [/(^|\.)(chatgpt\.com|openai\.com)$/, 'chatgpt'],
  [/(^|\.)perplexity\.ai$/, 'perplexity'],
  [/^gemini\.google\.com$/, 'gemini'],
  [/^copilot\.microsoft\.com$/, 'copilot'],
  [/(^|\.)claude\.ai$/, 'claude'],
  [/^(mail\.google\.com|com\.google\.android\.gm)$/, 'gmail'],
  [/(^|\.)google\.[a-z.]+$/, 'google'],
  [/(^|\.)bing\.com$/, 'bing'],
  [/(^|\.)duckduckgo\.com$/, 'duckduckgo'],
  [/(^|\.)yahoo\.com$/, 'yahoo'],
];

/** The apps' own browsers, which often name no page they came from: only the browser's name says it. */
const APPS: [RegExp, string][] = [
  [/Instagram/i, 'instagram'],
  [/FBAN|FBAV|FB_IAB/, 'facebook'],
  [/Barcelona/, 'threads'],
  [/musical_ly|BytedanceWebview|TikTok/i, 'tiktok'],
  [/Twitter/i, 'x'],
  [/Pinterest/i, 'pinterest'],
  [/Snapchat/i, 'snapchat'],
  [/LinkedInApp/i, 'linkedin'],
];

const hostName = (host: string): string | undefined => HOSTS.find(([re]) => re.test(host))?.[1];
const appName = (userAgent: string): string | undefined => APPS.find(([re]) => re.test(userAgent))?.[1];

/** The link's own utm_source, else the site before, else the app it opened in, else "direct". */
export function platformOf(href: string, referrer: string, userAgent: string): string {
  const url = new URL(href);
  const named = url.searchParams.get('utm_source')?.toLowerCase();
  if (named) return hostName(named) ?? scrub(named, 40);
  let host = '';
  try {
    host = referrer ? new URL(referrer).hostname : '';
  } catch {
    // an address the browser could not write: as if there were none
  }
  if (host && host !== url.hostname) return hostName(host) ?? host;
  return appName(userAgent) ?? 'direct';
}

/** A first page opened inside a social app that named no source: the app is written into the address Google reads. */
export function withPlatform(href: string, referrer: string, userAgent: string): string {
  const url = new URL(href);
  const app = appName(userAgent);
  if (referrer || !app || url.searchParams.has('utm_source') || url.searchParams.has('gclid')) return href;
  url.searchParams.set('utm_source', app);
  url.searchParams.set('utm_medium', 'social');
  return url.href;
}

/**
 * Short addresses for the social profiles and posts: /ig, or /ig/food for a page inside. Each lands with its platform
 * written in the link, so a tap from a bio is never "direct". next.config.js keeps the same list (it can't import this).
 */
export const SHORT_LINKS = {
  ig: 'instagram',
  tt: 'tiktok',
  fb: 'facebook',
  x: 'x',
  yt: 'youtube',
  wa: 'whatsapp',
  pin: 'pinterest',
} as const;
