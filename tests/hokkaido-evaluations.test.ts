/** 北海道版: 評価一覧とバブル図（2026-12-26 追加） */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import type { EvaluationsFile } from '../types/pref-pages';
import * as ev from '../app/lib/evaluations';
import { buildLegend, buildSizeScale, toMapPoints } from '../app/lib/map-view';
import { prefYen } from '../app/lib/pref-format';

const { policies, items } = JSON.parse(gunzipSync(readFileSync('public/data/hokkaido-evaluations.json.gz')).toString('utf8')) as EvaluationsFile;
const map = ev.policyMap(policies);
const F = ev.EVALUATION_FILTER_DEFAULT;

test('施策121・事業2,257。施策の事業費の計は、調書のR8の予算額と一致する（調書自体が合わない0313を除く）', () => {
  assert.equal(policies.length, 121);
  assert.equal(map.size, 121);
  assert.equal(items.length, 2257);
  for (const p of policies) {
    const sum = items.filter(e => e.policies.some(q => q.code === p.code)).reduce((s, e) => s + (e.cost ?? 0), 0);
    assert.equal(sum, p.code === '0313' ? 856_977_000 : p.budgets[2], p.code);
  }
  assert.equal(map.get('0313')?.budgets[2], 848_573_000);
});

test('原本を見て書いた値: 施策0708と、その事業', () => {
  const p = map.get('0708')!;
  assert.deepEqual([p.name, p.bureau, p.rating, p.budgets], ['豊かな森づくりの推進', '水産林務部', '順調', [23_366_375_000, 23_523_013_000, 23_597_735_000]]);
  assert.deepEqual([p.indicators[0].target, p.indicators[0].actual, p.indicators[0].rate, p.indicators[0].goalYear], [['788', '797', '805'], ['777', '783', '786'], '97.6%', 'R23']);
  assert.equal(p.indicators.length, 3);
  const e = items.find(x => x.bureau === '水産林務部' && x.no === '0706')!;
  assert.deepEqual([e.name, e.cost, e.general, e.full, e.staff.total], ['森林整備等支援基金積立金', 820_972_000, 485_570_000, 821_822_000, 0.1]);
  assert.deepEqual(e.policies.map(x => x.code).sort(), ['0706', '0707', '0708']);
});

test('2つの部局が担当する施策0409の事業は、課の名前で部局が分かれる', () => {
  assert.equal(map.get('0409')?.bureau, '保健福祉部、道立病院局');
  assert.equal(items.find(e => e.name === '北海道保険給付等交付金')?.bureau, '保健福祉部');
  assert.ok(items.every(e => !e.bureau.includes('、') && (e.bureau === '道立病院局') === (e.division === '道立病院局')));
});

test('分布の棒は全事業を1回ずつ数え、記載なしと0円を区別する', () => {
  assert.equal(ev.AMOUNT_BINS.reduce((s, b) => s + ev.filterEvaluations(items, { ...F, bin: b.key }, map).length, 0), items.length);
  assert.equal(ev.filterEvaluations(items, { ...F, bin: 'none' }, map).length, items.filter(e => e.cost === null).length);
  assert.equal(ev.amountBin(0), 'zero');
  assert.equal(prefYen(null), '記載なし');
  for (const desc of [true, false]) assert.equal(ev.sortEvaluations(items, 'cost', desc, map).at(-1)?.cost, null);
});

test('絞り込み: 施策・判定・部局・対応の方針', () => {
  const own = ev.filterEvaluations(items, { ...F, policy: '0708' }, map);
  assert.equal(own.length, 79);
  assert.ok(ev.filterEvaluations(items, { ...F, ratings: ['やや遅れている'] }, map).every(e => ev.ratingsOf(e, map).includes('やや遅れている')));
  const none = ev.filterEvaluations(items, { ...F, directions: [ev.NO_DIRECTION] }, map);
  assert.ok(none.length > 0 && none.every(e => ev.directionsOf(e).length === 0));
  assert.ok(ev.filterEvaluations(items, { ...F, q: '新幹線' }, map).length > 0);
  const f = { ...F, q: '森', bureaus: ['水産林務部'], ratings: ['順調'], directions: ['記載なし'], category: '一般', policy: '0708', bin: '3', sort: 'staff' as const, desc: false, page: 2, detail: 5 };
  assert.deepEqual(ev.readEvaluationFilter(new URLSearchParams(ev.evaluationParams(f))), f);
});

test('バブル図: 位置は有限で、凡例の件数は全事業と一致する', () => {
  const points = toMapPoints(items);
  assert.ok(points.every(p => Number.isFinite(p.x) && Number.isFinite(p.y)));
  for (const mode of ['bureau', 'rating', 'direction', 'category'] as const) assert.equal(buildLegend(points, mode, map).reduce((s, e) => s + e.count, 0), items.length);
  for (const m of ['cost', 'general', 'full', 'staff'] as const) assert.ok(buildSizeScale(points, m).ticks.length > 0);
});
