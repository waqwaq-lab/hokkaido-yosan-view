/**
 * 北海道(道庁)の当初予算(data/hokkaido/yosan.json、千円)を、サンキー図の統合グラフの形
 * (types/unified-budget.ts の UnifiedGraph、円)に変換し、元データの合計と 1 円単位で照合する。
 *
 * 2026-12-26 北海道版で追加(札幌市版の generate-sapporo-graph.mjs をもとに作り直した)。
 *
 * - 予算の要領(議会に出した予算)は「款・項」までなので、列は 歳入の款 → 会計 → 歳出の款 → 項。
 *   目と事業は、部の資料でつながりが公表されている 2026年度の総合政策費だけ、項の説明に入れる(推測で結ばない)。
 * - 款は会計ごとに別の点にする(一般会計の公債費と公債管理特別会計の公債費は別のもの)。
 * - 他年度の金額は、会計・款・項の名前が完全に一致するものだけを並べる(似た名前では結ばない)。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';

const YEARS = [2024, 2025, 2026];
const root = new URL('../../', import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const SOURCE = read('data/hokkaido/yosan.json');
const SOGO = read('data/hokkaido/sogo_2026.json');

const DOCS = {
  2024: { url: 'https://www.pref.hokkaido.lg.jp/fs/1/1/3/5/1/3/6/7/_/r6-1-1.pdf', title: '令和6年度予算の要領（第1回定例会）' },
  2025: { url: 'https://www.pref.hokkaido.lg.jp/fs/1/3/0/7/7/2/2/6/_/r7-1-1.pdf', title: '令和7年度予算の要領（第1回定例会）' },
  2026: { url: 'https://www.pref.hokkaido.lg.jp/fs/1/3/0/9/9/9/5/7/_/r8-1-1.pdf', title: '令和8年度予算の要領（第1回定例会）' },
};
const SOGO_DOC = {
  url: 'https://www.pref.hokkaido.lg.jp/fs/1/3/1/6/1/8/3/0/_/1%E4%BB%A4%E5%92%8C8%E5%B9%B4%E5%BA%A6%E7%B7%8F%E5%90%88%E6%94%BF%E7%AD%96%E9%83%A8%E4%BA%88%E7%AE%97%E6%A6%82%E8%A6%81.pdf',
  title: '令和8年度総合政策部予算概要',
};
/** 総額(千円)。読み取りとは別に、資料の総額をここに書いて照合する */
const GENERAL_TOTAL = { 2024: 3021544368, 2025: 3050465797, 2026: 3168109306 };

const GENERAL = '一般会計';
const accountType = a => (a.gian === 1 ? 'general' : a.gian <= 13 ? 'special' : 'enterprise');
const accountId = a => (a.gian === 1 ? 'acct-general' : `acct-${a.gian <= 13 ? 'sp' : 'co'}-${a.name}`);
const shortAccount = name => name.replace(/(特別|事業)?会計$/, '');
const withAccount = (label, account) => (account === GENERAL ? label : `${label}（${shortAccount(account)}）`);
const revenueKind = (name, a) => (name === '道税' ? 'tax' : name === '道債' ? 'bond' : name === '繰入金' && a.gian !== 1 ? 'internal-transfer' : 'other');

const key = (...parts) => parts.join('|');
const amounts = new Map();
const put = (k, year, value) => {
  if (!amounts.has(k)) amounts.set(k, {});
  if (amounts.get(k)[year] !== undefined) throw new Error(`${year}年度: 鍵が重複しています: ${k}`);
  amounts.get(k)[year] = value * 1000;
};
for (const y of YEARS) for (const a of SOURCE[y]) for (const side of ['rev', 'exp']) for (const kan of a[side]) {
  put(key(side, a.name, kan.name), y, kan.amount);
  for (const kou of kan.kou) put(key(side, a.name, kan.name, kou.name), y, kou.amount);
}
const history = k => YEARS.map(year => ({ year, amount: amounts.get(k)?.[year] ?? null }));

function build(year) {
  const doc = DOCS[year];
  const nodes = [];
  const edges = [];
  const page = p => `${doc.url}#page=${p}`;
  const sum = rows => rows.reduce((t, r) => t + r.amount * 1000, 0);
  for (const a of SOURCE[year]) {
    const type = accountType(a);
    const base = { accountType: type, organization: a.name };
    nodes.push({ id: accountId(a), col: 'account', name: a.name, ...base, value: sum(a.exp), revenueAmount: sum(a.rev), revenueBasis: 'initial', sourceUrl: page(a.p) });
    for (const kan of a.rev) {
      const id = `revenue-${accountId(a)}|${kan.name}`;
      nodes.push({
        id, col: 'revenue', name: withAccount(kan.name, a.name), ...base, value: kan.amount * 1000, revenueAmount: kan.amount * 1000,
        revenueKind: revenueKind(kan.name, a), revenueCategory: kan.name, revenueBasis: 'initial', sourceUrl: page(kan.page),
        pref: { page: kan.page, sourceTitle: doc.title, history: history(key('rev', a.name, kan.name)), items: kan.kou.map(q => ({ name: q.name, amount: q.amount * 1000 })) },
      });
      edges.push({ source: id, target: accountId(a), value: kan.amount * 1000 });
    }
    for (const kan of a.exp) {
      const ministry = withAccount(kan.name, a.name);
      const kanId = `kan-${key(a.name, kan.name)}`;
      nodes.push({
        id: kanId, col: 'ministry', name: ministry, ...base, ministry, value: kan.amount * 1000, sourceUrl: page(kan.page),
        pref: { page: kan.page, sourceTitle: doc.title, history: history(key('exp', a.name, kan.name)) },
      });
      edges.push({ source: accountId(a), target: kanId, value: kan.amount * 1000 });
      for (const kou of kan.kou) {
        const id = `kou-${key(a.name, kan.name, kou.name)}`;
        const detail = year === 2026 && a.gian === 1 && kan.name === '総合政策費' ? SOGO.find(k => k.name === kou.name) : undefined;
        nodes.push({
          id, col: 'section', name: withAccount(kou.name, a.name), ...base, ministry, sectionName: kou.name, value: kou.amount * 1000, sourceUrl: page(kou.page),
          pref: {
            page: kou.page, sourceTitle: doc.title, history: history(key('exp', a.name, kan.name, kou.name)),
            ...(detail ? { moku: {
              sourceUrl: `${SOGO_DOC.url}#page=${detail.page}`, sourceTitle: SOGO_DOC.title, page: detail.page,
              items: detail.moku.map(m => ({ name: m.name, amount: m.amount * 1000, programs: m.jigyo.map(j => ({ name: j.name, amount: j.amount * 1000 })) })),
            } } : {}),
          },
        });
        edges.push({ source: kanId, target: id, value: kou.amount * 1000 });
      }
    }
  }
  const gross = nodes.filter(n => n.col === 'account').reduce((t, n) => t + n.value, 0);
  const count = col => nodes.filter(n => n.col === col).length;
  const zero = { rs: 0, transfer: 0, debt: 0, 'local-transfer': 0, reserve: 0, personnel: 0, 'non-program': 0, unmatched: 0, outside: 0 };
  return {
    metadata: {
      budgetYear: year, basis: 'initial', basisLabel: '当初予算', rsMeasureLabel: '当初予算', rsSheetYear: year,
      hasSpending: false, rsAmountKind: 'budget', basisBudgetType: '当初予算', eraLabel: `令和${year - 2018}年度`, unit: 'yen',
      generatedAt: '2026-12-26T00:00:00+09:00',
      totals: { gross, transfer: 0, net: gross, rsLinked: 0, rsProgram: 0, outside: 0, scaledDown: 0, byKind: zero, agency: 0, overviewNet: null },
      counts: {
        revenue: count('revenue'), account: count('account'), ministry: count('ministry'), organization: 0, section: count('section'), koumoku: 0,
        program: 0, 'program-spending': 0, recipient: 0, award: 0, edges: edges.length, scaledEdges: 0,
      },
      collapsedAccounts: [], notes: [],
      documents: year === 2026 ? [doc, SOGO_DOC] : [doc],
    },
    nodes, edges,
  };
}

/** 元データ・資料の総額と 1 円単位で照合する。1 つでも違えば書き出さない */
function verify(year, graph) {
  const problems = [];
  const same = (label, actual, expected) => { if (actual !== expected) problems.push(`${label}: ${actual} ≠ ${expected}`); };
  const byId = new Map(graph.nodes.map(n => [n.id, n]));
  same('点の重複', byId.size, graph.nodes.length);
  const inflow = new Map(), outflow = new Map();
  for (const e of graph.edges) {
    if (!byId.has(e.source) || !byId.has(e.target)) problems.push(`つながり先が無い: ${e.source} → ${e.target}`);
    outflow.set(e.source, (outflow.get(e.source) ?? 0) + e.value);
    inflow.set(e.target, (inflow.get(e.target) ?? 0) + e.value);
  }
  for (const n of graph.nodes) {
    if (!Number.isSafeInteger(n.value) || n.value <= 0) problems.push(`額が正の整数でない: ${n.id}`);
    if (n.col !== 'section') same(`${n.id} 流出`, outflow.get(n.id), n.value);
    if (n.col === 'account') same(`${n.id} 歳入`, inflow.get(n.id), n.revenueAmount);
    else if (n.col !== 'revenue') same(`${n.id} 流入`, inflow.get(n.id), n.value);
    if (n.pref) same(`${n.id} 推移`, n.pref.history.find(h => h.year === year).amount, n.value);
    if (n.pref?.items) same(`${n.id} 項の計`, n.pref.items.reduce((t, i) => t + i.amount, 0), n.value);
    if (n.pref?.moku) {
      same(`${n.id} 目の計`, n.pref.moku.items.reduce((t, i) => t + i.amount, 0), n.value);
      for (const m of n.pref.moku.items) same(`${n.id} ${m.name} 事業の計`, m.programs.reduce((t, i) => t + i.amount, 0), m.amount);
    }
  }
  for (const a of SOURCE[year]) {
    const node = byId.get(accountId(a));
    same(`${a.name} 歳出`, node?.value, a.te * 1000);
    same(`${a.name} 歳入`, node?.revenueAmount, a.tr * 1000);
  }
  same('一般会計の総額(歳出)', byId.get('acct-general').value, GENERAL_TOTAL[year] * 1000);
  same('一般会計の総額(歳入)', byId.get('acct-general').revenueAmount, GENERAL_TOTAL[year] * 1000);
  same('会計の数', graph.metadata.counts.account, 18);
  if (year === 2026) same('目・事業のある項', graph.nodes.filter(n => n.pref?.moku).length, SOGO.length);
  const gross = graph.metadata.totals.gross;
  for (const col of ['account', 'ministry', 'section']) same(`${col} の列の合計`, graph.nodes.filter(n => n.col === col).reduce((t, n) => t + n.value, 0), gross);
  if (problems.length) throw new Error(`${year}年度の照合に失敗:\n${problems.slice(0, 20).join('\n')}`);
  const c = graph.metadata.counts;
  console.log(`${year}年度 照合OK 全会計 ${gross.toLocaleString()}円 / 歳入の款${c.revenue} 会計${c.account} 歳出の款${c.ministry} 項${c.section}`);
}

for (const year of YEARS) {
  const graph = build(year);
  verify(year, graph);
  const json = JSON.stringify(graph);
  const file = new URL(`public/data/hokkaido-budget-${year}-initial-graph.json`, root);
  if (process.argv.includes('--check')) {
    if (gunzipSync(readFileSync(new URL(`${file}.gz`))).toString('utf8') !== json) throw new Error(`${year}年度: 保存済みのデータが元データと違います（作り直しが必要）`);
    continue;
  }
  writeFileSync(file, json);
  writeFileSync(new URL(`${file}.gz`), gzipSync(json, { level: 9 }));
}
