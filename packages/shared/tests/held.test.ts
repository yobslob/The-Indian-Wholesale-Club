import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { HELD_WORDS } from '../src/admin';

describe('what the gate found, in words (D-233)', () => {
  const sql = readFileSync(new URL('../../../supabase/migrations/20261223090000_quality_gate.sql', import.meta.url), 'utf8');
  const judge = sql.slice(sql.indexOf('create function public._listing_problems('), sql.indexOf('create function public._is_meat('));
  const codes = [...judge.matchAll(/v_bad \|\| '([a-z_]+)'::text/g)].map((m) => m[1]!);
  it('every code the database gives has its words, and none is left over', () => {
    assert.ok(codes.length >= 8);
    assert.deepEqual([...new Set(codes)].sort(), Object.keys(HELD_WORDS).sort());
  });
  it('only a shop’s name cannot be approved, as the database says (D-003)', () => {
    assert.deepEqual(Object.entries(HELD_WORDS).filter(([, w]) => !w.approvable).map(([k]) => k), ['shop_name']);
  });
});
