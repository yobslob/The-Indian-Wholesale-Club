-- D-227 (founder 2026-12-16, "Yes, only those"): Blinkit's products are imported for the ingredients the store has few
-- or no listings for. Publish all and Pick again had moved such lines to the local shop, and nothing moved them back, so
-- an import could never reach their recipes. Pick again now tries them too: a local line that still has its match words
-- (only a moved line has them; a drafted local line has none) takes a relevant piece when there is one, else stays
-- local. `local` counts only the lines that left the kit in this run.
-- "cornflour" never matched the shops' "Corn Flour" (80 drafted recipes): its words become "corn flour".
-- Cost: no new table, index or read; Pick again is the admin's button, a batch at a time (D-146).

create or replace function public.admin_recipes_pick_again(p_after text default null, p_limit integer default 25)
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
  -- a line once moved to the local shop kept its words: it takes a piece when the store has one now, else goes back
  update public.recipe_ingredients i set source = 'iwc'
  where i.recipe_id = any (v_ids) and i.source = 'local' and i.match_words ~ '[A-Za-z0-9]';
  v_done := public._recipe_pick(v_ids, true, true);
  select coalesce(array_agg(distinct r.slug), '{}') into v_changed
  from public.recipe_ingredients i
  join public.recipes r on r.id = i.recipe_id and r.status = 'live'
  where i.recipe_id = any (v_ids)
    and v_before -> i.id::text is distinct from jsonb_build_array(i.source, i.variant_id);
  return jsonb_build_object(
    'changed', to_jsonb(v_changed), 'picked', v_done[1],
    'local', (select count(*) from public.recipe_ingredients i
              where i.recipe_id = any (v_ids) and i.source = 'local' and v_before -> i.id::text ->> 0 = 'iwc'),
    'next', case when cardinality(v_ids) = v_limit then v_last end);
end $$;

update public.recipe_ingredients set match_words = 'corn flour' where lower(btrim(match_words)) = 'cornflour';

notify pgrst, 'reload schema';
