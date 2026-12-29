-- D-254 (founder 2026-12-29): "Also review product relevance. Ready-to-eat jeera rice shouldn't be the recommended rice for
-- cooking biryani." The pick was the cheapest listing whose name holds the ingredient's words. On the live store that gave
-- atta as instant noodles, maida as fried nimki, a kheer salted almonds, a pani puri tamarind chutney for its tamarind.
-- 1. `_recipe_suits` reads a listing's name for what it is: food that is already made, a flavoured nut or a blend for another
--    dish never stands in for a raw ingredient; the kind the dish asks for (long grain for a biryani, split yellow moong
--    for a dal) comes before the cheapest.
-- 2. The ranking, the pick and the page's choices use it. Pick again and Publish all follow, being the same function.
-- 3. The saved picks are chosen again once, here. From then on a hand-picked piece that suits stays (D-216). A line nothing suits goes to
--    the shop near you, as before.
-- 4. `store_recipe_tools`: the cookware a recipe may ask for, a few listings for each tool, for "Tools you'll need".
-- Cost: no new table or index, and no larger page: a recipe still has at most ten listings for each line. One more small cached read
-- (the tools, about 12 KB) shared by every recipe page.

-- The words in a dish's name that a blend or a grain can be made for.
create function public._recipe_dish(p_name text) returns text[]
language sql immutable set search_path = public, pg_temp as $$
  select coalesce(array_agg(distinct replace(m[1], 'prawns', 'prawn') order by replace(m[1], 'prawns', 'prawn')), '{}')
  from regexp_matches(lower(coalesce(p_name, '')),
    '\m(chicken|mutton|lamb|fish|prawns?|egg|paneer|biryani|pulao|korma|tikka|tandoori|curry|kadai|butter|sambar|rasam|chole|rajma|manchurian|schezwan|kheer|phirni|khichdi|kebab)\M', 'g') m;
$$;

/**
 * How well a listing's name suits a line: 0 never, 1 it is the ingredient, more when it is the kind the dish asks for.
 * p_words: the line's match words; p_name: the listing's name; both lower case, letters and digits only. p_dish: _recipe_dish()
 * (null: judged without a dish, as the admin's Match list does).
 */
create function public._recipe_suits(p_words text, p_name text, p_dish text[] default null) returns integer
language plpgsql immutable set search_path = public, pg_temp as $$
declare
  n text := ' ' || btrim(p_name) || ' ';
  -- the name without the line's own words: "chutney" says nothing against a tamarind chutney
  rest text := regexp_replace(n, '\m(' || replace(btrim(p_words), ' ', '|') || ')\M', ' ', 'g');
  blend boolean := p_words ~ '\m(masala|powder|podi|chutney|papdi|papad|sev|boondi|farsan|chanachur|khakhra|mix|puris)\M';
  score integer := 1;
  meats text[];
begin
  -- already made, or several things in one pack
  if rest ~ '\m(ready|precooked|pre cooked|cooked|boiled|premix|combo|hamper|gift|trail|kit|hair|skin|face|tea bags?|ugaoo|vegetable seeds|sowing|gardening)\M'
     and p_words !~ '\m(tea|coffee)\M' then
    return 0;
  end if;
  if not blend and rest ~ '\m(namkeen|nimki|namak para|mathri|mixture|snacks?|chips|crisps|crackers|biscuits?|cookies?|rusks?|papads?|pickles?|achar|chutney|sauce|noodles?|pasta|macaroni|vermicelli|bhujia|sev|cereals?|chocolates?|candy|candies|toffee|cake|bars?|laddu|laddoo|ladoo|barfi|burfi|katli|chikki|juice|drink|syrup|oil|extract|capsules?|chilla|mix|tea|energy|herbal|bites?|pops|toasted|protein|khichiya|kurmura|bori|alternative)\M'
     and not (p_words = 'hing' and rest ~ '\mcake\M') then
    return 0;
  end if;

  -- a blend for one dish is a powder to cook with, not a snack that tastes of it
  if p_words ~ '\mmasala$' and rest ~ '\m(peanuts?|sticks|chakli|murukku|chips|papad|khakhra|noodles|makhana|cashews?)\M' then
    return 0;
  end if;

  case
    -- nuts and dried fruit are cooked with: neither salted nor flavoured
    when p_words ~ '\m(almonds|cashews|peanuts|pistachios|raisins|walnuts|makhana|melon seeds|dates|dried apricots)\M' and p_words !~ 'masala' then
      if rest ~ '\m(salted|salt|roasted|fried|flavou?red|masala|chilli|chilly|chili|pepper|peri|spiced?|spicy|coated|honey|sweet|cheese|crunchy|crunch|jumbo pack|lemon|garlic|mint|pudina|wasabi|cream|barbeque|butter|omega|tasty|yellow diamond)\M' then return 0; end if;
      if n ~ '\m(raw|natural|plain|whole)\M' then score := 2; end if;
    when p_words = 'roasted chana' then
      if rest ~ '\m(masala|jor|namkeen|peanuts?|jeera|mirch|tandoori|hing|pudina|chickpeas|nimbu|lemon|salted|flavou?red)\M' then return 0; end if;
    -- grains, pulses and flours
    when p_words ~ '\mrice\M' and p_words !~ 'flour|puffed' or p_words = 'sona masoori' then
      if rest ~ '\m(jeera|lemon|pulao|flour|atta|poha|flakes|puffed|murmura|bran|papdi|kheer|idli|dosa|fried|curd|tamarind)\M' and p_words !~ 'dosa' then return 0; end if;
      if p_dish && array['biryani', 'pulao'] then
        if n ~ '\m(broken|mini|mogra|tibar|dubar|medium|brown)\M' then return 0; end if;
        if n ~ '\m(biryani|long grain|classic|xl|extra long|sella|golden)\M' then score := 3; end if;
      elsif n ~ '\m(broken|brown)\M' then
        return case when p_dish && array['kheer', 'phirni', 'khichdi'] and n !~ '\mbrown\M' then 1 else 0 end;
      end if;
    when p_words = 'atta' then
      if rest ~ '\m(rice|jowar|bajra|ragi|kuttu|sattu|singhara|singhada|makki|makka|maize|corn|besan|soya|oats|quinoa|amaranth|rajgira|barley|jau|multi ?grain|multi|millets?|gluten|chana|sabudana|vrat|falahari|kodo|foxtail|little|barnyard)\M' then return 0; end if;
      if n ~ '\m(wheat|chakki|sharbati|gehu|gehun)\M' then score := 2; end if;
    when p_words = 'maida' then
      if rest ~ '\m(wheat atta|suji|sooji|rava|besan)\M' then return 0; end if;
    when p_words = 'besan' then
      if rest ~ '\m(missi|jowar|bajra|ragi|masala|dhokla|pakoda|pakora)\M' then return 0; end if;
    when p_words = 'sooji' then
      if rest ~ '\m(idly|idli|upma|halwa)\M' then return 0; end if;
    when p_words = 'rice flour' or p_words = 'corn flour' or p_words ~ '^(ragi flour|jowar atta|makki atta|kuttu atta|singhara atta)$' then
      if rest ~ '\m(multi|multi ?grain|combo|baby)\M' then return 0; end if;
    when p_words ~ '\m(dal|moong|urad|chana|peas|rajma|lobia|matki|masoor)\M' and p_words !~ 'masala|vadi' then
      if rest ~ '\m(besan|flour|gram flour|atta|powder|fried|fry|roasted|salted|masala|tadka|makhani|papad|wadi|vadi|badi|puffed|chat|chaat|sprouted|tasties|haldirams?|bikaji|bikano|balaji|lets try|jabsons)\M' then return 0; end if;
      if p_words = 'moong dal' then
        if rest ~ '\m(whole|sabut|sabud)\M' then return 0; end if;
        if n ~ '\m(yellow|dhuli|split|washed)\M' and n !~ '\m(green|chilka)\M' then score := 2; end if;
      elsif p_words in ('urad dal', 'masoor dal') then
        if rest ~ '\m(chilka|black|sabut)\M' then return 0; end if;
        if n ~ '\m(dhuli|split|white|washed|gota)\M' then score := 2; end if;
      end if;
    -- whole and ground spices are themselves, not a blend, and not each other
    when p_words ~ 'garlic powder|ginger powder' then
      if rest ~ (case when p_words ~ 'garlic' then '\m(ginger|onion|chilli|chili)\M' else '\m(garlic|onion|amla|lemon)\M' end) then return 0; end if;
    when p_words ~ '^(red chilli powder|kashmiri chilli powder|coriander powder|turmeric|amchur|fennel powder)$' then
      if rest ~ '\m(masala|garlic|cumin|jeera|sprinkler|peri)\M' or (p_words = 'turmeric' and rest ~ '\m(milk|latte|whole|sabut|ginger|pepper)\M') then return 0; end if;
    when p_words = 'red chilli flakes' then
      if rest ~ '\m(oregano|italian|seasoning|garlic)\M' then return 0; end if;
    when p_words ~ '^(cumin seeds|fennel seeds|mustard seeds|kalonji|sesame seeds|poppy seeds|fenugreek seeds|whole coriander|shahi jeera)$' then
      if rest ~ '\m(powder|ground|crushed|roasted|mukhwas|sugar|coated|sweet|menthol|growth)\M' then return 0; end if;
      if p_words <> 'kalonji' and rest ~ '\m(kalonji|nigella)\M' then return 0; end if;
      if p_words = 'mustard seeds' and n ~ '\m(black|kaali|small|rai|sarson)\M' then score := 2; end if;
      if p_words = 'sesame seeds' and n ~ '\mblack\M' then return 0; end if;
    when p_words = 'black pepper' then
      if rest ~ '\m(white|green|salt|lemon|cumin|masala)\M' then return 0; end if;
      if n ~ '\m(powder|ground)\M' then score := 2; end if;
    when p_words in ('white pepper', 'nutmeg', 'mace', 'cinnamon', 'cloves', 'star anise') then
      if rest ~ '\m(masala|sugar|black pepper)\M' then return 0; end if;
    when p_words ~ 'cardamom' then
      if rest ~ '\m(powder|ground|flavou?red|sugar|cloves?)\M' or rest ~ (case when p_words ~ 'black' then '\mgreen\M' else '\mblack\M' end) then return 0; end if;
    when p_words = 'curry leaves' then
      if rest ~ '\m(powder|podi|rice)\M' then return 0; end if;
    when p_words = 'mint leaves' then
      if rest ~ '\m(powder|infusion|green)\M' then return 0; end if;
    when p_words = 'tamarind' then
      if rest ~ '\m(date|dates|paste|concentrate|puree|pulp|rice|khatta|meetha|sweet|digestive|goli)\M' then return 0; end if;
      if n ~ '\mseed ?less\M' then score := 2; end if;
    when p_words = 'tamarind chutney' then
      if rest ~ '\m(mint|pudina|panipuri|golgappa|chilli|garlic|coriander)\M' then return 0; end if;
    when p_words = 'rock salt' then
      if rest ~ '\mblack\M' then return 0; end if;
    when p_words = 'papdi' then
      if rest ~ '\m(soan|son|sohan)\M' then return 0; end if;
    when p_words = 'vermicelli' then
      if rest ~ '\m(upma|kheer|instant)\M' then return 0; end if;
    when p_words in ('hing', 'kala namak', 'kasuri methi', 'saffron', 'jaggery') then
      if rest ~ '\m(jeera|goli|churan|digestive|flavou?red|milk|peanuts?|coated|sugar|soap|masala|cream|chana)\M' then return 0; end if;
    when p_words = 'soya chunks' then
      if rest ~ '\m(granules|flavou?red|masala|curry|biryani)\M' then return 0; end if;
    when p_words = 'chai masala' then
      if rest ~ '\m(tea bags?|premix|instant|ctc|black tea|tata tea|red label|assam|blue tea|green tea|sachets?|latte)\M' or n ~ '\m(masala chai|masala tea)\M' then return 0; end if;
    when p_words = 'garam masala' then
      if rest ~ '\m(whole|sabut|khada)\M' then return 0; end if;
    when p_words = 'chicken masala' then
      if rest ~ '\m(tandoori|kebab|65|fry|fried|biryani|chilli|butter|kadai|tikka|korma|marinade|lollipop|roast|barbeque|kilrr)\M' then return 0; end if;
      if n ~ '\mcurry\M' then score := 2; end if;
    when p_words = 'korma masala' or p_words ~ 'paneer masala$' then
      if rest ~ '\m(meat|kadai|kadhai|kali mirch)\M' then return 0; end if;
    when p_words = 'chutney podi' then
      if rest ~ '\m(sesame|till|flax|moringa)\M' then return 0; end if;
    else null;
  end case;

  if p_dish is not null then
    -- a blend made for another meat (or for paneer) is not this dish's; one made for this dish is the better one
    select array_agg(replace(m[1], 'prawns', 'prawn')) into meats
    from regexp_matches(rest, '\m(chicken|mutton|lamb|fish|prawns?|egg|paneer)\M', 'g') m;
    if p_words ~ 'masala|seasoning' and meats is not null and not meats && p_dish then
      return 0;
    end if;
    if rest ~ '\mveg\M' and p_words ~ 'masala' and p_dish && array['chicken', 'mutton', 'lamb', 'fish', 'prawn', 'egg'] then
      return 0;
    end if;
    if p_words ~ 'masala' and p_dish && regexp_split_to_array(btrim(rest), ' +') then
      score := score + 1;
    end if;
  end if;
  return score;
end $$;
revoke all on function public._recipe_dish(text) from public, anon, authenticated;
revoke all on function public._recipe_suits(text, text, text[]) from public, anon, authenticated;

-- The ranking as in 20261216080000 with one more rule: a listing that never suits the words is not found at all, so it
-- neither shows, nor picks the shelf the others are read from.
create or replace function public._recipe_ranked(p_words text[])
returns table (words text, variant_id uuid, product_id uuid, price_cents integer, name text, relevant boolean)
language sql stable security definer set search_path = public, pg_temp as $$
  with wanted as materialized (
    select d.words, cardinality(regexp_split_to_array(d.words, ' ')) as n,
           array(select '% ' || w || '%' from regexp_split_to_table(d.words, ' ') w) as pats,
           -- "for" and "with" only for a one-word line: "masala for biryani" is a biryani masala; also "no added maida"
           -- and "0% maida" (20261214090000: the name's "%" is a space by now)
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
  matched as materialized (
    select w.words, w.n, w.nots, l.*
    from wanted w
    join listings l on l.lwords like all (w.pats)),
  found as materialized (
    select l.words, l.variant_id, l.product_id, l.price_cents, l.name, l.cat,
           -- how much of the name the line's words are, brand words counted, numbers, sizes and pack words not
           l.n::numeric / greatest(l.n, (
             select count(*) from regexp_split_to_table(btrim(l.lwords), ' ') x
             where x !~ '^[0-9]' and x not in ('g', 'gm', 'gms', 'gram', 'grams', 'kg', 'kgs', 'ml', 'l', 'ltr',
               'litre', 'liter', 'pack', 'packs', 'pc', 'pcs', 'piece', 'pieces', 'x', 'of', 'and', 'the', 'in',
               'pouch', 'jar', 'box', 'bottle', 'combo', 'set'))) as fit
    from matched l
    where l.lwords !~ l.nots and public._recipe_suits(l.words, l.lwords) > 0),
  shelf as materialized (
    select distinct on (s.words) s.words, s.cat
    from (select f.words, f.cat,
                 count(distinct f.product_id) * case when f.cat in ('whole-spices', 'ground-spices', 'masala-blends',
                   'rice-flours-and-staples', 'pickles-and-chutneys', 'tea-and-drinks') then 3 else 1 end as weight
          from found f group by f.words, f.cat) s
    order by s.words, s.weight desc, s.cat),
  best as materialized (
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

-- The pick as in 20261204090000, a dish at a time: the best kind for it, then the cheapest. A piece that suits stays.
create or replace function public._recipe_pick(p_ids uuid[], p_to_local boolean, p_again boolean) returns integer[]
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_picked integer;
  v_moved integer := 0;
begin
  create temporary table _lines on commit drop as
    select i.id, i.variant_id, btrim(regexp_replace(lower(i.match_words), '[^a-z0-9]+', ' ', 'g')) as words,
           public._recipe_dish(r.name) as dish
    from public.recipe_ingredients i
    join public.recipes r on r.id = i.recipe_id
    where i.recipe_id = any (p_ids) and i.source = 'iwc'
      and (p_again or not public._recipe_line_in_stock(i.variant_id));
  create temporary table _suited on commit drop as
    select d.words, d.dish, r.variant_id, r.price_cents, r.name,
           public._recipe_suits(d.words, btrim(regexp_replace(lower(r.name), '[^a-z0-9]+', ' ', 'g')), d.dish) as suits
    from (select distinct l.words, l.dish from _lines l where l.words <> '') d
    join (select * from public._recipe_ranked(array(select distinct l.words from _lines l where l.words <> ''))) r
      on r.words = d.words and r.relevant;

  with pick as (
    select distinct on (s.words, s.dish) s.words, s.dish, s.variant_id
    from _suited s where s.suits > 0
    order by s.words, s.dish, s.suits desc, s.price_cents, s.name, s.variant_id)
  update public.recipe_ingredients i set variant_id = pick.variant_id, product_id = null
  from _lines l join pick on pick.words = l.words and pick.dish = l.dish
  where i.id = l.id and i.variant_id is distinct from pick.variant_id
    and not (p_again and exists (
      select 1 from _suited s
      where s.words = l.words and s.dish = l.dish and s.suits > 0 and s.variant_id = l.variant_id));
  get diagnostics v_picked = row_count;

  if p_again then
    -- a piece that does not suit (or nothing does now) goes
    update public.recipe_ingredients i set variant_id = null, product_id = null
    from _lines l
    where i.id = l.id and l.words <> '' and i.variant_id = l.variant_id and l.variant_id is not null
      and not exists (select 1 from _suited s
                      where s.words = l.words and s.dish = l.dish and s.suits > 0 and s.variant_id = l.variant_id);
  end if;

  if p_to_local then
    update public.recipe_ingredients i set source = 'local', variant_id = null, product_id = null
    where i.recipe_id = any (p_ids) and i.source = 'iwc' and i.instead_of is null
      and not public._recipe_line_in_stock(i.variant_id);
    get diagnostics v_moved = row_count;
  end if;
  drop table _lines;
  drop table _suited;
  return array[v_picked, v_moved];
end $$;
revoke all on function public._recipe_pick(uuid[], boolean, boolean) from public, anon, authenticated;

create function public._recipe_has_swap(p_id uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.recipe_ingredients i
                 where i.recipe_id = p_id and i.instead_of is not null and public._recipe_line_in_stock(i.variant_id));
$$;
revoke all on function public._recipe_has_swap(uuid) from public, anon, authenticated;

-- The page as in 20261216080000; a line's choices come best kind first, then cheapest, and the same name and pack once.
create or replace function public.store_recipe(p_slug text) returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  with recipe as (
    select r.*, k.kit_cents, k.kit_count
    from public.recipes r
    cross join lateral public._store_recipe_kit(r.id) k
    where r.slug = p_slug and r.status = 'live' and r.content_status = 'approved'
      and (not r.is_placeholder or public.dev_preview()) and (k.kit_count > 0 or public._recipe_has_swap(r.id))),
  lines as (
    select i.*, btrim(regexp_replace(lower(coalesce(i.match_words, '')), '[^a-z0-9]+', ' ', 'g')) as words
    from public.recipe_ingredients i join recipe r on r.id = i.recipe_id),
  suited as (
    select rk.words, sv.id as variant_id, sv.price_cents, sp.name,
           public._recipe_suits(rk.words, btrim(regexp_replace(lower(sp.name), '[^a-z0-9]+', ' ', 'g')),
                                public._recipe_dish(r.name)) as suits,
           lower(regexp_replace(sp.name, '\s+', ' ', 'g')) || '|' || coalesce(sv.net_qty, sv.label, '') as same,
           jsonb_build_object(
             'variant_id', sv.id, 'product_id', sp.id, 'product_name', sp.name, 'product_slug', sp.slug,
             'region_slug', sp.region_slug, 'region_name', sp.region_name, 'variant_label', sv.label,
             'net_qty', sv.net_qty, 'price_cents', sv.price_cents, 'image_path', sp.primary_image_path,
             'product_type', sp.product_type) as piece
    from recipe r
    cross join lateral public._recipe_ranked(array(select distinct l.words from lines l where l.source = 'iwc' and l.words <> '')) rk
    join public.store_variants sv on sv.id = rk.variant_id and sv.available > 0 and sv.price_cents is not null
    join public.store_products sp on sp.id = sv.product_id and sp.product_type = 'food'
    where rk.relevant),
  ranked as (
    select u.words, u.variant_id, u.piece, u.same,
           row_number() over (partition by u.words order by u.suits desc, u.price_cents, u.name, u.variant_id) as n
    from (select distinct on (s.words, s.same) s.* from suited s where s.suits > 0
          order by s.words, s.same, s.price_cents, s.variant_id) u)
  select jsonb_build_object(
    'slug', r.slug, 'name', r.name, 'kind', r.kind, 'blurb', r.blurb, 'minutes', r.minutes,
    'soak_hours', r.soak_hours, 'serves', r.serves, 'effort', r.effort, 'photo_path', r.photo_path,
    'photo_credit', r.photo_credit,
    'region_slug', g.slug, 'region_name', g.name, 'steps', r.steps, 'published_at', r.published_at,
    'updated_at', r.updated_at, 'kit_cents', r.kit_cents, 'kit_count', r.kit_count,
    'lines', coalesce((
      select jsonb_agg(case when i.source = 'local' or sp.id is null then
               jsonb_build_object('source', 'local', 'label', i.label, 'amount', i.amount)
             else jsonb_build_object(
               'source', 'iwc', 'label', i.label, 'amount', i.amount, 'instead_of', i.instead_of,
               'available', sv.available > 0,
               'variant_id', sv.id, 'product_id', sp.id, 'product_name', sp.name, 'product_slug', sp.slug,
               'region_slug', sp.region_slug, 'region_name', sp.region_name, 'variant_label', sv.label,
               'net_qty', sv.net_qty, 'price_cents', sv.price_cents, 'image_path', sp.primary_image_path,
               'product_type', sp.product_type,
               'option_count', (select count(*) from public.store_variants o where o.product_id = sp.id),
               'choices', coalesce((
                 select jsonb_agg(c.piece order by c.n)
                 from (select k.piece, k.n from ranked k
                       where k.words = i.words and k.variant_id <> sv.id
                         and k.same <> lower(regexp_replace(sp.name, '\s+', ' ', 'g')) || '|' || coalesce(sv.net_qty, sv.label, '')
                       order by k.n limit 9) c), '[]'::jsonb))
             end order by i.sort, i.label)
      from lines i
      left join public.store_variants sv on sv.id = i.variant_id
      left join public.store_products sp on sp.id = sv.product_id and sp.product_type = 'food'
      where i.instead_of is null or coalesce(sv.available, 0) > 0), '[]'::jsonb))
  from recipe r
  left join public.regions g on g.id = r.region_id;
$$;

-- The shelf as in 20261204090000. A recipe whose own lines all went to the shop near you keeps its page while something in
-- stock can stand in for one of its fresh things (three manchurians, whose only piece had been fried nimki sold as maida).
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
    and (k.kit_count > 0 or public._recipe_has_swap(r.id)) and (p_kind is null or r.kind = p_kind);
$$;

-- Tools you'll need: up to three listings in stock for each tool, cheapest first. Which tools a recipe asks for is read
-- from its steps in the shared code (recipe-tools.ts); the names here are the same. A serving bowl or a gift set is not a tool.
-- The page calls the ladle "Wooden spoon", so only a wooden one is one.
create function public.store_recipe_tools() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  with tools(tool, yes, no) as (values
    ('kadai', '\m(kadai|kadhai|karahi)\M', '\m(set|pot|handi|pc)\M'),
    ('pressure-cooker', '\mpressure cooker\M', '\m(gasket|whistle|ring)\M'),
    ('tawa', '\m(tawa|tava)\M', '\m(set|2pcs|pcs|patri)\M'),
    ('frying-pan', '\mfry pan\M', '\m(deep|kadai|kadhai|set|pcs)\M'),
    ('pot', '\m(biryani pot|handi|forged casserole|saucepan|patila|bhagona|stock pot)\M', '\m(pressure|insulated|set)\M'),
    ('rolling-pin', '\m(belan|chakla|rolling pin)\M', '\mset of\M'),
    ('mixing-bowl', '\mmixing\M.*\mbowls?\M', '\m(spoon|spoons|stirrer|set)\M'),
    ('ladle', '(?=.*\m(wood|wooden|neem|sheesham|bamboo)\M).*\m(spatula|ladle|cooking spoons?|spoons? for cooking)\M', '\m(tawa|kadai|kadhai|pan 2|with free|honey|gift)\M'),
    ('board', '\m(chopping|cutting)\M', '\m(set of|cheese knife)\M'),
    ('masala-box', '\m(masala dabba|masala box|spice box)\M', '\m(gift|dry fruit)\M')),
  named as materialized (
    select p.id, p.name, p.slug, p.region_slug, p.region_name, p.primary_image_path, p.product_type,
           ' ' || btrim(regexp_replace(lower(p.name), '[^a-z0-9]+', ' ', 'g')) || ' ' as words
    from public.store_products p
    where p.product_type = 'home' and p.category_slug = 'thaali-and-serveware' and p.primary_image_path is not null),
  fits as (
    select distinct on (t.tool, n.id) t.tool, n.*, v.id as variant_id, v.label, v.net_qty, v.price_cents,
           (select count(*) from public.store_variants o where o.product_id = n.id) as option_count
    from tools t
    join named n on n.words ~ t.yes and n.words !~ t.no
    join public.store_variants v on v.product_id = n.id and v.available > 0 and v.price_cents is not null
    order by t.tool, n.id, v.price_cents, v.id),
  ordered as (
    select f.*, row_number() over (partition by f.tool order by f.price_cents, f.name, f.id) as n from fits f)
  select coalesce(jsonb_agg(jsonb_build_object(
           'tool', o.tool, 'variant_id', o.variant_id, 'product_id', o.id, 'product_name', o.name, 'product_slug', o.slug,
           'region_slug', o.region_slug, 'region_name', o.region_name, 'variant_label', o.label, 'net_qty', o.net_qty,
           'price_cents', o.price_cents, 'image_path', o.primary_image_path, 'product_type', o.product_type,
           'option_count', o.option_count) order by o.tool, o.n), '[]'::jsonb)
  from ordered o where o.n <= 3;
$$;
revoke all on function public.store_recipe_tools() from public;
grant execute on function public.store_recipe_tools() to anon, authenticated, service_role;

-- Every saved pick chosen again with the rules above. Pick again keeps a piece that suits, so the live recipes' picks are cleared
-- first: otherwise whole peppercorns would stay where ground pepper is the better kind. None of them had been picked by hand
-- (all 449 read from the live site on 2026-12-29: one listing for each ingredient, the old rule's). A draft's pick that suits stays.
update public.recipe_ingredients i set variant_id = null, product_id = null
from public.recipes r
where r.id = i.recipe_id and r.status = 'live' and i.source = 'iwc' and i.match_words ~ '[A-Za-z0-9]';
select public._recipe_pick(array(select id from public.recipes where status <> 'archived'), true, true);

notify pgrst, 'reload schema';
