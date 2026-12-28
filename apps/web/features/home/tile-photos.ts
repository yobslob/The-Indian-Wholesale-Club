/**
 * The founder's own photos for Home's category tiles (founder 2026-11-03: "I want to update the categories photos"). To
 * set one: put the file in apps/web/public/visuals/ (WebP, JPEG or AVIF, at most 800 px a side) and write its path beside
 * the category, e.g. 'sweets': '/visuals/cut/sweets.webp'. Since 2026-11-26 (the founder's new set, made from the Photoroom
 * PNGs as WebP) a tile shows its photo whole, not zoomed or cropped. Since D-248 their grey is cut away (public/visuals/cut,
 * project/tools/cutout.js), so they stand on the page's own warm paper (category-tiles.tsx).
 * Left null, a tile shows its category's newest piece (D-187).
 */
export const TILE_PHOTOS: Record<string, string | null> = {
  // Food
  'snacks-and-namkeen': '/visuals/cut/snacks-and-namkeen.webp',
  'bakery-and-biscuits': '/visuals/cut/bakery-and-biscuits.webp',
  sweets: '/visuals/cut/sweets.webp',
  'rice-flours-and-staples': '/visuals/cut/rice-flours-and-staples.webp',
  'masala-blends': '/visuals/cut/masala-blends.webp',
  'pickles-and-chutneys': '/visuals/cut/pickles-and-chutneys.webp',
  'whole-spices': '/visuals/cut/whole-spices.webp',
  'tea-and-drinks': '/visuals/cut/tea-and-drinks.webp',
  'papad-and-wadi': '/visuals/cut/papad-and-wadi.webp',
  // Home & gifts
  'pooja-and-spiritual': '/visuals/cut/pooja-and-spiritual.webp',
  'handicrafts-and-decor': '/visuals/cut/handicrafts-and-decor.webp',
  'thaali-and-serveware': '/visuals/cut/thaali-and-serveware.webp',
  // Clothing (D-190); Shirts and Tops share a category, so their keys name who they are for
  'shirts-and-tops:men': '/visuals/cut/shirts.webp',
  'shirts-and-tops:women': '/visuals/cut/tops.webp',
  'jeans-and-trousers': '/visuals/cut/pants.webp',
  'co-ords-and-dresses': '/visuals/cut/dresses.webp',
  'kurtas:women': '/visuals/cut/kurtis.webp',
  sarees: '/visuals/cut/sarees.webp',
};
