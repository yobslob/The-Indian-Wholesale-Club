/** D-250: the country a visitor is shown, from the connection and the device's clock. */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { visitorCountry, visitorHere } from '../lib/visitor-country';

const OPEN = ['ae', 'au', 'ca', 'de', 'gb', 'my', 'nl', 'sg', 'us', 'is'];
const WINTER = new Date('2026-12-29T04:00:00Z');
const SUMMER = new Date('2026-07-01T04:00:00Z');

describe('where a visitor is', () => {
  const cases: [string, string, string, string | null][] = [
    ['at home in Singapore', 'sg', 'Asia/Singapore', 'sg'],
    ['Singapore behind a US VPN or office network', 'us', 'Asia/Singapore', 'sg'],
    ['Singapore, no country from the connection', '', 'Asia/Singapore', 'sg'],
    ['Malaysia on the Singapore clock', 'my', 'Asia/Singapore', 'my'],
    ['the Netherlands on the Berlin clock', 'nl', 'Europe/Berlin', 'nl'],
    ['Dubai with a US address', 'us', 'Asia/Dubai', 'ae'],
    ['an American with a Singapore address', 'sg', 'America/New_York', 'us'],
    ['an old name for a zone', 'us', 'Singapore', 'sg'],
    ['a browser that hides its zone', 'us', 'UTC', 'us'],
    ['a browser that says Reykjavik to everyone', 'sg', 'Atlantic/Reykjavik', 'sg'],
    ['no zone', 'de', '', 'de'],
    ['not a zone', 'de', 'Nowhere/Town', 'de'],
    ['India, where IWC does not sell', 'in', 'Asia/Kolkata', null],
    ['India behind a US VPN', 'us', 'Asia/Kolkata', 'us'],
    ['nothing known', '', '', null],
  ];
  for (const [name, ip, zone, want] of cases)
    it(name, () => {
      assert.equal(visitorCountry(ip, zone, OPEN, WINTER), want);
      assert.equal(visitorCountry(ip, zone, OPEN, SUMMER), want);
    });
});

describe('the country named over Home, sold to or not (D-256)', () => {
  const cases: [string, string, string, string | null][] = [
    ['India', 'in', 'Asia/Kolkata', 'in'],
    ['India by its old name for the zone', 'in', 'Asia/Calcutta', 'in'],
    ['India, no country from the connection', '', 'Asia/Kolkata', 'in'],
    ['South Korea, closed', 'kr', 'Asia/Seoul', 'kr'],
    ['an open country is the one its prices are', 'au', 'Australia/Sydney', 'au'],
    ['Singapore behind an Indian address', 'in', 'Asia/Singapore', 'sg'],
    ['not a country', 'zz', 'UTC', null],
    ['nothing known', '', '', null],
  ];
  for (const [name, ip, zone, want] of cases) it(name, () => assert.equal(visitorHere(ip, zone, OPEN, WINTER), want));
});
