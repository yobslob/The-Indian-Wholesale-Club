import Link from 'next/link';

import { isDemoStoreCached } from '@/features/catalog/data';
import { SearchField } from '@/features/search/search-field';
import { DemoBanner } from '@/features/shell/demo-banner';
import { ErrorMessage } from '@/features/shell/error-message';
import { SiteFooter } from '@/features/shell/site-footer';
import { SiteHeader } from '@/features/shell/site-header';
import { PictureBeside } from '@/features/visuals/picture-beside';

/**
 * 404 with the normal header and footer (D-093). Every unknown address lands here, outside the store layout, so it
 * draws the shell itself. Also what non-admins get for anything under /admin: the same page as any other 404 (D-006).
 */
export default async function NotFound(): Promise<React.JSX.Element> {
  const demo = await isDemoStoreCached().catch(() => false);
  return (
    <>
      <div className="site-top">
        {demo ? <DemoBanner /> : null}
        <SiteHeader />
      </div>
      <main id="main" className="store-main">
        <PictureBeside id="not-found">
        <ErrorMessage kind="not-found">
          <form action="/search" role="search" className="mb-5 flex max-w-[520px]">
            <label htmlFor="q" className="sr-only">
              Search the store
            </label>
            <SearchField defaultValue="" placeholder="Search bhujia, gongura, sarees" />
          </form>
          <p className="mb-7 flex flex-wrap gap-x-6">
            {[['/food', 'Food'], ['/clothing', 'Clothing'], ['/home-and-gifts', 'Home & gifts'], ['/states', 'States']].map(([href, label]) => (
              <Link key={href} href={href!} prefetch={false} className="text-link inline-flex min-h-11 items-center">
                {label}
              </Link>
            ))}
          </p>
        </ErrorMessage>
        </PictureBeside>
      </main>
      <SiteFooter />
    </>
  );
}
