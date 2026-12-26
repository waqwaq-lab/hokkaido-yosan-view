import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { PAGES } from '../components/navigation/pages';
import { HOKKAIDO_BASES_BY_YEAR, hokkaidoGraphFileName, type UnifiedGraph } from '../types/unified-budget';
import { UNIFIED_FILTER_DEFAULT } from '../types/unified-budget-view';
import { applyFilter, collapseColumns, toViewGraph } from '../app/lib/unified-budget/transform';
import { cityColumns, cityRelatedIds, mergeMinistries, splitMinistriesByAccount } from '../app/lib/unified-budget/city-accounts';
import { BUDGET_SOURCES } from '../app/lib/city-sources';
import { SOURCE_URL } from '../app/lib/product';
import { BASE_PATH, isPagePath, pageUrl, withBase } from '../app/lib/site-url';

const years = Object.keys(HOKKAIDO_BASES_BY_YEAR).map(Number);
const load = (year: number): UnifiedGraph => JSON.parse(gunzipSync(readFileSync(`public/data/${hokkaidoGraphFileName(year)}.gz`)).toString('utf8'));
const find = (g: UnifiedGraph, id: string) => g.nodes.find(n => n.id === id);

test('元データと1円単位で照合できる', () => {
  const out = execFileSync(process.execPath, ['scripts/hokkaido/generate-hokkaido-graph.mjs', '--check'], { encoding: 'utf8' });
  assert.equal(out.match(/照合OK/g)?.length, years.length);
});

// 予算の要領に書かれた額（円）。データからではなく、原本を見て書いたもの
const ORIGINAL: Record<number, [string, number][]> = {
  2024: [['acct-general', 3_021_544_368_000], ['acct-sp-公債管理特別会計', 424_135_545_000], ['acct-sp-国民健康保険事業特別会計', 475_576_023_000]],
  2025: [['acct-general', 3_050_465_797_000], ['acct-sp-母子父子寡婦福祉資金貸付事業特別会計', 1_110_037_000], ['kan-公共下水道事業会計|資本的支出', 1_424_992_000]],
  2026: [
    ['acct-general', 3_168_109_306_000], ['revenue-acct-general|道税', 714_862_942_000], ['kan-一般会計|総合政策費', 92_166_032_000],
    ['kou-一般会計|総合政策費|交通政策費', 46_675_834_000], ['kan-母子父子寡婦福祉資金貸付事業特別会計|母子父子寡婦福祉資金貸付事業費', 450_138_000],
    ['kan-公共下水道事業会計|下水道事業費用', 1_548_626_000], ['revenue-acct-sp-苫小牧東部地域開発出資特別会計|財産収入', 647_629_000],
  ],
};

for (const year of years) {
  test(`${year}年度: 18会計がそろい、原本の額と一致し、資料に無い列は無い`, () => {
    const g = load(year);
    assert.equal(g.nodes.filter(n => n.col === 'account').length, 18);
    assert.deepEqual([...new Set(g.nodes.map(n => n.col))].sort(), ['account', 'ministry', 'revenue', 'section']);
    for (const [id, value] of ORIGINAL[year]) assert.equal(find(g, id)?.value, value, id);
    assert.equal(g.metadata.hasSpending, false);
    for (const d of g.metadata.documents ?? []) assert.ok(BUDGET_SOURCES.some(s => s.year === year && s.url === d.url));
  });

  test(`${year}年度: 会計・款・項の内訳が、別の会計と混ざらない`, () => {
    const view = toViewGraph(load(year));
    const split = splitMinistriesByAccount(view);
    const merged = mergeMinistries(split);
    const totals = (g: typeof view) => new Map(g.nodes.map(n => [n.id, n.value]).sort() as [string, number][]);
    assert.deepEqual(totals(merged), totals(view));
    assert.equal(merged.links.length, view.links.length);
    const sections = view.nodes.filter(n => n.details.column === 'section');
    for (const a of view.nodes.filter(n => n.details.column === 'account')) {
      const own = new Map(sections.filter(s => s.details.organization === a.name).map(s => [s.id, s.value]));
      const rows = cityColumns(split, a.id, 'down').get('section') ?? [];
      assert.equal(rows.length, own.size, a.name);
      for (const r of rows) assert.ok(Math.abs(r.value - (own.get(r.id) ?? -1)) < 1, `${a.name} ${r.name}`);
      assert.equal([...cityRelatedIds(view, split, a.id)].filter(id => id.startsWith('kou-')).length, own.size, `${a.name} の強調`);
    }
    // 款で絞り込んだとき、会計の額はその款の額になる
    const filtered = applyFilter(split, { ...UNIFIED_FILTER_DEFAULT, ministries: ['保健福祉費'] });
    assert.deepEqual(filtered.nodes.filter(n => n.details.column === 'account').map(n => n.name), ['一般会計']);
    assert.equal(filtered.nodes.find(n => n.id === 'acct-general')?.value, view.nodes.find(n => n.id === 'kan-一般会計|保健福祉費')?.value);
    // 「款→項」の表示でも、款と項の額は変わらない
    const two = mergeMinistries(collapseColumns(split, ['ministry', 'section']));
    for (const n of two.nodes) assert.ok(Math.abs(n.value - (view.nodes.find(v => v.id === n.id)?.value ?? -1)) < 1, n.id);
  });
}

test('会計の絞り込みは、一般・特別・企業を足すと全体に一致する', () => {
  const base = toViewGraph(load(2026));
  const total = (g: ReturnType<typeof applyFilter>) => Math.round(g.nodes.filter(n => n.details.column === 'section').reduce((s, n) => s + n.value, 0));
  const parts = (['general', 'special', 'enterprise'] as const).map(a => total(applyFilter(base, { ...UNIFIED_FILTER_DEFAULT, accountTypes: [a] })));
  assert.ok(parts.every(v => v > 0));
  assert.equal(parts.reduce((a, b) => a + b, 0), 4_205_837_704_000);
});

test('目と事業は、つながりが公表されている2026年度の総合政策費だけにある', () => {
  for (const year of years) {
    const withMoku = load(year).nodes.filter(n => n.pref?.moku);
    assert.equal(withMoku.length, year === 2026 ? 9 : 0);
    assert.ok(withMoku.every(n => n.ministry === '総合政策費'));
  }
  const programs = load(2026).nodes.flatMap(n => n.pref?.moku?.items.flatMap(m => m.programs) ?? []);
  assert.equal(programs.length, 60);
  assert.equal(programs.find(p => p.name === '北海道新幹線鉄道整備事業費負担金')?.amount, 42_680_187_000);
});

test('公開する画面に、元の運営者の連絡先・フォーム・解析が残っていない', () => {
  for (const f of ['app/page.tsx', 'app/layout.tsx', 'app/terms/page.tsx', 'app/privacy/page.tsx', 'components/legal/LegalLinks.tsx', 'components/legal/LegalDocument.tsx', 'components/navigation/AppHeader.tsx', 'components/navigation/PageNavMenu.tsx']) {
    assert.doesNotMatch(readFileSync(f, 'utf8'), /support@team-mir|docs\.google\.com|GoogleAnalytics|AiAssistant/, f);
  }
  const credit = readFileSync('components/legal/LegalLinks.tsx', 'utf8');
  assert.match(credit, /このサイトは市民向けの非公式な解説ページです。正式な数字は北海道の予算書・決算書などの公表資料を、議決の内容は北海道議会の会議録・議決結果をご確認ください。/);
  assert.match(credit, /AGPL-3\.0/);
});

const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? files(`${dir}/${e.name}`) : [`${dir}/${e.name}`]);
const code = ['app', 'client', 'components', 'lib', 'types'].flatMap(files).filter(f => /\.tsx?$/.test(f));

test('札幌市のデータ・文言・住所が残っていない（途中の版の表示と、改造の記録だけを許す）', () => {
  assert.deepEqual(files('public').filter(f => !/^public\/(data\/hokkaido-|downloads\/hokkaido\/)/.test(f)), []);
  assert.deepEqual(files('data').filter(f => !f.startsWith('data/hokkaido/')), []);
  for (const f of code) {
    const text = readFileSync(f, 'utf8').split('\n').filter(l => /札幌|sapporo|市民税|市税|市債|市の(?!民)|市が/i.test(l) && !/札幌市版/.test(l) && !/SAPPORO_(?:URL|PRODUCT_NAME)/.test(l));
    assert.deepEqual(text, [], f);
  }
});

test('メニューの画面はすべてあり、API を呼ばず、外部へ送信しない', () => {
  for (const p of PAGES) assert.ok(existsSync(`app${p.href}/page.tsx`), p.href);
  assert.ok(!existsSync('app/api'));
  for (const f of code) assert.doesNotMatch(readFileSync(f, 'utf8'), /fetch\(\s*[`'"](?:\/api\/|https?:)|sendBeacon|XMLHttpRequest|team-mir\.ai/, f);
});

test('公開場所の住所: データと画面の住所に、リポジトリの名前が付く', () => {
  assert.equal(withBase('/data/x.json'), '/hokkaido-yosan-view/data/x.json');
  assert.equal(pageUrl('/budget-sankey'), 'https://waqwaq-lab.github.io/hokkaido-yosan-view/budget-sankey/');
  for (const p of ['/hokkaido-yosan-view/budget-sankey', '/hokkaido-yosan-view/budget-sankey/']) assert.ok(isPagePath(p, '/budget-sankey'));
  if (SOURCE_URL !== null) assert.equal(SOURCE_URL, `https://github.com/waqwaq-lab${BASE_PATH}`);
  // next/link 以外で、サイトのいちばん上からの住所を直書きしない（GitHub Pages では別の場所を指す）
  for (const f of code) assert.doesNotMatch(readFileSync(f, 'utf8'), /fetch\(\s*[`'"]\/|<a\s[^>]*href=["']\/|(?:push|replace)State\([^)]*['"`]\/|<img\s[^>]*src=["']\//, f);
});
