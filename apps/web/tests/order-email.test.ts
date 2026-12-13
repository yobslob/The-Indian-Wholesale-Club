import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { orderShipmentSchema } from '@repo/db/store';

import { adminNewOrderHtml, adminNewOrderSubject } from '../lib/email/admin-new-order';
import { homeGiftEmail } from '../lib/email/home-gift';
import {
  escapeHtml,
  orderConfirmationHtml,
  orderConfirmationSubject,
} from '../lib/email/order-confirmation';

import type { EmailContext } from '../lib/email/frame';
import type { OrderDetail } from '@repo/db/store';

const ctx: EmailContext = {
  siteName: 'The Indian Wholesale Club',
  siteUrl: 'https://iwc.example',
  supportEmail: 'help@example.com',
  photo: (path) => `https://iwc.example/_next/image?url=${encodeURIComponent(path)}&w=128&q=75`,
};

const order: OrderDetail = {
  order: {
    id: '00000000-0000-4000-8000-000000000001',
    order_number: 'IWC-260928-ABCDEF0123',
    email: 'asha@example.com',
    customer_status: 'confirmed',
    est_delivery_from: '2026-10-30',
    est_delivery_to: '2026-11-04',
    subtotal_cents: 5000,
    discount_cents: 500,
    shipping_cents: 900,
    tax_cents: 432,
    total_cents: 5832,
    currency: 'USD',
    payment_status: 'paid',
    shipping_address: {
      fullName: 'Asha <Rao>',
      line1: '1 Main St',
      city: 'Edison',
      state: 'NJ',
      zipCode: '08817',
    },
    tracking_number: null,
    carrier: null,
    created_at: '2026-09-28T10:00:00Z',
    shipping_method: 'standard',
    refunded_cents: 0,
    home_gift_cents: 0,
  },
  items: [
    {
      id: '00000000-0000-4000-8000-000000000002',
      order_id: '00000000-0000-4000-8000-000000000001',
      product_id: null,
      product_name: 'Kasavu mundu',
      variant_label: 'Free size',
      region_name: 'Kerala',
      quantity: 1,
      unit_price_cents: 5000,
      total_price_cents: 5000,
      status: 'active',
      image_path: 'products/p1/kasavu.jpg',
    },
  ],
  events: [],
  shipments: [],
  actions: null,
  home_gift: null,
  saving: null,
};

describe('order confirmation email (storefront.md §Emails)', () => {
  const html = orderConfirmationHtml(order, ctx);

  it('D-154, D-187: two shipments, each with its date and its pieces, the first named as food', () => {
    const snack = { ...order.items[0]!, id: '00000000-0000-4000-8000-000000000003', product_name: 'Banana chips' };
    const two = orderConfirmationHtml(
      {
        ...order,
        items: [...order.items, snack],
        shipments: [
          { seq: 1, kind: 'food', status: 'open', est_delivery_from: '2026-10-30', est_delivery_to: '2026-10-30', shipping_cents: 300,
            carrier: null, tracking_number: null, shipped_at: null, item_ids: [snack.id] },
          { seq: 2, kind: 'standard', status: 'open', est_delivery_from: '2026-11-03', est_delivery_to: '2026-11-07', shipping_cents: 600,
            carrier: null, tracking_number: null, shipped_at: null, item_ids: [order.items[0]!.id] },
        ],
      },
      ctx,
    );
    assert.match(two, /Shipment 1 \(food\)<\/strong> · Arrives by Fri, Oct 30/);
    assert.match(two, /Shipment 2<\/strong> · Arrives Nov 3 – Nov 7/);
    assert.ok(two.indexOf('Banana chips') < two.indexOf('Shipment 2'));
    assert.doesNotMatch(two, /Estimated delivery/);
  });

  it('shows the order number, the delivery window from the order (D-008) and the totals', () => {
    assert.match(html, /IWC-260928-ABCDEF0123/);
    assert.match(html, /Oct 30 – Nov 4/);
    assert.match(html, /\$58\.32/);
    assert.match(html, /Kasavu mundu/);
    assert.match(html, /Kerala/);
  });

  it('D-094: the frame, a photo of each piece, the footer, fonts and logo from our own site', () => {
    assert.match(html, /https:\/\/iwc\.example\/email\/logo\.png/);
    assert.ok(html.includes('https://iwc.example/_next/image?url=products%2Fp1%2Fkasavu.jpg&amp;w=128&amp;q=75'));
    assert.ok(html.includes('https://iwc.example/orders/lookup'));
    assert.ok(html.includes('https://iwc.example/shipping-returns'));
    assert.ok(html.includes('https://iwc.example/contact'));
    assert.match(html, /These emails are about your order only\./);
    assert.match(html, /help@example\.com/);
    assert.ok(html.includes('https://iwc.example/orders/IWC-260928-ABCDEF0123'));
    assert.doesNotMatch(html, /googleapis|gstatic/);
  });

  it('escapes customer-entered text', () => {
    assert.match(html, /Asha &lt;Rao&gt;/);
    assert.doesNotMatch(html, /<Rao>/);
    assert.equal(escapeHtml(`"'&`), '&quot;&#39;&amp;');
  });

  it('says nothing about operations (D-003)', () => {
    for (const word of ['vendor', 'shop', 'pickup', 'cycle', 'payout', 'export', 'COO']) {
      assert.doesNotMatch(html.toLowerCase(), new RegExp(`\\b${word.toLowerCase()}`), word);
    }
  });

  it('has a subject with the order number', () => {
    assert.equal(orderConfirmationSubject(order), "Home's on the way: order IWC-260928-ABCDEF0123");
  });
});

describe("the admins' new-order email (D-140, A1)", () => {
  it('says what was paid, where it goes and opens the order in the admin', () => {
    assert.equal(adminNewOrderSubject(order), 'New order IWC-260928-ABCDEF0123: 1 piece, $58.32');
    const html = adminNewOrderHtml(order, ctx);
    assert.match(html, /going to Edison, NJ/);
    assert.match(html, /Kasavu mundu/);
    assert.ok(html.includes('https://iwc.example/admin/orders?q=IWC-260928-ABCDEF0123'));
  });
});

describe('old orders still draw (D-187)', () => {
  const shipment = {
    seq: 1,
    status: 'open',
    est_delivery_from: '2026-10-30',
    est_delivery_to: '2026-10-30',
    shipping_cents: 300,
    carrier: null,
    tracking_number: null,
    shipped_at: null,
    item_ids: [],
  };

  it("a shipment the database answers as 'quick' reads as food; an Express one stays Express", () => {
    assert.equal(orderShipmentSchema.parse({ ...shipment, kind: 'quick' }).kind, 'food');
    assert.equal(orderShipmentSchema.parse({ ...shipment, kind: 'food' }).kind, 'food');
    assert.equal(orderShipmentSchema.parse({ ...shipment, kind: 'express' }).kind, 'express');
  });

  it('an Express order keeps its word, and an order with no shipments lists its pieces', () => {
    const html = orderConfirmationHtml({ ...order, order: { ...order.order, shipping_method: 'express' }, shipments: [] }, ctx);
    assert.match(html, /Express shipping/);
    assert.match(html, /Estimated delivery/);
    assert.match(html, new RegExp(order.items[0]!.product_name));
  });
});

describe("a saving's gift that became Coins (D-208, D-222)", () => {
  const coins = { ...order, saving: { save_cents: 425, outcome: 'coins' as const, credited: true, taken_back: false, gift_failed: true } };

  it("the desk's couldn't send blames the UPI", () => {
    const mail = homeGiftEmail('home_gift_failed', coins, ctx)!;
    assert.match(mail.subject, /couldn't send your saving home/);
    assert.match(mail.html, /UPI didn(&#39;|')t take it/);
  });

  it('Send home switched off says so, with the Coins, and never blames the UPI', () => {
    const mail = homeGiftEmail('home_gift_failed', coins, ctx, true)!;
    assert.equal(mail.subject, 'Your saving is in your Coins');
    assert.match(mail.html, /stopped sending savings home/);
    assert.match(mail.html, /425 Coins/);
    assert.doesNotMatch(mail.html, /UPI/);
  });
});
