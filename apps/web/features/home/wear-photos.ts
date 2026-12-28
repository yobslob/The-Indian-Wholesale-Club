/**
 * Traditional Wear's photographs on Home (D-247): the founder's own Home photos (Admin → Home photos, D-169), eight about what
 * one wears, each with the part of the shop it belongs to, in the order the mosaic places them (wear-album.tsx). One that is
 * taken off that admin page shows its category's newest piece instead, so a tile is never empty.
 */
export interface WearPhoto {
  path: string;
  label: string;
  href: string;
  category?: string;
  /** object-position: where the subject sits in its crop. */
  focus?: string;
}
const at = (id: string): string => `home/album/s/${id}.jpg`;

export const WEAR_PHOTOS: WearPhoto[] = [
  { path: at('a02f22c6-ed4a-4cd5-b1c1-f9a247d1cda0'), label: 'For women', href: '/clothing?category=traditional-wear&for=women', category: 'suits-and-sets', focus: '50% 60%' },
  { path: at('1233544b-2d16-4f08-bb29-583be3aa45e6'), label: 'Jewellery', href: '/clothing?category=accessories', category: 'accessories' },
  { path: at('f2419b2d-427c-45d0-a5cf-c966e28bb647'), label: 'Lehengas', href: '/clothing?category=lehengas', category: 'lehengas' },
  { path: at('ab6e4d71-88fe-4991-8d87-a5fc71742427'), label: 'Fabric', href: '/clothing?category=fabrics', category: 'fabrics', focus: '50% 35%' },
  { path: at('c72d1850-319e-4ed9-a312-cbf863f3f762'), label: 'Suits & sets', href: '/clothing?category=suits-and-sets', category: 'suits-and-sets', focus: '50% 70%' },
  { path: at('85fde1af-a0b6-4aaf-80f4-e14d1d8b7490'), label: 'Sarees', href: '/clothing?category=sarees', category: 'sarees', focus: '50% 45%' },
  { path: at('f327adfc-af47-462b-8ec4-b40f5b44ce15'), label: 'Cotton sarees', href: '/clothing?category=sarees&sub=cotton-sarees', category: 'sarees', focus: '50% 48%' },
  { path: at('e58a1ec5-b461-4d3f-bb7f-22ac66672445'), label: 'Kurtis', href: '/clothing?category=kurtas&for=women', category: 'kurtas', focus: '50% 42%' },
];
