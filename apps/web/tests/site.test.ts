import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { storeJsonLd } from '../lib/json-ld';
import { INFO_LINKS, mediaUrl, safeNextPath, SOCIAL_LINKS } from '../lib/site';

describe('safeNextPath (no open redirects after sign-in)', () => {
  it('keeps same-site paths', () => {
    assert.equal(safeNextPath('/account/orders', '/account'), '/account/orders');
  });

  it('rejects other sites and protocol-relative URLs', () => {
    for (const bad of [
      'https://evil.example',
      '//evil.example',
      '/\\evil.example',
      'javascript:alert(1)',
      '',
      null,
    ]) {
      assert.equal(safeNextPath(bad, '/account'), '/account', String(bad));
    }
  });
});

describe('storefront links (D-006)', () => {
  it('never link to the admin', () => {
    assert.ok(INFO_LINKS.every((l) => !l.href.startsWith('/admin')));
  });
});

describe('mediaUrl', () => {
  it("builds the photo's address on the site (D-140) and encodes path segments", () => {
    assert.equal(mediaUrl('products/a b/1.jpg'), '/media/product-media/products/a%20b/1.jpg');
    assert.equal(mediaUrl('products/a/s/1.jpg'), '/media/s/product-media/products/a/s/1.jpg');
  });
});

describe('the profiles (D-258)', () => {
  it('are clean, lasting addresses: https, no share link, no tracking', () => {
    for (const { href } of SOCIAL_LINKS) {
      const url = new URL(href);
      assert.equal(url.protocol, 'https:');
      assert.ok(!url.pathname.startsWith('/share'), href);
      assert.deepEqual([...url.searchParams.keys()].filter((k) => k !== 'id'), [], href);
    }
  });

  it('are the store’s own in what search engines and assistants read', () => {
    const { '@graph': graph } = storeJsonLd() as { '@graph': { '@type': string; sameAs?: string[] }[] };
    assert.deepEqual(graph.find((n) => n['@type'] === 'OnlineStore')?.sameAs, SOCIAL_LINKS.map((s) => s.href));
  });
});
