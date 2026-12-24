import { DELIVERY_AREA, MARKET_SCRIPT } from '@repo/shared/domain';

import { siteUrl } from '@/lib/env';
import { SHARE_IMAGE, SITE_NAME } from '@/lib/site';

import { fontVariables } from './fonts';
import './globals.css';

import type { Metadata, Viewport } from 'next';

export const metadata: Metadata = {
  title: { default: SITE_NAME, template: `%s · ${SITE_NAME}` },
  // TODO(founder): approve the site description (storefront.md voice). Draft, D-019.
  description: `Clothing, food and gifts from every state of India, delivered to ${DELIVERY_AREA}.`,
  // E-2a: every canonical, og:url and og:image a page gives as a path is made absolute on the domain (siteUrl()).
  metadataBase: new URL(siteUrl()),
  // D-233: a shared link always has a picture: the logo, unless the page gives its own (a piece, a recipe)
  openGraph: { siteName: SITE_NAME, type: 'website', locale: 'en_US', images: [SHARE_IMAGE] },
  twitter: { card: 'summary_large_image', images: [SHARE_IMAGE.url] },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

/** Fonts: the founder's set (storefront.md §Direction), self-hosted with next/font (app/fonts.ts). */
export default function RootLayout({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <html lang="en" className={fontVariables} suppressHydrationWarning>
      <head>
        {/* D-197: the visitor's currency, before the first paint (no request, no permission) */}
        <script dangerouslySetInnerHTML={{ __html: MARKET_SCRIPT }} />
      </head>
      <body className="bg-canvas text-ink font-body min-h-screen antialiased">{children}</body>
    </html>
  );
}
