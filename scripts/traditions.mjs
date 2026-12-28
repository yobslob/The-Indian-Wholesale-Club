// catalogue/traditions.csv -> SQL for product_traditions (D-247). It only prints: read it, then run it where you mean to.
//   node scripts/traditions.mjs > traditions.sql
// One line per piece and tradition: slug, tradition (hindu, muslim, christian, sikh, jain, buddhist, parsi, jewish) and what on the
// piece says so. A piece that serves several gets a line for each; one that serves any (a plain diya, incense) gets none.
import { readFileSync } from 'node:fs';

const KNOWN = ['hindu', 'muslim', 'christian', 'sikh', 'jain', 'buddhist', 'parsi', 'jewish'];
const text = readFileSync(new URL('../catalogue/traditions.csv', import.meta.url), 'utf8').replace(/\r/g, '').trim();
const quote = (v) => `'${v.replaceAll("'", "''")}'`;
const rows = text.split('\n').slice(1).map((line, i) => {
  const cells = [...line.matchAll(/(?:^|,)(?:"((?:[^"]|"")*)"|([^,]*))/g)].map((m) => (m[1] ?? m[2] ?? '').replaceAll('""', '"').trim());
  const [slug, tradition, because] = cells;
  if (!slug || !because || !KNOWN.includes(tradition)) throw new Error(`traditions.csv line ${i + 2}: needs a slug, one of ${KNOWN.join(', ')}, and a reason`);
  return `  (${quote(slug)}, ${quote(`faith-${tradition}`)}, ${quote(because)})`;
});
console.log(`insert into public.product_traditions (product_id, tradition, because)
select p.id, v.tradition, v.because
from (values
${rows.join(',\n')}
) v(slug, tradition, because)
join public.products p on p.slug = v.slug
on conflict (product_id, tradition) do update set because = excluded.because;`);
