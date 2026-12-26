/** 北海道版: サンキー図の「関与団体」の列（2026-12-26 追加） */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import test from 'node:test';
import type { AffiliatesFile } from '@/types/pref-pages';
import { HOKKAIDO_PRESET_COLUMNS, UNIFIED_FILTER_DEFAULT, type UnifiedViewNode } from '@/types/unified-budget-view';
import { affiliateConnectors, affiliateNodes, affiliateYearFor, withAffiliates } from '@/app/lib/unified-budget/affiliates';

const load = (name: string) => JSON.parse(gunzipSync(readFileSync(`public/data/${name}.json.gz`)).toString());
const { items } = load('hokkaido-affiliates') as AffiliatesFile;
const source = JSON.parse(readFileSync('data/hokkaido/dantai.json', 'utf8')) as Array<{ kei: number[] }>;
const sum = (nodes: UnifiedViewNode[]) => nodes.reduce((s, n) => s + n.value, 0);
const kan = (name: string) => ({ id: `kan-${name}`, name, value: 1, type: 'ministry', details: { column: 'ministry', ministry: name } }) as UnifiedViewNode;

test('元データと照合できる', () => {
  assert.match(execFileSync(process.execPath, ['scripts/hokkaido/generate-hokkaido-pages.mjs', '--check'], { encoding: 'utf8' }), /照合OK affiliates[\s\S]*照合OK evaluations/);
});

test('3年度とも、2024年度の団体の数と合計が元データの決算と一致する', () => {
  for (const budget of [2024, 2025, 2026]) {
    assert.equal(affiliateYearFor(budget), 2024);
    const nodes = affiliateNodes(items, budget, UNIFIED_FILTER_DEFAULT);
    assert.equal(nodes.length, source.filter(d => d.kei[2] > 0).length);
    assert.equal(sum(nodes), source.reduce((s, d) => s + d.kei[2] * 1000, 0));
  }
  // 道が別のページで公表している総数: 78団体、令和6年度の補助金等額 21,341百万円（/sm/hdk/kannyodanntai.html）
  assert.equal(items.length, 78);
  assert.equal(Math.round(sum(affiliateNodes(items, 2026, UNIFIED_FILTER_DEFAULT)) / 1e6), 21_341);
  // 原本を見て書いた額: 北海道軽種馬振興公社の2024年度の補助金等合計
  assert.equal(affiliateNodes(items, 2026, UNIFIED_FILTER_DEFAULT)[0].value, 5_536_001_000);
});

test('はじめの表示に関与団体の列が入る', () => assert.equal(HOKKAIDO_PRESET_COLUMNS.full.at(-1), 'recipient'));

test('すべての団体が、3年度とも図にある款と結ばれる', () => {
  for (const year of [2024, 2025, 2026]) {
    const kans = load(`hokkaido-budget-${year}-initial-graph`).nodes.filter((n: { col: string }) => n.col === 'ministry').map((n: { name: string }) => kan(n.name));
    const nodes = affiliateNodes(items, year, UNIFIED_FILTER_DEFAULT);
    assert.equal(affiliateConnectors([...kans, ...nodes]).length, nodes.length);
  }
});

test('款と名前で絞り込め、会計の条件があるときは出さない', () => {
  const f = UNIFIED_FILTER_DEFAULT;
  const own = affiliateNodes(items, 2026, { ...f, ministries: ['農政費'] });
  assert.ok(own.length > 0 && own.every(n => n.details.affiliate?.department === '農政部'));
  assert.deepEqual(affiliateNodes(items, 2026, { ...f, nameQuery: 'いさりび' }).map(n => n.name), ['道南いさりび鉄道(株)']);
  assert.equal(affiliateNodes(items, 2026, { ...f, accountTypes: ['general'] }).length, 0);
});

test('款を選ぶとその団体が、団体を選ぶとその款だけが強調される', () => {
  const nodes = [kan('農政費'), kan('経済費'), ...affiliateNodes(items, 2026, UNIFIED_FILTER_DEFAULT)];
  const own = nodes.filter(n => n.details.affiliate?.kan === '農政費').map(n => n.id);
  assert.deepEqual([...withAffiliates(new Set(['kan-農政費']), 'kan-農政費', nodes)].sort(), ['kan-農政費', ...own].sort());
  assert.deepEqual([...withAffiliates(new Set([own[0]]), own[0], nodes)].sort(), ['kan-農政費', own[0]].sort());
});
