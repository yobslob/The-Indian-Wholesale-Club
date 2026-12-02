-- D-216 (founder 2026-12-02): "remove the cheapest listing logic as many recipes have wrong items such as garlic naan
-- has chocos because it's name says "no-maida" ... Let's find items according to relevance and then select the cheapest
-- one in it." And a search on the shelf and in the store's search: the recipes carry their ingredients' words.
--
-- A line's pick, in place of "the cheapest listing whose name has every word":
--   1. the name has every word at the start of a word (as before: "dal" finds "Toor Dal", not "Sandalwood");
--   2. and does not say it is without it or only for it: "no maida", "non maida", "maida free", "sugarless" are out,
--      and for a one-word line "masala for paneer", "biscuits with maida" too;
--   3. the line's own shelf: the category holding most such listings, an ingredient's categories (spices, blends,
--      staples, pickles, tea) counting three times, so "besan" lands on Staples rather than besan laddoos, "sev" on
--      Snacks, "cardamom" on Whole Spices rather than cardamom tea;
--   4. on that shelf, the names most about it: the line's words are at least a third as much of the name as in the
--      best-fitting name (brand, pack and size words not counted);
--   5. the cheapest of those.
-- The admin's Match list ranks the same way. Pick again (admin_recipes_pick_again) runs it over every recipe, keeping a
-- line's piece when it is already one of the relevant ones (a hand-picked piece stays) and moving a main line with none
-- to the local shop.
-- Cost: no new table or index; store_recipes' cached read grows by about 70 bytes a recipe (its words; the page itself
-- does not carry them). The scoring scans the in-stock food listings once per batch, as before.

-- Every in-stock food listing for these words, each with whether it is one of the relevant ones (rules 1 – 4).
create function public._recipe_ranked(p_words text[])
returns table (words text, variant_id uuid, product_id uuid, price_cents integer, name text, relevant boolean)
language sql stable security definer set search_path = public, pg_temp as $$
  with wanted as materialized (
    select d.words, cardinality(regexp_split_to_array(d.words, ' ')) as n,
           array(select '% ' || w || '%' from regexp_split_to_table(d.words, ' ') w) as pats,
           -- "for" and "with" only for a one-word line: "masala for biryani" is a biryani masala
           ' (no|non|zero|without|less' || case when d.words !~ ' ' then '|for|with' else '' end || ') ('
             || replace(d.words, ' ', '|') || ')( |$)| (' || replace(d.words, ' ', '|') || ') ?(free|less)( |$)' as nots
    from (select distinct btrim(regexp_replace(lower(x), '[^a-z0-9]+', ' ', 'g')) as words
          from unnest(p_words) x) d
    where d.words <> ''),
  listings as materialized (
    select v.id as variant_id, p.id as product_id, coalesce(v.price_cents, p.price_cents) as price_cents, p.name,
           c.slug as cat, ' ' || btrim(regexp_replace(lower(p.name), '[^a-z0-9]+', ' ', 'g')) || ' ' as lwords
    from public.products p
    join public.product_variants v on v.product_id = p.id and v.is_active
    left join public.categories c on c.id = p.category_id
    where p.status = 'live' and p.product_type = 'food' and v.qty_listed - v.qty_reserved > 0
      and coalesce(v.price_cents, p.price_cents) is not null
      and (not p.is_placeholder or public.dev_preview())),
  found as (
    select w.words, l.variant_id, l.product_id, l.price_cents, l.name, l.cat,
           -- how much of the name the line's words are, brand words counted, numbers, sizes and pack words not
           w.n::numeric / greatest(w.n, (
             select count(*) from regexp_split_to_table(btrim(l.lwords), ' ') x
             where x !~ '^[0-9]' and x not in ('g', 'gm', 'gms', 'gram', 'grams', 'kg', 'kgs', 'ml', 'l', 'ltr',
               'litre', 'liter', 'pack', 'packs', 'pc', 'pcs', 'piece', 'pieces', 'x', 'of', 'and', 'the', 'in',
               'pouch', 'jar', 'box', 'bottle', 'combo', 'set'))) as fit
    from wanted w
    join listings l on l.lwords like all (w.pats) and l.lwords !~ w.nots),
  shelf as (
    select distinct on (s.words) s.words, s.cat
    from (select f.words, f.cat,
                 count(distinct f.product_id) * case when f.cat in ('whole-spices', 'ground-spices', 'masala-blends',
                   'rice-flours-and-staples', 'pickles-and-chutneys', 'tea-and-drinks') then 3 else 1 end as weight
          from found f group by f.words, f.cat) s
    order by s.words, s.weight desc, s.cat),
  best as (
    select f.words, max(f.fit) as fit
    from found f join shelf s on s.words = f.words and s.cat is not distinct from f.cat
    group by f.words)
  select f.words, f.variant_id, f.product_id, f.price_cents, f.name,
         (f.cat is not distinct from s.cat and f.fit * 3 >= b.fit) as relevant
  from found f
  join shelf s on s.words = f.words
  join best b on b.words = f.words;
$$;
revoke all on function public._recipe_ranked(text[]) from public, anon, authenticated;

-- An IWC line's piece is in stock on the store (the shared test of the functions below).
create function public._recipe_line_in_stock(p_variant uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (
    select 1 from public.product_variants v join public.products p on p.id = v.product_id
    where v.id = p_variant and v.is_active and p.status = 'live' and v.qty_listed - v.qty_reserved > 0);
$$;
revoke all on function public._recipe_line_in_stock(uuid) from public, anon, authenticated;

-- The pick (rule 5) for the IWC lines of these recipes: without p_again, only lines with no piece in stock; with it,
-- every line with words, keeping a piece that is one of the relevant ones. Then, with p_to_local, a main line still
-- without a piece in stock becomes a local line (its words kept), and with p_again a swap without one loses its piece
-- (it hides). Returns {picked, moved}.
create function public._recipe_pick(p_ids uuid[], p_to_local boolean, p_again boolean) returns integer[]
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_picked integer;
  v_moved integer := 0;
  v_cleared integer := 0;
begin
  create temporary table _lines on commit drop as
    select i.id, i.variant_id, btrim(regexp_replace(lower(i.match_words), '[^a-z0-9]+', ' ', 'g')) as words
    from public.recipe_ingredients i
    where i.recipe_id = any (p_ids) and i.source = 'iwc'
      and (p_again or not public._recipe_line_in_stock(i.variant_id));
  create temporary table _ranked on commit drop as
    select * from public._recipe_ranked(array(select distinct l.words from _lines l where l.words <> ''));

  with pick as (
    select distinct on (r.words) r.words, r.variant_id
    from _ranked r where r.relevant
    order by r.words, r.price_cents, r.name, r.variant_id)
  update public.recipe_ingredients i set variant_id = pick.variant_id, product_id = null
  from _lines l join pick on pick.words = l.words
  where i.id = l.id and i.variant_id is distinct from pick.variant_id
    and not (p_again and exists (
      select 1 from _ranked r where r.words = l.words and r.relevant and r.variant_id = l.variant_id));
  get diagnostics v_picked = row_count;

  if p_again then
    -- a piece that is no longer one of the relevant ones (or nothing is relevant now) goes
    update public.recipe_ingredients i set variant_id = null, product_id = null
    from _lines l
    where i.id = l.id and l.words <> '' and i.variant_id = l.variant_id and l.variant_id is not null
      and not exists (select 1 from _ranked r where r.words = l.words and r.relevant and r.variant_id = l.variant_id);
    get diagnostics v_cleared = row_count;
  end if;

  if p_to_local then
    update public.recipe_ingredients i set source = 'local', variant_id = null, product_id = null
    where i.recipe_id = any (p_ids) and i.source = 'iwc' and i.instead_of is null
      and not public._recipe_line_in_stock(i.variant_id);
    get diagnostics v_moved = row_count;
  end if;
  drop table _lines;
  drop table _ranked;
  return array[v_picked, v_moved];
end $$;
revoke all on function public._recipe_pick(uuid[], boolean, boolean) from public, anon, authenticated;

-- After an import (drafts only, at most 100 a call): each IWC line takes its pick; nothing moves to local yet.
create or replace function public.admin_recipes_fill_cheapest(p_ids uuid[]) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  if cardinality(p_ids) > 100 then
    raise exception 'too_many' using errcode = '22023', hint = 'At most 100 recipes a call (D-146).';
  end if;
  return (public._recipe_pick(
    array(select id from public.recipes where id = any (p_ids) and status = 'draft'), false, false))[1];
end $$;

-- Publish all, one batch, as in 20261201090000 with the relevant pick.
create or replace function public.admin_recipes_publish_all(p_after text default null, p_limit integer default 15)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_limit integer := least(greatest(coalesce(p_limit, 15), 1), 50);
  v_ids uuid[];
  v_last text;
  v_done integer[];
  r record;
  v_why text[];
  v_published text[] := '{}';
  v_blocked jsonb := '[]'::jsonb;
begin
  if not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  select array_agg(id order by slug), max(slug) into v_ids, v_last
  from (select id, slug from public.recipes
        where status = 'draft' and slug > coalesce(p_after, '')
        order by slug limit v_limit) b;
  if v_ids is null then
    return jsonb_build_object('published', '[]'::jsonb, 'blocked', '[]'::jsonb, 'lines_filled', 0,
                              'lines_local', 0, 'next', null);
  end if;
  v_done := public._recipe_pick(v_ids, true, false);
  for r in select id, slug from public.recipes where id = any (v_ids) order by slug loop
    v_why := array(select x from unnest(public._recipe_blockers(r.id)) x where x <> 'words_not_approved');
    if cardinality(v_why) = 0 then
      update public.recipes set content_status = 'approved', status = 'live' where id = r.id;
      v_published := v_published || r.slug;
    else
      v_blocked := v_blocked || jsonb_build_object('slug', r.slug, 'why', to_jsonb(v_why));
    end if;
  end loop;
  return jsonb_build_object(
    'published', to_jsonb(v_published), 'blocked', v_blocked, 'lines_filled', v_done[1], 'lines_local', v_done[2],
    'next', case when cardinality(v_ids) = v_limit then v_last end);
end $$;

drop function public._recipe_fill_cheapest(uuid[], boolean);

-- Pick again: every recipe that is not archived, p_limit at a time by slug (D-146: the page repeats it). Returns the
-- live recipes it changed (their pages refresh), how many lines took a new piece and how many went to the local shop.
create function public.admin_recipes_pick_again(p_after text default null, p_limit integer default 25)
returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_limit integer := least(greatest(coalesce(p_limit, 25), 1), 50);
  v_ids uuid[];
  v_last text;
  v_before jsonb;
  v_done integer[];
  v_changed text[];
begin
  if not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  select array_agg(id order by slug), max(slug) into v_ids, v_last
  from (select id, slug from public.recipes
        where status <> 'archived' and slug > coalesce(p_after, '')
        order by slug limit v_limit) b;
  if v_ids is null then
    return jsonb_build_object('changed', '[]'::jsonb, 'picked', 0, 'local', 0, 'next', null);
  end if;
  select jsonb_object_agg(i.id, jsonb_build_array(i.source, i.variant_id)) into v_before
  from public.recipe_ingredients i where i.recipe_id = any (v_ids);
  v_done := public._recipe_pick(v_ids, true, true);
  select coalesce(array_agg(distinct r.slug), '{}') into v_changed
  from public.recipe_ingredients i
  join public.recipes r on r.id = i.recipe_id and r.status = 'live'
  where i.recipe_id = any (v_ids)
    and v_before -> i.id::text is distinct from jsonb_build_array(i.source, i.variant_id);
  return jsonb_build_object(
    'changed', to_jsonb(v_changed), 'picked', v_done[1], 'local', v_done[2],
    'next', case when cardinality(v_ids) = v_limit then v_last end);
end $$;
revoke all on function public.admin_recipes_pick_again(text, integer) from public, anon;
grant execute on function public.admin_recipes_pick_again(text, integer) to authenticated;

-- The admin's Match list: the relevant pieces first, each group cheapest first.
create or replace function public.admin_recipe_matches(p_words text, p_limit integer default 5) returns table (
  product_id uuid, variant_id uuid, product_name text, variant_label text, price_cents integer, available integer)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then
    raise exception 'admin_only' using errcode = '42501';
  end if;
  return query
  select r.product_id, r.variant_id, r.name, v.label, r.price_cents, greatest(v.qty_listed - v.qty_reserved, 0)
  from public._recipe_ranked(array[coalesce(p_words, '')]) r
  join public.product_variants v on v.id = r.variant_id
  order by r.relevant desc, r.price_cents, r.name
  limit least(greatest(coalesce(p_limit, 5), 1), 20);
end $$;

-- The shelf's cards, as in 20261124090000, plus `words`: the dish's name, state and ingredients in lower case, each
-- word once, for the shelf's search and the store's search (never drawn on the page).
create or replace function public.store_recipes(p_kind text default null) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_agg(jsonb_build_object(
           'slug', r.slug, 'name', r.name, 'kind', r.kind, 'blurb', r.blurb, 'minutes', r.minutes,
           'soak_hours', r.soak_hours, 'serves', r.serves, 'effort', r.effort, 'photo_path', r.photo_path,
           'region_slug', g.slug, 'region_name', g.name, 'kit_cents', k.kit_cents, 'kit_count', k.kit_count,
           'words', (
             select string_agg(distinct w, ' ')
             from public.recipe_ingredients i
             cross join lateral regexp_split_to_table(btrim(regexp_replace(
               lower(i.label || ' ' || i.match_words || ' ' || coalesce(i.instead_of, '')), '[^a-z0-9]+', ' ', 'g')), ' ') w
             where i.recipe_id = r.id and length(w) > 1))
         order by r.sort, r.name), '[]'::jsonb)
  from public.recipes r
  left join public.regions g on g.id = r.region_id
  cross join lateral public._store_recipe_kit(r.id) k
  where r.status = 'live' and r.content_status = 'approved' and (not r.is_placeholder or public.dev_preview())
    and k.kit_count > 0 and (p_kind is null or r.kind = p_kind);
$$;

notify pgrst, 'reload schema';
