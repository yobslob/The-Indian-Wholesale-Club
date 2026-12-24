'use client';

import { useActionState, useState, useTransition } from 'react';

import { deskShipAction, deskStepAction } from '../actions/desk';
import { button, input, linkButton, secondaryButton } from '../styles';

import type { DeskOrder } from '@repo/db/admin';

type Piece = DeskOrder['pieces'][number];

function PieceRow({ piece, photo }: { piece: Piece; photo: string | null }): React.JSX.Element {
  const [busy, start] = useTransition();
  const [said, setSaid] = useState<string | null>(null);
  const go = (step: string): void => start(async () => setSaid(await deskStepAction(piece.pickup_id, step)));
  return (
    <li className="border-line flex flex-wrap items-center gap-3 border-t py-3">
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- a small stored copy, already at its size (D-140)
        <img src={photo} alt="" width={56} height={56} className="size-14 rounded-md object-cover" />
      ) : (
        <span className="bg-surface size-14 rounded-md" />
      )}
      <div className="min-w-0 flex-1 basis-48">
        <p className="m-0 text-[15px] font-semibold">
          {piece.quantity} × {piece.name}
        </p>
        <p className="text-ink-muted m-0 text-[13px]">
          {piece.label}
          {piece.item_url ? (
            <>
              {' · '}
              <a href={piece.item_url} target="_blank" rel="noreferrer" className="text-ink underline">
                Open in the shop
              </a>
            </>
          ) : null}
        </p>
        {piece.problem ? <p className="text-danger m-0 text-[13px]">Told the founder: {piece.problem}</p> : null}
        {said ? <p className="text-danger m-0 text-[13px]" role="alert">{said}</p> : null}
      </div>
      {piece.step === 'to_buy' ? (
        <span className="flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={() => go('bought')} className={button}>
            Bought
          </button>
          {piece.problem ? null : (
            <button type="button" disabled={busy} onClick={() => go('missing')} className={secondaryButton}>
              Not in the shop
            </button>
          )}
        </span>
      ) : piece.step === 'bought' ? (
        <span className="flex flex-wrap items-center gap-3">
          <button type="button" disabled={busy} onClick={() => go('packed')} className={button}>
            Packed
          </button>
          <button type="button" disabled={busy} onClick={() => go('to_buy')} className={`${linkButton} text-[13px]`}>
            Not bought after all
          </button>
        </span>
      ) : (
        <b className="text-positive text-[14px]">Packed</b>
      )}
    </li>
  );
}

/** One parcel: what to buy and pack, where it goes, and its tracking number (D-240). No price anywhere. */
export function DeskOrderCard({ order, photos, ordered, carrier, address }: { order: DeskOrder; photos: (string | null)[]; ordered: string; carrier: string; address: string[] }): React.JSX.Element {
  const [said, action, busy] = useActionState(deskShipAction.bind(null, order.shipment_id), null);
  const packed = order.pieces.length > 0 && order.pieces.every((p) => p.step === 'packed');
  return (
    <article className="border-line rounded-[14px] border bg-paper px-[18px] py-4" aria-label={`Parcel ${order.order_number}`}>
      <header className="mb-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 className="m-0 text-[16px] font-bold">{order.order_number}</h2>
        <span className="text-ink-muted text-[13px]">Ordered {ordered}</span>
        {order.food ? <span className="text-brand text-[13px] font-semibold">Food: buy within 2 hours, ship the next day</span> : null}
      </header>
      <ul>
        {order.pieces.map((p, i) => (
          <PieceRow key={p.pickup_id} piece={p} photo={photos[i] ?? null} />
        ))}
      </ul>
      <div className="border-line grid gap-4 border-t pt-4 sm:grid-cols-2">
        <address className="text-[14px] not-italic leading-[1.5]">
          {address.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </address>
        <form action={action} className="space-y-2">
          <label className="grid gap-1 text-[13px] font-medium">
            {carrier} tracking number
            <input name="tracking" required minLength={4} maxLength={60} autoComplete="off" disabled={!packed} className={input} />
          </label>
          <button type="submit" disabled={busy || !packed} className={button}>
            Shipped
          </button>
          {packed ? null : <p className="text-ink-muted m-0 text-[13px]">Open once every piece is packed.</p>}
          {said ? <p className="text-danger m-0 text-[13px]" role="alert">{said}</p> : null}
        </form>
      </div>
    </article>
  );
}
