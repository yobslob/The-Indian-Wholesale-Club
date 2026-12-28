import assert from 'node:assert/strict';
import { test } from 'node:test';

import { colors } from '../theme';

const lum = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
const ratio = (a: string, b: string): number => {
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
};

test('every text colour is AA on every ground it is used on', () => {
  for (const text of ['ink', 'ink-muted', 'positive', 'caution', 'danger'] as const)
    for (const ground of ['canvas', 'surface', 'paper'] as const)
      assert.ok(ratio(colors[text], colors[ground]) >= 4.5, `${text} on ${ground}: ${ratio(colors[text], colors[ground]).toFixed(2)}`);
  assert.ok(ratio(colors['on-brand'], colors.brand) >= 4.5);
  assert.ok(ratio(colors.canvas, colors['brand-deep']) >= 7);
  for (const text of ['brand'] as const) for (const ground of ['canvas', 'surface', 'paper'] as const) assert.ok(ratio(colors[text], colors[ground]) >= 4.5);
  assert.ok(ratio(colors.positive, colors['positive-soft']) >= 4.5);
  // the outline of a field or a button (WCAG 1.4.11)
  for (const ground of ['canvas', 'paper'] as const) assert.ok(ratio(colors.edge, colors[ground]) >= 3, `edge on ${ground}`);
});
