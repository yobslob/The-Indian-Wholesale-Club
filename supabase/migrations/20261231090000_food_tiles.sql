-- =============================================================================
-- D-259 (founder 2026-12-31): every food product stands cut out in the same place of its tile, on one colour. Only the
-- tile changes: the photos a customer opens on the product's page stay as they are.
--  - product_media.tile_path: the main photo's picture for tiles, a file of its own beside the photo,
--    `products/<id>/s/cut-<six letters>-<the photo's own name>`: its name tells the photo it was made from
--    (packages/shared media.ts), so Google and link previews keep the photo with nothing more to read.
--  - A photo that changes loses its tile picture (trigger): a tile never shows a product its page does not.
--  - store_products.primary_image_path, what every tile, list, search result and bag line shows, gives the tile picture
--    where there is one. store_media (the product's page) is untouched.
--  - worker_photo_tile_plan(after, limit): food's main photos with no tile picture yet.
--  - worker_photo_tile_set(path, tile): sets it, or takes it away (null), while the photo is still that one.
--  - worker_photo_stems_in_use: counts tile pictures as shown, or the photo store's audit would delete them.
-- Size: about 0.1 KB a food (0.7 MB in all). Photo store: about 75 KB a food (0.6 GB in all). Egress and page cache: none
-- (store pages pick up the change within their 5-minute refresh). Tests: food_tiles.test.sql.
-- =============================================================================

alter table public.product_media
  add column tile_path text
  constraint product_media_tile_path_check check (tile_path ~ '^products/[0-9a-f-]{36}/s/cut-[a-z0-9]{6}-[^/]+$');
comment on column public.product_media.tile_path is
  'D-259: the picture tiles show instead of this photo (food, cut out); null = the photo itself';

create function public._photo_loses_tile() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  new.tile_path := null;
  return new;
end $$;
create trigger photo_loses_tile before update of storage_path on public.product_media
  for each row when (old.storage_path is distinct from new.storage_path)
  execute function public._photo_loses_tile();

create or replace view public.store_products as
  select p.id, p.slug, p.name, p.product_type, p.region_id, r.slug as region_slug, r.name as region_name,
         p.category_id, c.slug as category_slug, c.name as category_name, p.summary, p.description, p.story, p.craft,
         p.attributes, p.price_cents, p.published_at,
         (select coalesce(m.tile_path, m.storage_path) from public.product_media m where m.product_id = p.id
           order by m.is_primary desc, m.sort_order limit 1) as primary_image_path,
         p.search, p.is_curated, p.is_us_stock, p.made_in = 'India' as made_in_india
  from public.products p
  left join public.regions r on r.id = p.region_id
  join public.categories c on c.id = p.category_id
  where p.status = 'live' and (not p.is_placeholder or public.dev_preview());

create function public.worker_photo_tile_plan(p_after uuid default null, p_limit integer default 50)
returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_worker() then
    raise exception 'worker_only' using errcode = '42501';
  end if;
  return jsonb_build_object('listings', coalesce((
    select jsonb_agg(jsonb_build_object(
             'product_id', x.id, 'name', x.name, 'category', x.category, 'wears', null,
             'photos', jsonb_build_array(jsonb_build_object('id', x.media_id, 'path', x.storage_path,
                                                            'alt', x.alt_text, 'main', true)))
           order by x.id)
      from (select p.id, p.name, c.slug as category, m.id as media_id, m.storage_path, m.alt_text
              from public.products p
              join public.categories c on c.id = p.category_id
              join public.product_media m on m.id = public._main_photo(p.id)
             where p.product_type = 'food' and not p.is_placeholder and p.status <> 'archived'
               and p.id > coalesce(p_after, '00000000-0000-0000-0000-000000000000'::uuid)
               and m.tile_path is null
               and m.storage_path ~ '/s/[^/]+\.(jpe?g|png|webp|avif)$'
             order by p.id
             limit least(greatest(p_limit, 1), 200)) x), '[]'::jsonb));
end $$;

create function public.worker_photo_tile_set(p_path text, p_tile text)
returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_product uuid := substring(p_path from '^products/([0-9a-f-]{36})/s/[^/]+$')::uuid;
begin
  if not public.is_worker() then
    raise exception 'worker_only' using errcode = '42501';
  end if;
  -- the tile picture is this photo's own: its folder, its name
  if v_product is null
     or p_tile is not null and regexp_replace(p_tile, '/s/cut-[a-z0-9]{6}-([^/]+)$', '/s/\1') is distinct from p_path
     or p_tile = p_path then
    raise exception 'bad_path' using errcode = '22023';
  end if;
  update public.product_media m set tile_path = p_tile
    from public.products p
   where m.product_id = v_product and m.storage_path = p_path
     and p.id = v_product and p.product_type = 'food'
     and m.id = public._main_photo(v_product);
  return found;
end $$;

revoke all on function public._photo_loses_tile() from public, anon, authenticated;
revoke all on function public.worker_photo_tile_plan(uuid, integer) from public, anon;
revoke all on function public.worker_photo_tile_set(text, text) from public, anon;
grant execute on function public.worker_photo_tile_plan(uuid, integer) to authenticated;
grant execute on function public.worker_photo_tile_set(text, text) to authenticated;

create or replace function public.worker_photo_stems_in_use(p_stems text[])
returns text[]
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_worker() then
    raise exception 'worker_only' using errcode = '42501';
  end if;
  if cardinality(p_stems) > 1000 then
    raise exception 'too_many' using errcode = '22023';
  end if;
  return coalesce((select array_agg(distinct s.stem)
                     from public.product_media m
                     cross join lateral (values (regexp_replace(m.storage_path, '\.[A-Za-z0-9]+$', '')),
                                                (regexp_replace(m.tile_path, '\.[A-Za-z0-9]+$', ''))) as s(stem)
                    where s.stem = any(p_stems)), '{}');
end $$;

-- the API reads the schema again at once
notify pgrst, 'reload schema';
