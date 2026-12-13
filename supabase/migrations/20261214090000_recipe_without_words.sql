-- 2026-12-14 (founder: "Yes, fix the rule", after re-picking every recipe): D-216's relevance rule skips a listing whose
-- name says it is without the line's words ("no maida", "maida free"), but not "No Added Maida" or "0% Maida": Pick again
-- gave 87 recipes' maida "Tata Sampann Roasted Vermicelli, Made with Suji, No Added Maida". As 20261204090000, with
-- "0" among the words that say without, and an optional "added" after them.

create or replace function public._recipe_ranked(p_words text[])
returns table (words text, variant_id uuid, product_id uuid, price_cents integer, name text, relevant boolean)
language sql stable security definer set search_path = public, pg_temp as $$
  with wanted as materialized (
    select d.words, cardinality(regexp_split_to_array(d.words, ' ')) as n,
           array(select '% ' || w || '%' from regexp_split_to_table(d.words, ' ') w) as pats,
           -- "for" and "with" only for a one-word line: "masala for biryani" is a biryani masala. 20261214: also "no added
           -- maida" and "0% maida" (the name's "%" is a space by now), which 87 recipes' maida had picked
           ' (no|non|zero|0|without|less' || case when d.words !~ ' ' then '|for|with' else '' end || ')( added)? ('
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

notify pgrst, 'reload schema';
