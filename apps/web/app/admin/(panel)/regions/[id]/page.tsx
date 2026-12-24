import Link from 'next/link';
import { notFound } from 'next/navigation';

import { countPastCustomers, getPlaceOfState, getRegionAdmin, getWaitlistCounts, listKeptBack, listRegionPhotos } from '@repo/db/admin';

import {
  approveRegionAction,
  removeAlbumPhotoAction,
  updateRegionAction,
  uploadAlbumPhotoAction,
  uploadRegionImageAction,
} from '@/features/admin/actions/regions';
import { requireAdminPage } from '@/features/admin/guard';
import { EmailOpening } from '@/features/admin/states/email-opening';
import { PlaceForm, StaffList } from '@/features/admin/states/forms';
import { button, Field, input, linkButton, PageHead } from '@/features/admin/ui';
import { StorePhoto } from '@/features/catalog/store-photo';
import { mediaUrl } from '@/lib/site';

type Params = Promise<{ id: string }>;

const SCRIPT_LABELS: Record<string, string> = {
  Deva: 'Devanagari (Hindi, Marathi, Rajasthani…)',
  Beng: 'Bengali–Assamese',
  Guru: 'Gurmukhi (Punjabi)',
  Gujr: 'Gujarati',
  Orya: 'Odia',
  Taml: 'Tamil',
  Telu: 'Telugu',
  Knda: 'Kannada',
  Mlym: 'Malayalam',
  Latn: 'Latin letters only',
};

/** Edit a region's customer-facing content. Saving text marks it draft again until approved (D-019). */
export default async function RegionEditPage({
  params,
}: {
  params: Params;
}): Promise<React.JSX.Element> {
  const { client } = await requireAdminPage();
  const { id } = await params;
  const region = await getRegionAdmin(client, id);
  if (!region) notFound();
  const [album, place, signUps, kept, customers] = await Promise.all([
    listRegionPhotos(client, region.id),
    getPlaceOfState(client, region.id),
    getWaitlistCounts(client),
    listKeptBack(client, region.id),
    countPastCustomers(client),
  ]);
  const asked = signUps[region.id] ?? { waiting: 0, told: 0 };

  return (
    <div className="space-y-6">
      <PageHead back={{ href: '/admin/regions', label: 'States' }} title={region.name} />
      <p>
        Content: <strong>{region.content_status}</strong>
        {region.greeting_script ? ` · script ${region.greeting_script}` : ''}
        {' · '}
        {region.closed_at ? 'closed: its pieces wait for its opening' : region.is_live ? 'open' : 'coming soon, still selling'}
      </p>

      {kept.length > 0 ? (
        <section className="border-line max-w-2xl space-y-3 rounded-[14px] border bg-paper px-[18px] py-4">
          <h2 className="font-heading text-[15px] font-semibold">Did not come back when it opened ({kept.length}{kept.length === 100 ? '+' : ''})</h2>
          <p className="text-ink-muted text-sm">Fix what is wrong on its page and set it live; it goes on sale at once when the state is open.</p>
          <ul className="space-y-2 text-[13px]">
            {kept.map((k) => (
              <li key={k.product_id ?? k.recipe_id}>
                <Link href={k.product_id ? `/admin/catalog/${k.product_id}` : `/admin/recipes/${k.recipe_id}`} className="font-semibold underline">
                  {k.name}
                </Link>
                <span className="text-ink-muted block">{k.why}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="border-line max-w-2xl space-y-3 rounded-[14px] border bg-paper px-[18px] py-4">
        <h2 className="font-heading text-[15px] font-semibold">Who asked to hear of its opening</h2>
        <p className="text-ink-muted text-sm">
          {asked.waiting} waiting{asked.told ? `, ${asked.told} told` : ''}. The email says {region.name} is open, once; it can go only when it is.
        </p>
        {region.is_live ? <EmailOpening stateId={region.id} name={region.name} waiting={asked.waiting} customers={customers} told={region.customers_told_at !== null} /> : null}
      </section>

      <section className="border-line max-w-2xl space-y-4 rounded-[14px] border bg-paper px-[18px] py-4">
        <h2 className="font-heading text-[15px] font-semibold">Its own store in India</h2>
        <p className="text-ink-muted text-sm">
          Buys, packs and ships the pieces brought in for it, straight to the customer. Customers never see it. While {region.name} is
          closed, those pieces wait too. Its people sign in with a confirmed email at /admin/desk and see only their own orders.
        </p>
        <PlaceForm stateId={region.id} place={place} />
        {place ? <StaffList stateId={region.id} place={place} /> : null}
      </section>

      <section className="border-line max-w-2xl space-y-3 rounded-[14px] border bg-paper px-[18px] py-4">
        <h2 className="font-heading text-[15px] font-semibold">Main photo</h2>
        <p className="text-ink-muted text-sm">
          Shown on the region page and on its stamp on the home page. JPEG, PNG, WebP or AVIF, up to 8 MB; portrait works best.
        </p>
        {region.hero_image_path ? (
          <div className="bg-surface relative aspect-[4/5] w-40 overflow-hidden rounded-md">
            <StorePhoto src={mediaUrl(region.hero_image_path)} alt={`${region.name}: current photo`} sizes="160px" className="object-cover" />
          </div>
        ) : (
          <p className="text-sm">No photo yet.</p>
        )}
        <form action={uploadRegionImageAction.bind(null, region.id)} className="flex flex-wrap items-center gap-3">
          <input type="file" name="image" accept="image/jpeg,image/png,image/webp,image/avif" required aria-label="Photo file" />
          <button type="submit" className={button}>
            {region.hero_image_path ? 'Replace photo' : 'Upload photo'}
          </button>
        </form>
      </section>

      <section className="border-line max-w-2xl space-y-3 rounded-[14px] border bg-paper px-[18px] py-4">
        <h2 className="font-heading text-[15px] font-semibold">Album ({album.length})</h2>
        <p className="text-ink-muted text-sm">
          More photos of {region.name}: the region page shows them as a slow sideways mosaic once there are three or more.
          Landscape and portrait both work; 1,600 px wide or more looks sharp. Each photo needs a line describing it.
        </p>
        {album.length > 0 ? (
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
            {album.map((photo) => (
              <li key={photo.id} className="space-y-1.5">
                <div className="bg-surface relative aspect-square overflow-hidden rounded-md">
                  <StorePhoto src={mediaUrl(photo.storage_path)} alt={photo.alt_text} sizes="160px" className="object-cover" />
                </div>
                <p className="text-ink-muted line-clamp-2 text-xs">{photo.alt_text}</p>
                <form action={removeAlbumPhotoAction.bind(null, region.id, photo.id)}>
                  <button type="submit" className={`${linkButton} text-sm`}>
                    Remove
                  </button>
                </form>
              </li>
            ))}
          </ul>
        ) : null}
        <form action={uploadAlbumPhotoAction.bind(null, region.id)} className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <input type="file" name="image" accept="image/jpeg,image/png,image/webp,image/avif" required aria-label="Album photo file" />
          <span />
          <Field label="What the photo shows (alt text)">
            <input name="alt" required maxLength={300} className={input} placeholder="Women dancing Giddha at a village fair" />
          </Field>
          <button type="submit" className={`${button} self-end`}>
            Add to album
          </button>
        </form>
      </section>

      <form action={updateRegionAction.bind(null, region.id)} className="grid max-w-2xl gap-3">
        <Field label="Greeting (native script)">
          <input name="greetingNative" defaultValue={region.greeting_native ?? ''} className={input} />
        </Field>
        <Field label="Script of the greeting (sets its font on the region page)">
          <select name="greetingScript" defaultValue={region.greeting_script ?? ''} className={input}>
            <option value="">None</option>
            {Object.entries(SCRIPT_LABELS).map(([code, label]) => (
              <option key={code} value={code}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Greeting (Latin letters)">
          <input name="greetingLatin" defaultValue={region.greeting_latin ?? ''} className={input} />
        </Field>
        <Field label="Meaning">
          <input name="greetingMeaning" defaultValue={region.greeting_meaning ?? ''} className={input} />
        </Field>
        <Field label="Tagline">
          <input name="tagline" defaultValue={region.tagline ?? ''} className={input} />
        </Field>
        <Field label="Story">
          <textarea name="story" rows={6} defaultValue={region.story ?? ''} className={input} />
        </Field>
        <Field label="Accent colour (#RRGGBB, dark enough for text: at least 4.5 : 1 on the page backgrounds)">
          <input name="accentColor" defaultValue={region.accent_color ?? ''} className={input} />
        </Field>
        {region.closed_at ? null : (
          <label className="flex items-center gap-2">
            <input type="checkbox" name="isLive" defaultChecked={region.is_live} /> Live (products can
            be browsed)
          </label>
        )}
        <button type="submit" className={button}>
          Save (needs approval again)
        </button>
      </form>
      {region.content_status === 'draft' ? (
        <form action={approveRegionAction.bind(null, region.id)}>
          <button type="submit" className={button}>
            Approve for customers
          </button>
        </form>
      ) : null}
    </div>
  );
}
