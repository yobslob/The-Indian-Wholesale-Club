import Link from 'next/link';

import { displayTitle, PRODUCT_TYPE_LABEL, PRODUCT_TYPE_PATH } from '@repo/shared/domain';

import { StorePhoto } from '@/features/catalog/store-photo';
import { PlainPage } from '@/features/shell/header-lights';
import { mediaUrl } from '@/lib/site';

import { StateSignUp } from './sign-up';
import { CLOSED } from './words';

import type { WaitingPiece } from '@repo/db/store';

/**
 * D-240 (founder: "Sold out unless it is in the global feed"): a piece put away with its state. Its address keeps working for
 * whoever has the link, and says Sold out, with the state's sign-up when the listing names a state. No price, nothing to buy.
 */
export function WaitingPieceView({ piece }: { piece: WaitingPiece }): React.JSX.Element {
  const name = displayTitle(piece.name);
  const type = PRODUCT_TYPE_LABEL[piece.product_type];
  return (
    <>
      <PlainPage />
      <div className="grid items-start gap-[var(--gap)] md:grid-cols-2">
        <div className="bg-surface relative aspect-[4/5] max-h-[70svh] w-full overflow-hidden rounded-lg">
          {piece.image_path ? (
            <StorePhoto
              src={mediaUrl(piece.image_path)}
              alt={name}
              priority
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-contain"
            />
          ) : null}
        </div>
        <div className="bg-surface space-y-6 rounded-lg p-[clamp(22px,2.6vw,44px)]">
          <div>
            <h1 className="font-display text-[clamp(30px,2.5vw,36px)] leading-[1.08] tracking-[-0.01em]">
              {name}
            </h1>
            <p className="font-ui mb-0 mt-3 text-[17px] font-semibold">{CLOSED.soldOut}</p>
            {piece.state ? (
              <p className="text-ink-muted mb-0 mt-1">{CLOSED.piece(piece.state.name)}</p>
            ) : null}
          </div>
          {piece.state ? <StateSignUp state={piece.state.slug} name={piece.state.name} /> : null}
          <Link
            href={PRODUCT_TYPE_PATH[piece.product_type]}
            className="font-ui inline-flex min-h-11 items-center text-[15px] underline underline-offset-[3px]"
          >
            See all {type}
          </Link>
        </div>
      </div>
    </>
  );
}
