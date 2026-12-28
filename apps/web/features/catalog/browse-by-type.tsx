import { type ProductType } from '@repo/shared/domain';

import { PAGE, toBrowseFilter, type BrowseQuery } from './browse-query';
import { BrowseView } from './browse-view';
import { browseCached } from './data';
import { guideKey, loadGuide } from './guides';
import { TypeToggle } from './type-toggle';

/**
 * /clothing, /food and /home-and-gifts (D-106), the "See all" pages behind every row (D-062): every live product of
 * one type, newest first. The page is built once per state, category and Show more (cached, PR-1) from one
 * store_browse() read: the cards drawn, the total and the filter counts. D-136: the filters (category, state, price,
 * size, sort) sit in a panel on the left and change only the cards (browse-view.tsx), as does Show more.
 */
export async function BrowseByType({
  productType,
  title,
  emptyText,
  query,
  pageNumber = 1,
}: {
  productType: ProductType;
  title: string;
  emptyText: string;
  query: BrowseQuery;
  /** ?page=, from 2 on: the list's next 24, as a page of its own. */
  pageNumber?: number;
}): Promise<React.JSX.Element> {
  const start = (pageNumber - 1) * PAGE;
  const [page, guide] = await Promise.all([
    browseCached(toBrowseFilter(productType, query, start, PAGE)),
    // the guide belongs to the list's first page; the others would only repeat it
    productType === 'food' && start === 0 ? loadGuide(guideKey(query)) : null,
  ]);

  return (
    <div>
      <TypeToggle current={productType} state={query.state} />
      {page.all_total === 0 ? (
        <>
          <h1 className="page-title">{title}</h1>
          <p className="text-ink-muted">{emptyText}</p>
        </>
      ) : (
        <BrowseView
          productType={productType}
          title={title}
          initialQuery={query}
          initial={page}
          guide={guide}
          start={start}
        />
      )}
    </div>
  );
}
