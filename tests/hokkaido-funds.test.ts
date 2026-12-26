/** 北海道版: 基金と関与団体の一覧（2026-12-26 追加） */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import type { AffiliatesFile, FundsFile } from '../types/pref-pages';
import * as fd from '../app/lib/funds';
import * as af from '../app/lib/affiliates';

const load = <T,>(name: string): T => JSON.parse(gunzipSync(readFileSync(`public/data/hokkaido-${name}.json.gz`)).toString('utf8'));
const funds = load<FundsFile>('funds').items;
const affiliates = load<AffiliatesFile>('affiliates').items;

test('基金: 29件で、原本の合計欄と一致し、3つの区分に分かれる', () => {
  assert.equal(funds.length, 29);
  assert.deepEqual(fd.fundTotals(funds), { previous: 437_053_930_000, current: 445_175_064_000 });
  const count = (k: string) => funds.filter(f => f.kind === k).length;
  assert.deepEqual([count('adjust'), count('debt'), count('purpose')], [3, 3, 23]);
  // 原本を見て書いた額
  assert.equal(funds.find(f => f.name === '財政調整基金')?.current, 40_825_164_000);
  const retire = funds.find(f => f.name === '職員等退職手当基金')!;
  assert.deepEqual([retire.previous, retire.current, retire.since], [2_213_000, 11_075_216_000, '2023年4月']);
});

test('基金: 前年度末が0円なら増減率を出さず最後に並べ、増減で絞り込める', () => {
  const o = { q: '', change: '' as const, sort: 'rate' as const, desc: true };
  assert.equal(fd.listFunds(funds, o).at(-1)?.previous, 0);
  const all = (['up', 'down', 'same'] as const).map(change => fd.listFunds(funds, { ...o, change }).length);
  assert.equal(all.reduce((a, b) => a + b, 0), 29);
  assert.ok(fd.listFunds(funds, { ...o, q: '空港' }).some(f => f.name === '航空振興基金'));
});

test('関与団体: 合計が道の公表総数と合い、種類・名前で絞り込める', () => {
  assert.equal(affiliates.length, 78);
  assert.deepEqual(af.affiliateTotals(affiliates).map(af.paymentTotal), [31_377_195_000, 27_415_436_000, 21_340_525_000]);
  const base = { q: '', kind: '' as const, sort: 'current' as const, desc: true };
  assert.equal(af.listAffiliates(affiliates, base)[0].name, '(一社)北海道軽種馬振興公社');
  assert.ok(af.listAffiliates(affiliates, { ...base, kind: 'consign' }).every(a => a.payments.some(p => p.consign > 0)));
  assert.equal(af.listAffiliates(affiliates, { ...base, kind: 'none' }).length, affiliates.filter(a => a.payments.every(p => af.paymentTotal(p) === 0)).length);
  assert.ok(af.listAffiliates(affiliates, { ...base, q: '農政部' }).every(a => a.department === '農政部'));
});
