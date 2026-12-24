/**
 * scripts/live-audit.ts (D-233): looks at the live store every night as a customer sees it and fails when something is
 * wrong, so a mistake is found by us and not by a report. Read-only: about 20 GETs, one after the other, half a second
 * apart; the product feed gives the whole catalogue in one of them. The rules are packages/shared/src/audit/live.ts.
 *
 *   pnpm live:audit                                   # https://indianwholesaleclub.com
 *   pnpm live:audit http://localhost:3000 --least=0   # a local build (headers and counts differ there)
 *
 * .github/workflows/live-audit.yml runs it with scripts/domain-check.mjs; a failed run emails the founder (GitHub).
 */
import { appendFileSync } from 'node:fs';

import { checkFeed, checkPage, checkTogether, grouped, readFeed, type Finding, type LivePage } from '../packages/shared/src/audit';

const args = process.argv.slice(2);
const origin = new URL(args.find((a) => !a.startsWith('--')) ?? 'https://indianwholesaleclub.com').origin;
/** Fewer listings than this on the store means something took them off. */
const least = Number(args.find((a) => a.startsWith('--least='))?.slice(8) ?? 8000);

const PAGES = ['/', '/food', '/clothing', '/home-and-gifts', '/states', '/recipes', '/guides', '/faq', '/how-it-works', '/shipping', '/contact', '/about', '/privacy', '/terms'];

const wait = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

/** One GET; a busy or dropped answer is asked once more, so one bad second is not a failed night. */
async function get(path: string): Promise<{ status: number; headers: Record<string, string>; body: string }> {
  for (let again = 0; ; again += 1) {
    try {
      const res = await fetch(`${origin}${path}`, { headers: { 'user-agent': 'IWC-live-audit' }, signal: AbortSignal.timeout(40_000) });
      if (res.status < 500 || again > 0) return { status: res.status, headers: Object.fromEntries(res.headers), body: await res.text() };
    } catch (error) {
      if (again > 0) return { status: 0, headers: {}, body: String(error) };
    }
    await wait(5000);
  }
}

async function main(): Promise<void> {
  const found: Finding[] = [];
  const pages: LivePage[] = [];
  for (const path of PAGES) {
    const { status, headers, body } = await get(path);
    const page = { path, status, headers, html: body };
    pages.push(page);
    found.push(...checkPage(page));
    await wait(500);
  }
  found.push(...checkTogether(pages));

  const picture = /<meta\b[^>]*property="og:image"[^>]*content="([^"]+)"/i.exec(pages[0]!.html)?.[1];
  if (picture) {
    const { status, headers } = await get(new URL(picture, origin).pathname);
    if (status !== 200 || !headers['content-type']?.startsWith('image/')) found.push({ level: 'fail', where: '/', what: `its shared picture answers ${status}` });
  }

  const feed = await get('/feeds/google.tsv');
  const rows = feed.status === 200 ? readFeed(feed.body) : [];
  if (feed.status !== 200) found.push({ level: 'fail', where: '/feeds/google.tsv', what: `answers ${feed.status}` });
  else found.push(...checkFeed(rows, least));

  const all = grouped(found);
  const fails = all.filter((f) => f.level === 'fail');
  const lines = all.map((f) => `${f.level === 'fail' ? 'FAIL' : 'note'}  ${f.where}: ${f.what}`);
  const total = `${origin}: ${PAGES.length} pages and ${rows.length} listings read; ${fails.length} to fix, ${all.length - fails.length} notes`;
  console.log([...lines, '', total].join('\n'));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### ${total}\n\n${lines.map((l) => `- ${l}`).join('\n')}\n`);
  process.exitCode = fails.length > 0 ? 1 : 0;
}

void main();
