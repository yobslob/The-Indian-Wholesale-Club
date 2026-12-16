#!/usr/bin/env node
/**
 * scripts/build-country-maps.mjs: the map the flight lands on, one small SVG per country IWC sells in
 * (apps/web/public/maps/<code>.svg; apps/web/features/visuals/flight-art.tsx; D-224).
 *
 * Source: Natural Earth 1:10m `ne_10m_admin_1_states_provinces.geojson` (public domain, 39 MB; not kept in the repo):
 *   https://github.com/nvkelso/natural-earth-vector/tree/master/geojson
 *   node scripts/build-country-maps.mjs <path to it> [code …]
 * The country list is the migrations' own (ship_countries, open). The US keeps its drawing from us-atlas (founder
 * 2026-10-30, "US border outlined in states"): its lakes are cut out, which Natural Earth's are not. `us.svg` is never written here.
 *
 * Each map: the country's outline and the lines between its states or provinces (its regions where it has more than
 * MOST_PARTS), its mainland and the islands near it, projected equal-area round its own middle, simplified and fitted to
 * 300 × 190. Borders the store draws one way: Crimea in Ukraine, one Cyprus, one Somalia, and India's northern border as
 * the store's own map of India has it (India's official one), so China's map ends there. Dependency-free.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const [file, ...only] = process.argv.slice(2);
if (!file) throw new Error('usage: node scripts/build-country-maps.mjs <ne_10m_admin_1_states_provinces.geojson> [code …]');

const WIDTH = 300;
const HEIGHT = 190;
const EDGE = 3; // room for half the line's width
/** How fine a coast is drawn and the smallest island kept, in output units: coarser until the outline stops being a blot (Canada, Norway). */
const DETAIL = [[0.75, 1.6], [1.2, 3], [1.8, 6], [2.4, 8]];
const MOST_OUTLINE = 2600; // characters
const MOST_PARTS = 60;

const features = JSON.parse(readFileSync(file, 'utf8')).features;
const sql = readFileSync(path.join(root, 'supabase/migrations/20261129090000_world_prices.sql'), 'utf8');
const open = [...sql.matchAll(/\('([A-Z]{2})', '[A-Z]{3}', '(?:[^']|'')*',.*?(true|false)\)/g)].flatMap((m) => (m[2] === 'true' ? [m[1]] : []));

// ---------------------------------------------------------------- which pieces are whose

const FRENCH = { GF: 'FR-GF', GP: 'FR-GP', MQ: 'FR-MQ', YT: 'FR-YT', RE: 'FR-RE' };
const APART = new Set([...Object.values(FRENCH), 'NO-21', 'NO-X01~', 'NL-BQ1', 'NL-BQ2', 'NL-BQ3']);
const iso = (f) => f.properties.iso_3166_2 ?? '';
const OWN = {
  ...Object.fromEntries(Object.entries(FRENCH).map(([code, id]) => [code, (f) => iso(f) === id])),
  BQ: (f) => iso(f).startsWith('NL-BQ'),
  SJ: (f) => iso(f) === 'NO-21',
  CX: (f) => f.properties.name === 'Christmas Island',
  CC: (f) => f.properties.name === 'Cocos (Keeling) Islands',
  UA: (f) => f.properties.iso_a2 === 'UA' || ['UA-43', 'UA-40'].includes(iso(f)),
  CY: (f) => f.properties.iso_a2 === 'CY' || ['CYN', 'CNM'].includes(f.properties.adm0_a3),
  SO: (f) => f.properties.iso_a2 === 'SO' || f.properties.adm0_a3 === 'SOL',
  KZ: (f) => f.properties.iso_a2 === 'KZ' || f.properties.adm0_a3 === 'KAB',
};
const piecesOf = (code) => features.filter(OWN[code] ?? ((f) => f.properties.iso_a2 === code && !APART.has(iso(f))));

/** The states as they are, or the country's regions where there would be too many lines to read; '' joins them all. */
function partOf(list) {
  if (list.length <= MOST_PARTS) return (f) => f.properties.adm1_code;
  const key = ['region', 'geonunit'].find((k) => {
    const named = list.filter((f) => f.properties[k]).length;
    const n = new Set(list.map((f) => f.properties[k])).size;
    return named > list.length * 0.8 && n >= 3 && n <= 30;
  });
  // the Turkish provinces have no regions in the file: a thin net of 81 still reads on a country that wide
  return key ? (f) => f.properties[key] || 'other' : list.length <= 90 ? (f) => f.properties.adm1_code : () => '';
}

const keyOf = (p) => `${p[0].toFixed(6)},${p[1].toFixed(6)}`;
const ringsOf = (f) => (f.geometry.type === 'Polygon' ? f.geometry.coordinates : f.geometry.coordinates.flat());
const outersOf = (f) => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates[0]] : f.geometry.coordinates.map((p) => p[0]));

// ---------------------------------------------------------------- projection

const RAD = Math.PI / 180;
/** Longitudes counted from `mid`, so a country across the date line (Fiji, Kiribati, New Zealand) stays in one piece. */
const near = (lon, mid) => ((((lon - mid) % 360) + 540) % 360) - 180;
/** Lambert's azimuthal equal-area round [lon, lat], y down. */
function projection([lon0, lat0]) {
  const s0 = Math.sin(lat0 * RAD), c0 = Math.cos(lat0 * RAD);
  return ([lon, lat]) => {
    const l = near(lon, lon0) * RAD, s = Math.sin(lat * RAD), c = Math.cos(lat * RAD);
    const k = Math.sqrt(2 / Math.max(1e-9, 1 + s0 * s + c0 * c * Math.cos(l)));
    return [k * c * Math.sin(l), -k * (c0 * s - s0 * c * Math.cos(l))];
  };
}
const ringArea = (r) => Math.abs(r.reduce((sum, p, i) => sum + p[0] * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * p[1], 0) / 2);
const boxOf = (pts) => pts.reduce((b, [x, y]) => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)], [Infinity, Infinity, -Infinity, -Infinity]);
const gap = (a, b) => Math.hypot(Math.max(0, a[0] - b[2], b[0] - a[2]), Math.max(0, a[1] - b[3], b[1] - a[3]));

/** How far from the main land an island may lie (of the land's own size) and still be drawn. */
const REACH = { ...Object.fromEntries(['MV', 'MH', 'FM', 'KI', 'TV', 'SC', 'TO', 'VU', 'SB', 'FJ', 'BS', 'CV', 'KM', 'PW', 'TK', 'CK', 'PF', 'WF', 'MP', 'TC', 'KY', 'FO', 'VG', 'VI', 'VC', 'GD', 'AG', 'BQ', 'AX', 'NC', 'IO', 'CC', 'SH', 'ST', 'AS', 'GG', 'PN'].map((c) => [c, 1.2])), GQ: 0.6, NO: 0.05, NZ: 0.2, EC: 0.3, CL: 0.1, ZA: 0.1, AU: 0.1, CR: 0.1, CO: 0.1, VE: 0.1, HN: 0.1, YE: 0.15, JP: 0.05 };

/** The outer rings joined into landmasses: states that share a corner are one land. */
function lands(list) {
  const rings = list.flatMap(outersOf);
  const root = rings.map((_, i) => i);
  const top = (i) => (root[i] === i ? i : (root[i] = top(root[i])));
  const seen = new Map();
  rings.forEach((ring, i) => {
    for (const p of ring) {
      const k = keyOf(p);
      if (seen.has(k)) root[top(i)] = top(seen.get(k));
      else seen.set(k, i);
    }
  });
  const groups = new Map();
  rings.forEach((ring, i) => groups.set(top(i), [...(groups.get(top(i)) ?? []), ring]));
  return [...groups.values()];
}

/** The country as drawn: its biggest land and what lies near it. Returns the projection and a test for a drawn point. */
function mainland(list, code) {
  const all = lands(list);
  const size = (land) => land.reduce((sum, ring) => sum + ringArea(ring) * Math.cos(ring[0][1] * RAD), 0);
  const biggest = all.reduce((best, land) => (size(land) > size(best) ? land : best));
  const lon = biggest[0][0][0];
  const b0 = boxOf(biggest.flat().map(([x, y]) => [lon + near(x, lon), y]));
  const project = projection([(b0[0] + b0[2]) / 2, (b0[1] + b0[3]) / 2]);
  const boxes = all.map((land) => boxOf(land.flat().map(project)));
  let box = boxes[all.indexOf(biggest)];
  const reach = REACH[code] ?? 0.22;
  // a second half of the country is always drawn: New Zealand's North Island, Malaysia's peninsula
  const half = all.map((land) => size(land) > size(biggest) * 0.15);
  const left = new Set(boxes.keys());
  for (let grew = true; grew; ) {
    grew = false;
    const most = Math.max(box[2] - box[0], box[3] - box[1]);
    for (const i of left) {
      const b = boxes[i];
      const next = [Math.min(box[0], b[0]), Math.min(box[1], b[1]), Math.max(box[2], b[2]), Math.max(box[3], b[3])];
      // one step never makes the map half as big again: a chain of islets must not shrink the land to a dot
      if (!(half[i] && gap(box, b) < most) && (gap(box, b) > most * reach || Math.max(next[2] - next[0], next[3] - next[1]) > most * (reach > 1 ? 3 : 1.5))) continue;
      left.delete(i);
      grew = grew || next.some((n, j) => n !== box[j]);
      box = next;
    }
  }
  const pad = Math.max(box[2] - box[0], box[3] - box[1]) * 0.002;
  return { project, inside: ([x, y]) => x >= box[0] - pad && x <= box[2] + pad && y >= box[1] - pad && y <= box[3] + pad };
}

// ---------------------------------------------------------------- lines

/** Every edge of the pieces with the parts on its two sides: one part = the outline, two = a line inside, the same = none. */
function edgesOf(list, part) {
  const edges = new Map();
  for (const f of list)
    for (const ring of ringsOf(f))
      for (let i = 1; i < ring.length; i += 1) {
        const a = keyOf(ring[i - 1]), b = keyOf(ring[i]);
        if (a === b) continue;
        const id = a < b ? `${a}|${b}` : `${b}|${a}`;
        const e = edges.get(id) ?? { a: ring[i - 1], b: ring[i], parts: [] };
        e.parts.push(part(f));
        edges.set(id, e);
      }
  return [...edges.values()].flatMap((e) =>
    e.parts.length === 1 ? [{ ...e, inner: false }] : new Set(e.parts).size > 1 ? [{ ...e, inner: true }] : [],
  );
}

const inRing = ([x, y], ring) => {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
};

/** Ladakh and Jammu & Kashmir from the store's own map of India (DataMeet), back in degrees. */
function indiaNorth() {
  const map = JSON.parse(readFileSync(path.join(root, 'packages/shared/src/india-map/india-map.json'), 'utf8'));
  const [, , w, h] = map.viewBox.split(' ').map(Number);
  // the drawing's scale, from India's own ends: 6.755° to 37.08° north, its east end at 97.41° (build-india-map.mjs)
  const s = h / (37.08 - 6.755), sx = s * Math.cos(23 * RAD);
  return ['ladakh', 'jammu-and-kashmir'].flatMap((slug) =>
    map.paths[slug].split('M').slice(1).map((d) => {
      const n = d.match(/-?\d*\.?\d+/g).map(Number);
      const ring = [];
      for (let i = 0, x = 0, y = 0; i + 1 < n.length; i += 2) {
        x += n[i];
        y += n[i + 1];
        ring.push([97.41 - (w - x) / sx, 37.08 - y / s]);
      }
      return ring;
    }),
  );
}

/** China's western edge on India's official border: its lines inside Ladakh go, Ladakh's own edge takes their place. */
function endAtIndia(edges, list) {
  const claims = indiaNorth();
  const isIndia = (p) => claims.some((r) => inRing(p, r));
  const china = list.flatMap(outersOf);
  const isChina = (p) => china.some((r) => inRing(p, r));
  const kept = edges.filter((e) => !isIndia(e.a) && !isIndia(e.b));
  const line = claims.map((r) => r.filter(isChina)).sort((x, y) => y.length - x.length)[0];
  // where the outline was cut: the points a dropped line shared with a kept one
  const still = new Set(kept);
  const cut = new Set(edges.filter((e) => !e.inner && !still.has(e)).flatMap((e) => [keyOf(e.a), keyOf(e.b)]));
  const loose = kept.filter((e) => !e.inner).flatMap((e) => [e.a, e.b]).filter((p) => cut.has(keyOf(p)));
  const closest = (p) => loose.reduce((best, q) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(best[0] - p[0], best[1] - p[1]) ? q : best));
  const whole = [closest(line[0]), ...line, closest(line.at(-1))];
  return [...kept, ...whole.slice(1).map((b, i) => ({ a: whole[i], b, inner: false }))];
}

/** Edges joined into lines that end only where lines meet, so two states' shared corner stays one point. */
function chains(edges) {
  const at = new Map();
  for (const e of edges) for (const p of [e.a, e.b]) at.set(keyOf(p), [...(at.get(keyOf(p)) ?? []), e]);
  const used = new Set();
  const isEnd = (k) => {
    const here = at.get(k);
    return here.length !== 2 || here[0].inner !== here[1].inner;
  };
  const walk = (start, from) => {
    const line = [from];
    let e = start, p = from;
    while (e && !used.has(e)) {
      used.add(e);
      p = keyOf(e.a) === keyOf(p) ? e.b : e.a;
      line.push(p);
      if (isEnd(keyOf(p))) break;
      e = at.get(keyOf(p)).find((x) => !used.has(x));
    }
    return { line, inner: start.inner };
  };
  const lines = [];
  for (const [k, list] of at) if (isEnd(k)) for (const e of list) if (!used.has(e)) lines.push(walk(e, keyOf(e.a) === k ? e.a : e.b));
  for (const e of edges) if (!used.has(e)) lines.push(walk(e, e.a));
  return lines;
}

function simplify(pts, tolerance) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = keep[pts.length - 1] = 1;
  const closed = Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < 1e-9;
  const stack = [[0, pts.length - 1]];
  if (closed) {
    // a ring starts and ends on one point: split it at the point farthest from there
    const far = pts.reduce((best, p, i) => (Math.hypot(p[0] - pts[0][0], p[1] - pts[0][1]) > Math.hypot(pts[best][0] - pts[0][0], pts[best][1] - pts[0][1]) ? i : best), 0);
    if (far === 0) return [];
    keep[far] = 1;
    stack.splice(0, 1, [0, far], [far, pts.length - 1]);
  }
  while (stack.length) {
    const [s, e] = stack.pop();
    const [x1, y1] = pts[s], [x2, y2] = pts[e];
    const len = Math.hypot(x2 - x1, y2 - y1);
    let far = -1, best = tolerance;
    for (let i = s + 1; i < e; i += 1) {
      const d = len < 1e-9 ? Math.hypot(pts[i][0] - x1, pts[i][1] - y1) : Math.abs((x2 - x1) * (y1 - pts[i][1]) - (x1 - pts[i][0]) * (y2 - y1)) / len;
      if (d > best) [best, far] = [d, i];
    }
    if (far > 0) {
      keep[far] = 1;
      stack.push([s, far], [far, e]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

// ---------------------------------------------------------------- the drawing

const r = (n) => Math.round(n * 2) / 2; // half units: crisp enough, short
/** Relative points: about half the text of absolute ones. */
function pathOf(lines) {
  return lines
    .map((pts) => {
      const q = pts.map(([x, y]) => [r(x), r(y)]).filter((p, i, all) => i === 0 || p[0] !== all[i - 1][0] || p[1] !== all[i - 1][1]);
      if (q.length < 2) return '';
      return `M${q[0].join(' ')}l${q.slice(1).map((p, i) => [p[0] - q[i][0], p[1] - q[i][1]].join(' ')).join(' ')}`.replace(/ -/g, '-');
    })
    .join('');
}

/** The store's paper colour on the season's night, the only place the flight flies (globals.css, .hc-sky). */
const svg = (w, h, inner, outline) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" fill="none" stroke="#fffdf8" stroke-linejoin="round" stroke-linecap="round">` +
  (inner ? `<path d="${inner}" stroke-width="1.3" stroke-opacity=".5"/>` : '') +
  `<path d="${outline}" stroke-width="2.6"/></svg>\n`;

const out = path.join(root, 'apps/web/public/maps');
mkdirSync(out, { recursive: true });
const done = [];
const missing = [];
for (const code of only.length ? only.map((c) => c.toUpperCase()) : open) {
  if (code === 'US') continue;
  const list = piecesOf(code);
  if (list.length === 0) {
    missing.push(code);
    continue;
  }
  const { project, inside } = mainland(list, code);
  let edges = edgesOf(list, partOf(list));
  if (code === 'CN') edges = endAtIndia(edges, list);
  const lines = chains(edges)
    .map((l) => ({ ...l, line: l.line.map(project) }))
    .filter((l) => l.line.every(inside));
  const box = boxOf(lines.flatMap((l) => l.line));
  const k = Math.min((WIDTH - 2 * EDGE) / (box[2] - box[0]), (HEIGHT - 2 * EDGE) / (box[3] - box[1]));
  const fit = lines.map((l) => {
    const pts = l.line.map(([x, y]) => [(x - box[0]) * k + EDGE, (y - box[1]) * k + EDGE]);
    const b = boxOf(pts);
    return { inner: l.inner, pts, size: Math.max(b[2] - b[0], b[3] - b[1]) };
  });
  const small = fit.filter((l) => !l.inner && l.size < 1.6);
  // an atoll nation (the Maldives, the Seychelles) is its dots: the line's round end draws each
  const dots = (REACH[code] ?? 0) > 1 ? [...new Set(small.map((l) => `M${Math.round(l.pts[0][0])} ${Math.round(l.pts[0][1])}h0`))].join('') : '';
  const drawn = DETAIL.map(([tolerance, least]) => pathOf(fit.filter((l) => !l.inner && l.size >= least).map((l) => simplify(l.pts, tolerance))));
  const outline = (drawn.find((d) => d.length <= MOST_OUTLINE) ?? drawn.at(-1)) + dots;
  const inner = pathOf(fit.filter((l) => l.inner).map((l) => simplify(l.pts, DETAIL[0][0])));
  const w = Math.ceil((box[2] - box[0]) * k + 2 * EDGE), h = Math.ceil((box[3] - box[1]) * k + 2 * EDGE);
  const text = svg(w, h, inner, outline);
  writeFileSync(path.join(out, `${code.toLowerCase()}.svg`), text);
  done.push([code, text.length]);
}
const sizes = done.map(([, n]) => n).sort((a, b) => a - b);
console.log(`${done.length} maps, ${Math.round(sizes.reduce((a, b) => a + b, 0) / 1024)} KB in all, the middle one ${sizes[sizes.length >> 1]} bytes, the biggest ${done.sort((a, b) => b[1] - a[1]).slice(0, 5).map(([c, n]) => `${c} ${n}`).join(', ')}`);
if (missing.length) console.log('no drawing for:', missing.join(' '));
