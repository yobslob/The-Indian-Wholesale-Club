-- A state's own page (D-247): the pieces its editorial names (apps/web/features/regions/stories), in the order asked, and the
-- kinds of goods the state itself has, so the page can lead to them. Only the state's own pieces: an all-India one is never
-- given as regional. A piece that left the shelf is simply missing, and the page closes up around it.
-- Size: none (a function). Egress: one small read per state page, cached with it (features/catalog/data.ts).

create or replace function public.store_state_shelf(p_region_slug text, p_slugs text[] default '{}')
 returns jsonb
 language sql
 stable security definer
 set search_path to 'public', 'pg_temp'
as $function$
  select jsonb_build_object(
    'picks', coalesce((
      select jsonb_agg(public._store_product_card(p.id) order by w.ord)
      from unnest((p_slugs)[1:40]) with ordinality w(slug, ord)
      join public.store_products p on p.slug = w.slug and p.region_slug = p_region_slug), '[]'::jsonb),
    'kinds', coalesce((
      select jsonb_agg(jsonb_build_object('product_type', k.product_type, 'slug', k.category_slug, 'name', k.category_name, 'count', k.n)
                       order by k.n desc, k.category_name)
      from (select product_type, category_slug, category_name, count(*) as n
            from public.store_products where region_slug = p_region_slug
            group by 1, 2, 3) k), '[]'::jsonb));
$function$;

revoke all on function public.store_state_shelf(text, text[]) from public;
grant execute on function public.store_state_shelf(text, text[]) to anon, authenticated, service_role;

notify pgrst, 'reload schema';
