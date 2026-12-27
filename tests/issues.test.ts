/** 北海道版「問題と対応案」（2026-12-26 追加） */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { COMPARED, COMPARISONS, GAP_2035, ISSUES_DATES, ISSUE_SOURCES, MEASURE_DEFAULTS, OUTLOOK, RATIOS, REVISIONS, TAX_BASE, estimateEffects } from '../app/lib/issues';
import { directionsOf } from '../app/lib/evaluations';
import { PRIMARY_PAGES, SECONDARY_PAGES } from '../components/navigation/pages';
import type { EvaluationsFile } from '../types/pref-pages';

const page = readFileSync('app/issues/page.tsx', 'utf8');
const yosan = JSON.parse(readFileSync('data/hokkaido/yosan.json', 'utf8'));

test('本文に書いた数字が、表の数字とほかの画面のデータに合う', () => {
  assert.deepEqual(OUTLOOK.map(o => o.year), Array.from({ length: 10 }, (_, i) => 2026 + i));
  assert.deepEqual([Math.min(...OUTLOOK.map(o => o.gap)), Math.max(...OUTLOOK.map(o => o.gap))], [460, 680]);
  assert.deepEqual([RATIOS.length, RATIOS.at(-1)], [15, [2040, 23.4]]);
  assert.deepEqual([...RATIOS].sort((a, b) => b[1] - a[1])[0], [2036, 24.1]);
  assert.ok(page.includes(`2035年度の不足${GAP_2035}億円`));
  const tax = yosan['2026'][0].rev.find((k: { name: string }) => k.name === '道税');
  const shohi = tax.kou.find((q: { name: string }) => q.name === '地方消費税').amount;
  assert.ok(Math.abs((tax.amount - shohi) / 100_000 - TAX_BASE) < 0.02);
  const { items } = JSON.parse(gunzipSync(readFileSync('public/data/hokkaido-evaluations.json.gz')).toString()) as EvaluationsFile;
  const paid = items.filter(e => (e.cost ?? 0) > 0);
  assert.ok(page.includes(`${paid.length.toLocaleString('ja-JP')}事業のうち${paid.filter(e => !directionsOf(e).length).length.toLocaleString('ja-JP')}事業`));
  const fund = JSON.parse(readFileSync('data/hokkaido/kikin.json', 'utf8')).find((f: { name: string }) => f.name === '財政調整基金');
  assert.equal(Math.round(fund.current / 100_000), 408);
});

test('試算: 何もしなければ不足がそのまま残り、強めるほど減り、積み立てを増やすと増える', () => {
  assert.equal(estimateEffects({ otherCosts: 0, tax: 0, reserve: 50 }).left, GAP_2035);
  const base = estimateEffects(MEASURE_DEFAULTS), strong = estimateEffects({ otherCosts: 20, tax: 2, reserve: 50 });
  assert.deepEqual([base.otherCosts, base.tax].map(Math.round), [95, 58]);
  assert.ok(base.left < GAP_2035 && strong.left < base.left && strong.left >= 0);
  assert.equal(estimateEffects({ ...MEASURE_DEFAULTS, reserve: 150 }).left, base.left + 100);
  assert.deepEqual([base.shortage2035, base.filledIn], [1690, 2069]);
  assert.deepEqual([estimateEffects({ ...MEASURE_DEFAULTS, reserve: 250 }).shortage2035, estimateEffects({ ...MEASURE_DEFAULTS, reserve: 250 }).filledIn], [0, 2035]);
});

test('日付・更新の記録・出典があり、主なビューの先頭に出る', () => {
  assert.match(ISSUES_DATES.writtenOn, /^\d{4}年\d{1,2}月\d{1,2}日$/);
  assert.ok(REVISIONS.length > 0 && COMPARISONS.every(c => c.values.length === COMPARED.length));
  assert.ok(ISSUE_SOURCES.flatMap(g => g.items).every(s => /^https:\/\/www\.(pref\.hokkaido\.lg|soumu\.go)\.jp\//.test(s.url)));
  assert.deepEqual(SECONDARY_PAGES.map(p => p.href), ['/affiliates']);
  assert.deepEqual(PRIMARY_PAGES.map(p => p.href), ['/issues', '/budget-sankey', '/project-bubble', '/quality', '/funds', '/analyze']);
});
