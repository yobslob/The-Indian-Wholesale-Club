/**
 * Environment access in one place (docs/ops.md lists every variable).
 * NEXT_PUBLIC_* values are inlined into client bundles at build time, so they
 * must be read with literal `process.env.NAME` expressions.
 */
function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`Missing environment variable ${name} (see apps/web/.env.example)`);
  return value;
}

export function supabaseUrl(): string {
  return required('NEXT_PUBLIC_SUPABASE_URL', process.env.NEXT_PUBLIC_SUPABASE_URL);
}

export function supabaseAnonKey(): string {
  return required('NEXT_PUBLIC_SUPABASE_ANON_KEY', process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function siteUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  );
}

/**
 * E-1: the old addresses whose pages move to the domain (comma separated host names, e.g. the old and the new
 * account's `*.vercel.app` production names). Read by the middleware at run time. The production deployment's own
 * vercel.app names move without being listed (D-233, legacy-move.ts); this is for any other old address.
 */
export function legacyHostsValue(): string | undefined {
  return process.env.LEGACY_HOSTS;
}

/** Vercel's own word for where this runs: production, preview or development; unset anywhere else. */
export function vercelEnv(): string | undefined {
  return process.env.VERCEL_ENV;
}

/** Google Analytics' measurement ID (D-228); null when not set: no tag at all. next.config.js checks its form. */
export function analyticsId(): string | null {
  return process.env.NEXT_PUBLIC_GA_ID || null;
}

/** Google Analytics' Measurement Protocol key (D-223, server only); null: our server tells Google nothing. */
export function analyticsSecret(): string | null {
  return process.env.GA_API_SECRET || null;
}

/** What the layouts give the metrics (features/shell/analytics.tsx). Both off unless set: local visits are never counted. */
export const metrics = (): { google: string | null; vercel: boolean } => ({
  google: analyticsId(),
  vercel: process.env.NEXT_PUBLIC_VERCEL_ANALYTICS === 'on',
});

/** Support address shown to customers (D-215: the domain and its mailboxes are live). */
export function supportEmail(): string | null {
  return process.env.NEXT_PUBLIC_CONTACT_EMAIL || null;
}
