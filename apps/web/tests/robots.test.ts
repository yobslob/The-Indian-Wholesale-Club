import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import robots from '../app/robots';

type Rule = { userAgent?: string | string[]; allow?: string | string[]; disallow?: string | string[] };

const rules = robots().rules as Rule[];
const everyone = rules.find((r) => r.userAgent === '*');

describe('robots.txt (D-224: everything but a person’s own pages)', () => {
  /** Google's reading of the file: the longest rule that matches wins, and allow wins a tie. */
  const may = (bot: string, path: string): boolean => {
    const rule = rules.find((r) => r.userAgent !== '*' && [r.userAgent].flat().includes(bot)) ?? everyone!;
    const longest = (list: string | string[] | undefined): number =>
      Math.max(
        -1,
        ...[list ?? []].flat().flatMap((p) => {
          const re = new RegExp(`^${p.replace(/[.+?^{}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}`);
          return re.test(path) ? [p.length] : [];
        }),
      );
    return longest(rule.allow) >= longest(rule.disallow);
  };
  // search engines, assistants' search, AI training, SEO tools
  const BOTS = ['Googlebot', 'Bingbot', 'OAI-SearchBot', 'PerplexityBot', 'GPTBot', 'ClaudeBot', 'CCBot', 'AhrefsBot', 'PetalBot'];

  it('opens every page of the store to every crawler', () => {
    for (const bot of BOTS)
      for (const path of ['/', '/llms.txt', '/faq', '/guides/chai-at-home', '/recipes/dal-makhani', '/states/kerala', '/states/kerala/a-piece', '/states/kerala?type=food', '/food', '/food?category=sweets&state=kerala', '/clothing?for=women', '/food?category=sweets&min=5', '/search?q=x', '/api/browse?type=food'])
        assert.ok(may(bot, path), `${bot} ${path}`);
  });

  it('keeps a person’s own pages out, for every crawler', () => {
    for (const bot of BOTS)
      for (const path of ['/cart', '/checkout', '/account/saved', '/orders/IWC-1001', '/api/orders', '/api/measure']) assert.ok(!may(bot, path), `${bot} ${path}`);
  });

  it('never names the admin (D-006)', () => {
    assert.ok(!JSON.stringify(robots()).includes('admin'));
  });
});
