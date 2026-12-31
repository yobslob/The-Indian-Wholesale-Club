import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { feedRow, HEADER, type FeedProduct } from '../app/feeds/google.tsv/feed';
import { copyKey, readFirst } from '../lib/photo-read';

const says = (status: number, body = '') => (): Promise<Response> => Promise.resolve(new Response(body || null, { status }));
const lost = (): Promise<Response> => Promise.reject(new Error('timeout'));

describe('a stored photo as a JPEG (D-231)', () => {
  it('reads the same copy from today’s .jpg address and from the .avif one in emails already sent', () => {
    const copy = 'product-media/products/p1/s/abc.w1200.avif';
    assert.equal(copyKey('product-media/products/p1/s/abc.w1200.jpg'), copy);
    assert.equal(copyKey(copy), copy);
    for (const other of ['product-media/products/p1/abc.jpg', 'product-media/products/p1/s/abc.w900.jpg', 'private/p1/s/abc.w640.jpg', 'product-media/p1/s/abc.w640.png'])
      assert.equal(copyKey(other), null, other);
  });

  it('never calls a photo missing because the store was busy', async () => {
    assert.equal(await readFirst([says(429), says(429)]), 'busy');
    assert.equal(await readFirst([says(500), lost]), 'busy');
    assert.equal(await readFirst([]), 'busy');
    assert.equal(await readFirst([says(404)]), 'missing');
  });

  it('takes the photo from the second way when the first is refused or lost', async () => {
    for (const first of [says(429), says(403), lost]) assert.deepEqual(await readFirst([first, says(200, 'photo')]), new Uint8Array(Buffer.from('photo')));
  });
});

describe('the Merchant Center file’s photo and price', () => {
  const piece: FeedProduct = {
    id: 'p1',
    slug: 'kasavu-saree',
    name: 'Kasavu Cotton Saree',
    summary: null,
    product_type: 'clothing',
    region_slug: 'kerala',
    region_name: 'Kerala',
    category_name: 'Sarees',
    made_in_india: true,
    primary_image_path: 'products/p1/s/abc.jpg',
    store_variants: [{ price_cents: 1630, available: 3, heavy_cents: null }],
  };
  it('gives Google the photo itself, not the tile’s cut-out (D-259)', () => {
    const image = (path: string) => feedRow({ ...piece, primary_image_path: path }, 'https://iwc.test')!.split('\t')[HEADER.split('\t').indexOf('image_link')];
    assert.equal(image('products/p1/s/cut-4f9a1c-abc.jpg'), image('products/p1/s/abc.jpg'));
  });

  it('names a JPEG that ends as one, and the US price in US dollars', () => {
    const cells = feedRow(piece, 'https://iwc.test')!.split('\t');
    const at = (column: string): string => cells[HEADER.split('\t').indexOf(column)]!;
    assert.equal(at('image_link'), 'https://iwc.test/media/jpeg/product-media/products/p1/s/abc.w1200.jpg?w=1200');
    assert.ok(new URL(at('image_link')).pathname.endsWith('.jpg'));
    assert.equal(at('price'), '16.30 USD');
  });
});
