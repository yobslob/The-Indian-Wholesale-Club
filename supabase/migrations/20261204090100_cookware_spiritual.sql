-- D-218 (founder 2026-12-02): "we are announcing two new categories of cookware (containing all the kitchen related) and
-- spiritual (this will contain same category like boxes as there are on home suggesting hindu, muslim, sikh, jain,
-- buddhist etc.)"; asked, the founder chose sections inside Home & gifts and "all the major" faiths.
-- The two Home & gifts categories that already hold these pieces take the new names, keeping their addresses (slugs),
-- so the importer, the sourcing targets, saved links and prices are untouched:
--   thaali-and-serveware -> Cookware & Kitchen (pots and pans first, then kitchen tools, then the serveware)
--   pooja-and-spiritual  -> Spiritual, its sub-categories one per faith (the boxes on its page)
-- A faith is read from the listing's name like every sub-category (first match by sort order wins); a piece naming no
-- other faith is Hindu, as nearly every piece there is today. Claude's draft of the words (D-012), the founder to
-- correct.
-- Cost: 13 small rows in `subcategories`; the renames rewrite the search words of those two categories' listings once
-- (the existing rename trigger); product_place is refreshed below (its rows change only where a sub-category moved).

-- only where the catalogue's categories exist (production: here; a fresh local database: seed/categories.sql)
update public.categories set name = 'Cookware & Kitchen' where slug = 'thaali-and-serveware';
update public.categories set name = 'Spiritual' where slug = 'pooja-and-spiritual';

-- Spiritual: one sub-category per faith
delete from public.subcategories where category_slug = 'pooja-and-spiritual';
insert into public.subcategories (category_slug, slug, name, sort_order, words) values
  ('pooja-and-spiritual', 'faith-muslim', 'Muslim', 10,
   'islamic|islam|muslim|quran|koran|allah|tasbih|tasbeeh|janamaz|janemaz|namaz|musalla|prayer mats?|prayer rugs?|ayatul|ayat|kursi|bismillah|mecca|makkah|madina|madinah|kaaba|ramadan|ramzan|eid|zamzam|rehal|mashallah'),
  ('pooja-and-spiritual', 'faith-sikh', 'Sikh', 20,
   'sikh|sikhism|khanda|kirpan|kanga|kangha|kara|gurbani|gutka|nitnem|guru nanak|guru gobind|waheguru|ek ?onkar|ik ?onkar|gurudwara|gurdwara|golden temple|harmandir|nishan sahib|rumala|chaur sahib|japji'),
  ('pooja-and-spiritual', 'faith-jain', 'Jain', 30,
   'jain|jainism|mahavir|mahaveer|mahavira|navkar|namokar|parshvanath|parasnath|tirthankar|tirthankara|siddhachakra'),
  ('pooja-and-spiritual', 'faith-buddhist', 'Buddhist', 40,
   'buddha|buddhist|buddhism|tibetan|lama|dalai|singing bowls?|prayer flags?|prayer wheels?|om mani|dharma ?chakra|bodhi|zen|thangka|stupa'),
  ('pooja-and-spiritual', 'faith-christian', 'Christian', 50,
   'jesus|christ|christian|crucifix|cross|rosary|rosaries|mother mary|virgin mary|bible|church|nativity|christmas|last supper|holy family'),
  ('pooja-and-spiritual', 'faith-parsi', 'Parsi', 60,
   'parsi|zoroastrian|zarathustra|zoroaster|faravahar|farohar|afargan|navjote|sudreh|kusti'),
  ('pooja-and-spiritual', 'faith-jewish', 'Jewish', 70,
   'jewish|judaica|judaism|menorah|hanukkah|chanukah|hanukiah|mezuzah|star of david|shabbat|kippah|yarmulke|seder|dreidel|torah|shofar'),
  ('pooja-and-spiritual', 'faith-hindu', 'Hindu', 80, null);

-- Cookware & Kitchen: pots and pans and kitchen tools come first (they are matched first); the rest as before
update public.subcategories set sort_order = 5, name = 'Pots, Pans & Cookers',
  words = 'cookers?|kadai|kadhai|karahi|tawa|tava|pans?|fry ?pans?|saucepans?|pots?|handi|woks?|steamers?|patila|bhagona|tope|dekchi|idli (makers?|stands?|cookers?)|appam|paniyaram|appe'
where slug = 'cookware';
insert into public.subcategories (category_slug, slug, name, sort_order, words) values
  ('thaali-and-serveware', 'kitchen-tools', 'Kitchen Tools', 7,
   'masala ?dabba|masala box|spice box(es)?|belan|rolling pins?|chakla|ladles?|spatulas?|turners?|graters?|peelers?|choppers?|knife|knives|chopping boards?|strainers?|sieves?|chalni|tongs|chimta|whisks?|mortar|pestle|khal|okhli|kitchen tools?|press|sancha|grinders?|juicers?|scoops?|kalchul|jhara|skimmers?')
on conflict (slug) do nothing;
update public.subcategories set name = 'More for the Kitchen' where slug = 'more-serveware';

-- Every listing's sub-category again now (else the daily iwc-tidy would do it by tomorrow)
select public._refresh_places();
