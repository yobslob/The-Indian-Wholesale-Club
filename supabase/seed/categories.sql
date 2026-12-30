-- =============================================================================
-- Initial category tree, PROPOSED by Claude for founder review (not a decision).
-- Categories are plain rows: the founder can rename, add or deactivate them in
-- the admin without a schema change. The catalogue (D-059) added everything after
-- Dhotis & Mundus. "food" is the whole pantry: masalas, snacks, sweets, staples (D-110).
-- =============================================================================

insert into public.categories (product_type, slug, name, sort_order) values
  ('clothing', 'sarees', 'Sarees & Drapes', 1),
  ('clothing', 'kurtas', 'Kurtas & Kurtis', 2),
  ('clothing', 'suits-and-sets', 'Suits & Sets', 3),
  ('clothing', 'lehengas', 'Lehengas', 4),
  ('clothing', 'dupattas-and-stoles', 'Dupattas & Stoles', 5),
  ('clothing', 'shawls', 'Shawls', 6),
  ('clothing', 'dhotis-and-mundus', 'Dhotis & Mundus', 7),
  ('clothing', 'jeans-and-trousers', 'Jeans & Trousers', 8),
  ('clothing', 'shirts-and-tops', 'Shirts, Tees & Tops', 9),
  ('clothing', 'co-ords-and-dresses', 'Co-ords & Dresses', 10),
  ('clothing', 'jackets-and-knitwear', 'Jackets & Knitwear', 11),
  ('clothing', 'headwear', 'Turbans & Headwear', 12),
  ('clothing', 'footwear', 'Footwear', 13),
  ('clothing', 'accessories', 'Accessories', 14),
  ('clothing', 'kids', 'Kids', 15),
  ('clothing', 'fabrics', 'Fabrics', 16),
  ('food', 'whole-spices', 'Whole Spices', 1),
  ('food', 'ground-spices', 'Ground Spices', 2),
  ('food', 'masala-blends', 'Masala Blends', 3),
  ('food', 'pickles-and-chutneys', 'Pickles & Chutneys', 4),
  ('food', 'papad-and-wadi', 'Papad & Wadi', 5),
  ('food', 'snacks-and-namkeen', 'Snacks & Namkeen', 6),
  ('food', 'sweets', 'Sweets', 7),
  ('food', 'rice-flours-and-staples', 'Noodles, Soups & Staples', 8),
  ('food', 'tea-and-drinks', 'Tea & Drinks', 9),
  ('food', 'bakery-and-biscuits', 'Bakery & Biscuits', 6);

-- D-106 (2026-10-11): Home & gifts, the third product type (tax class general by its trigger). D-218: Spiritual and
-- Cookware & Kitchen are the names since 2026-12-02 (the slugs stay).
insert into public.categories (product_type, slug, name, sort_order) values
  ('home', 'pooja-and-spiritual', 'Spiritual', 1),
  ('home', 'thaali-and-serveware', 'Cookware & Kitchen', 2),
  ('home', 'handicrafts-and-decor', 'Handicrafts & Decor', 3);

-- D-069, D-073 (2026-10-06): each category's typical PACKED weight, used for the price when a piece has no weight
-- of its own (high-end placeholders, docs/product.md §Prices and numbers), and its sales-tax class. New Jersey exempts clothing,
-- footwear and food; accessories, fabric sold by the piece and sweets (its "candy" rule) are taxed there.
update public.categories c set default_weight_g = w.grams, tax_class = w.tax::public.tax_class
from (values
  ('sarees', 900, 'clothing'), ('kurtas', 450, 'clothing'), ('suits-and-sets', 900, 'clothing'),
  ('lehengas', 2500, 'clothing'), ('dupattas-and-stoles', 350, 'clothing'), ('shawls', 700, 'clothing'),
  ('dhotis-and-mundus', 500, 'clothing'), ('jeans-and-trousers', 700, 'clothing'),
  ('shirts-and-tops', 350, 'clothing'), ('co-ords-and-dresses', 600, 'clothing'),
  ('jackets-and-knitwear', 1100, 'clothing'), ('headwear', 400, 'clothing'), ('kids', 400, 'clothing'),
  ('footwear', 1000, 'clothing'), ('fabrics', 1200, 'general'), ('accessories', 300, 'general'),
  ('ground-spices', 250, 'food'), ('whole-spices', 250, 'food'), ('masala-blends', 250, 'food'),
  ('pickles-and-chutneys', 600, 'food'), ('papad-and-wadi', 400, 'food'), ('rice-flours-and-staples', 1100, 'food'),
  ('snacks-and-namkeen', 450, 'food'), ('bakery-and-biscuits', 450, 'food'), ('sweets', 600, 'general'), ('tea-and-drinks', 300, 'food'),
  ('pooja-and-spiritual', 600, 'general'), ('thaali-and-serveware', 2000, 'general'), ('handicrafts-and-decor', 1500, 'general')
) as w(slug, grams, tax)
where c.slug = w.slug;

-- D-257: only traditional clothing sells; these four are off sale (20261230100000 does it on a store that has its rows).
update public.categories set is_active = false
 where slug in ('jeans-and-trousers', 'shirts-and-tops', 'co-ords-and-dresses', 'jackets-and-knitwear');
