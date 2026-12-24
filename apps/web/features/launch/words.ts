/**
 * D-240, "State by state": every word of a state's opening, in one place. Claude's drafts (D-019): the site shows them only
 * once an admin approves them (Admin → States → Launch). The next state: add its line to DRESS; without one it is dressed
 * in the plain words. Nothing here names a shop, a store or a city it ships from (D-003).
 */

interface Dress {
  /** The navbar ad's two short lines. */
  ad: readonly [string, string];
  /** Under the headline, before and from the opening. */
  soon: string;
  here: string;
  /** Which drawing the hero has (launch-art.tsx). */
  art: 'kites' | 'plain';
}

const DRESS: Record<string, Dress> = {
  gujarat: {
    ad: ['Kem cho,', 'America'],
    soon: 'The first of our 36 states to open. Khakhra, chevdo, chikki and the dishes they belong to.',
    here: 'The first of our 36 states is open. Start with the khakhra.',
    art: 'kites',
  },
};

const PLAIN: Dress = {
  ad: ['Next stop,', 'home'],
  soon: 'Its clothing, food and gifts are on their way.',
  here: 'Its clothing, food and gifts are open.',
  art: 'plain',
};

export const dressOf = (slug: string): Dress => DRESS[slug] ?? PLAIN;

export const LAUNCH = {
  soonLines: (name: string): readonly [string, string] => [`${name} is`, 'coming to America.'],
  hereLines: (name: string): readonly [string, string] => [`${name}`, 'is here.'],
  opens: (when: string): string => `Opens ${when}`,
  /** The hour has come and an admin has not pressed Open yet. */
  anyMoment: 'Opening any moment now.',
  open: 'Open now',
  shop: (name: string): string => `Shop ${name}`,
} as const;

export const SIGN_UP = {
  label: (name: string): string => `Tell me when ${name} opens`,
  button: 'Tell me',
  /** What a person agrees to; stored with their email. */
  consent: (name: string): string => `One email, the day ${name} opens. Nothing else, and you can take it back.`,
  done: (name: string): string => `Done. We will email you the day ${name} opens.`,
  notEmail: 'That does not look like an email address.',
  failed: 'That did not go through. Please try again in a minute.',
} as const;

export const CLOSED = {
  head: (name: string): string => `${name} is coming soon.`,
  body: 'We open one state at a time, so each gets a proper shelf.',
  meanwhile: 'From all of India, on sale now',
  soldOut: 'Sold out',
  piece: (name: string): string => `It comes back when ${name} opens.`,
} as const;

const EASTERN = { timeZone: 'America/New_York' } as const;
/** "Tue, Jan 26, 9:00 am ET": the hour as the founder says it, whatever the visitor's clock. */
export function openingTime(iso: string): string {
  const at = new Date(iso);
  const day = new Intl.DateTimeFormat('en-US', { ...EASTERN, weekday: 'short', month: 'short', day: 'numeric' }).format(at);
  const time = new Intl.DateTimeFormat('en-US', { ...EASTERN, hour: 'numeric', minute: '2-digit' })
    .format(at)
    .replace(/\s?([AP]M)$/, (_, m: string) => ` ${m.toLowerCase()}`);
  return `${day}, ${time} ET`;
}
/** "Jan 26", for a map or a stamp. */
export const openingDay = (iso: string): string =>
  new Intl.DateTimeFormat('en-US', { ...EASTERN, month: 'short', day: 'numeric' }).format(new Date(iso));

/** What is left until `iso`, or null once it has come. */
export function timeLeft(iso: string, now: number): { days: number; hours: number; minutes: number; seconds: number } | null {
  const s = Math.floor((Date.parse(iso) - now) / 1000);
  if (!(s > 0)) return null;
  return { days: Math.floor(s / 86_400), hours: Math.floor((s % 86_400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 };
}
