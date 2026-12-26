/**
 * 「自分で分析する」で配る CSV と説明を作る(2026-12-26 北海道版で追加)。
 *   data/hokkaido/*.json → public/downloads/hokkaido/*.csv、readme.txt(data/hokkaido/readme.template.txt に行数を入れる)
 * 書いた CSV を読み戻し、元データの合計と突き合わせる。--check は書き出さず、保存済みのものと同じかを確かめる。
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const root = new URL('../../', import.meta.url);
const json = name => JSON.parse(readFileSync(new URL(`data/hokkaido/${name}.json`, root), 'utf8'));
const check = process.argv.includes('--check');
const fail = m => { throw new Error(`照合NG: ${m}`); };
const same = (a, b, m) => { if (a !== b) fail(`${m}: ${a} と ${b}`); };

const cell = v => { const s = v === null || v === undefined ? '' : String(v).replace(/\n/g, ' '); return /[",]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s; };
const toCsv = (head, rows) => '\uFEFF' + [head, ...rows].map(r => { same(r.length, head.length, '列の数'); return r.map(cell).join(','); }).join('\r\n') + '\r\n';
function parse(text) {
  const rows = []; let row = [], c = '', q = false;
  for (let i = 1; i < text.length; i++) { const ch = text[i]; if (q) { if (ch === '"' && text[i + 1] === '"') { c += '"'; i++; } else if (ch === '"') q = false; else c += ch; } else if (ch === '"') q = true; else if (ch === ',') { row.push(c); c = ''; } else if (ch === '\n') { row.push(c.replace(/\r$/, '')); rows.push(row); row = []; c = ''; } else c += ch; }
  return rows.slice(1);
}
const total = (rows, i) => rows.reduce((s, r) => s + Number(r[i] || 0), 0);
const files = {};
const counts = {};
function put(name, head, rows, verify) {
  const text = toCsv(head, rows), back = parse(text);
  same(back.length, rows.length, `${name} の行数`);
  back.forEach((r, i) => r.forEach((v, k) => same(v, rows[i][k] === null || rows[i][k] === undefined ? '' : String(rows[i][k]).replace(/\n/g, ' '), `${name} ${i + 1}行`)));
  verify(back);
  files[name] = text; counts[name] = rows.length;
}

const yosan = json('yosan'), sogo = json('sogo_2026'), hyoka = json('hyoka'), kikin = json('kikin'), dantai = json('dantai');
const kindOf = a => a.gian === 1 ? '一般会計' : a.gian <= 13 ? '特別会計' : '企業会計';
put('yosan_kou_3nen.csv', ['年度', '会計の種類', '会計', '歳入・歳出', '款', '項', '当初予算額_千円', '原本のページ'],
  Object.entries(yosan).flatMap(([y, A]) => A.flatMap(a => [['歳入', a.rev], ['歳出', a.exp]].flatMap(([side, list]) => list.flatMap(k => k.kou.map(q => [Number(y), kindOf(a), a.name, side, k.name, q.name, q.amount, q.page]))))),
  rows => { for (const [y, A] of Object.entries(yosan)) for (const [side, k] of [['歳入', 'tr'], ['歳出', 'te']]) same(total(rows.filter(r => r[0] === y && r[3] === side), 6), A.reduce((s, a) => s + a[k], 0), `${y}年度の${side}`); });
put('yosan_sogoseisaku_2026.csv', ['項', '目', '事業', '当初予算額_千円', '原本のページ'],
  sogo.flatMap(k => k.moku.flatMap(m => m.jigyo.map(j => [k.name, m.name, j.name, j.amount, j.page]))), rows => same(total(rows, 3), 92166032, '総合政策費'));
const policy = new Map(hyoka.policies.map(p => [p.code, p]));
put('jigyo.csv', ['番号', '部局', '課', '道の整理番号', '事業名', '概要', '経費区分', '2026年度事業費_千円', 'うち一般財源_千円', '前年度からの繰越事業費_千円', '人員_本庁', '人員_出先機関', '人員_計', 'フルコスト_千円', '施策コード', '施策名', '施策の総合判定（道の判定）', '対応の方針（道の一次政策評価）', '原本のURL'],
  hyoka.items.map((e, i) => { const ps = e.policies.map(p => policy.get(p.code)); return [i + 1, e.bureau, e.division, e.no, e.name, e.summary, e.category, e.cost, e.general, e.carry, e.hq, e.branch, e.staff, e.full,
    ps.map(p => p.code).join('／'), ps.map(p => p.name).join('／'), ps.map(p => p.rating).join('／'), e.policies.map(p => p.direction || '記載なし').join('／'), `${ps[0].url}#page=${e.policies[0].page}`]; }),
  rows => { for (const p of hyoka.policies) same(total(rows.filter(r => r[14].split('／').includes(p.code)), 7), p.code === '0313' ? 856977 : p.yosan[2], `施策${p.code}`); });
put('shisaku.csv', ['施策コード', '施策名', '部局', '課', '総合判定（道の判定）', '2024年度予算額_千円', '2025年度予算額_千円', '2026年度予算額_千円', '施策の目標', '現状と課題', '今年度の取組', '実績と成果', '今後の対応方針', '原本のURL'],
  hyoka.policies.map(p => [p.code, p.name, p.bureau, p.divisions, p.rating, ...p.yosan, p.goal, p.issues, p.actions, p.results, p.plans.join(' '), p.url]),
  rows => same(total(rows, 7), hyoka.policies.reduce((s, p) => s + p.yosan[2], 0), '施策の予算額'));
put('shisaku_shihyo.csv', ['施策コード', '施策名', '指標', 'めざす向き', '単位', '年度1', '目標値1', '実績値1', '年度2', '目標値2', '実績値2', '年度3（直近）', '目標値3', '実績値3', '最終目標の年度', '最終目標', '達成率', '判定（道の判定）'],
  hyoka.policies.flatMap(p => p.indicators.map(x => [p.code, p.name, x.name, x.direction, x.unit, ...[0, 1, 2].flatMap(k => [x.years[k], x.target[k], x.actual[k]]), x.goalYear, x.goal, x.rate, x.grade])), () => {});
put('kikin.csv', ['基金', '区分', '設置', '目的', '2024年度末の残高_千円', '2025年度末の残高_千円', '2025年度の運用益金_千円', '管理の形態'],
  kikin.map(f => [f.name, { adjust: '財源の調整に使える3基金', debt: '特別会計の減債基金', purpose: '特定の目的の基金' }[f.kind], f.since, f.purpose, f.previous, f.current, f.income, f.form]),
  rows => { same(total(rows, 4), 437053930, '基金 2024'); same(total(rows, 5), 445175064, '基金 2025'); });
put('dantai.csv', ['年度', '団体番号', '団体', '団体の種類', '担当部', '担当課', '道の出資・出えんの割合_%', '補助金_千円', '交付金_千円', '負担金_千円', '委託料_千円', '合計_千円', '貸付金_千円（合計に含まない）', '原本のURL'],
  dantai.flatMap(d => [0, 1, 2].map(i => [2022 + i, d.no, d.name, d.form, d.bu, d.ka, d.share, d.hojo[i], d.kofu[i], d.futan[i], d.itaku[i], d.kei[i], d.kashi[i], `${d.url}#page=${d.page}`])),
  rows => same(total(rows.filter(r => r[0] === '2024'), 11), 21340525, '関与団体 2024'));

const readme = readFileSync(new URL('data/hokkaido/readme.template.txt', root), 'utf8').replace(/\r\n/g, '\n').replace(/\{([\w.]+)\}/g, (_, f) => `${(counts[f] ?? fail(`知らないファイル ${f}`)).toLocaleString('ja-JP')}行`);
for (const f of Object.keys(counts)) if (!readme.includes(`- ${f}：`)) fail(`説明に ${f} が無い`);
files['readme.txt'] = readme.replace(/\n/g, '\r\n');
const dir = new URL('public/downloads/hokkaido/', root);
for (const [name, text] of Object.entries(files)) {
  if (check) { if (readFileSync(new URL(name, dir), 'utf8') !== text) fail(`${name} が元データと違う(作り直しが必要)`); } else writeFileSync(new URL(name, dir), text);
  console.log(`照合OK ${name}${counts[name] ? ` ${counts[name]}行` : ''}`);
}
const extra = readdirSync(dir).filter(f => !(f in files)); if (extra.length) fail(`余分なファイル ${extra}`);
