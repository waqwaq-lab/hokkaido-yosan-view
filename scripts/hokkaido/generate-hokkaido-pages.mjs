/**
 * サンキー図以外のデータを作る(2026-12-26 北海道版で追加)。元データは千円、画面用は円。
 *   data/hokkaido/dantai.json           → public/data/hokkaido-affiliates.json(.gz)   関与団体
 *   data/hokkaido/kikin.json            → public/data/hokkaido-funds.json(.gz)        基金
 *   data/hokkaido/{hyoka,map}.json      → public/data/hokkaido-evaluations.json(.gz)  評価一覧・バブル図
 * 内訳と合計を突き合わせ、合わなければ止まる。--check は書き出さず、保存済みのものと同じかを確かめる。
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';

const root = new URL('../../', import.meta.url);
const SOURCE = JSON.parse(readFileSync(new URL('data/hokkaido/dantai.json', root), 'utf8'));
const GENERAL_KAN = new Set(JSON.parse(readFileSync(new URL('data/hokkaido/yosan.json', root), 'utf8'))[2026][0].exp.map(k => k.name));
/** 担当の部 → 名前が対応する一般会計の款。目印の点線に使うだけで、その款から払ったという意味ではない */
const KAN = {
  総務部: '総務費', 総合政策部: '総合政策費', 環境生活部: '環境生活費', 保健福祉部: '保健福祉費', 経済部: '経済費',
  農政部: '農政費', 水産林務部: '水産林務費', 建設部: '建設費', 教育庁: '教育費', 警察本部: '警察費',
};
const fail = message => { throw new Error(`照合NG: ${message}`); };

const items = SOURCE.map(d => {
  const kan = KAN[d.bu];
  if (!kan || !GENERAL_KAN.has(kan)) fail(`${d.name} の担当部 ${d.bu}`);
  const payments = [0, 1, 2].map(i => {
    if (d.hojo[i] + d.kofu[i] + d.futan[i] + d.itaku[i] !== d.kei[i] || d.kei[i] + d.kashi[i] !== d.sokei[i]) fail(`${d.name} の内訳`);
    return { subsidy: d.hojo[i] * 1000, grant: d.kofu[i] * 1000, share: d.futan[i] * 1000, consign: d.itaku[i] * 1000, loan: d.kashi[i] * 1000 };
  });
  return { id: d.no, name: d.name, form: d.form, department: d.bu, division: d.ka, kan, ratio: d.share, url: d.url, page: d.page, payments };
});
if (items.length !== 78 || new Set(items.map(i => i.id)).size !== 78) fail(`団体の数 ${items.length}`);

// ── 基金 ──
const funds = JSON.parse(readFileSync(new URL('data/hokkaido/kikin.json', root), 'utf8'))
  .map((f, i) => ({ id: i + 1, ...f, previous: f.previous * 1000, current: f.current * 1000, income: f.income * 1000 }));
{
  // 財政状況 第158号の第23表の合計欄(千円)
  const total = k => funds.reduce((s, f) => s + f[k], 0);
  if (funds.length !== 29 || total('previous') !== 437_053_930_000 || total('current') !== 445_175_064_000 || total('income') !== 1_445_716_000) fail('基金の合計');
}

// ── 基本評価調書 ──
const HYOKA = JSON.parse(readFileSync(new URL('data/hokkaido/hyoka.json', root), 'utf8'));
const MAP = JSON.parse(readFileSync(new URL('data/hokkaido/map.json', root), 'utf8'));
const yen = v => v === null ? null : v * 1000;
const policies = HYOKA.policies.map(({ yosan, ...p }) => ({ ...p, budgets: yosan.map(yen) }));
const evaluations = HYOKA.items.map(({ hq, branch, staff, cost, general, carry, full, ...e }, i) => ({
  id: i + 1, ...e, cost: yen(cost), general: yen(general), carry: yen(carry), full: yen(full), staff: { hq, branch, total: staff }, x: MAP[i][0], y: MAP[i][1],
}));
{
  if (MAP.length !== evaluations.length) fail('配置の件数(layout-hyoka.mjs を動かし直す)');
  const codes = new Set(policies.map(p => p.code));
  if (policies.length !== 121 || codes.size !== 121) fail('施策の数');
  if (evaluations.some(e => !e.policies.length || e.policies.some(p => !codes.has(p.code)))) fail('事業が載っている施策');
  // 施策ごとに事業費を足すと、調書のR8の予算額になる。0313 だけは調書そのものの数字が合わない(事業費の計 856,977千円)
  for (const p of policies) {
    const sum = evaluations.filter(e => e.policies.some(q => q.code === p.code)).reduce((s, e) => s + (e.cost ?? 0), 0);
    if (sum !== (p.code === '0313' ? 856_977_000 : p.budgets[2])) fail(`施策${p.code} の事業費の計 ${sum}`);
  }
  // 事業費 + 人員 × 8,496千円 = フルコスト(端数の丸めを除く)。読み違いの確かめに使う
  const off = evaluations.filter(e => e.full !== null && Math.abs(e.full - (e.cost ?? 0) - (e.staff.total ?? 0) * 8_496_000) > 850_000);
  if (off.length) fail(`フルコストが合わない事業 ${off.length}件`);
}

for (const [name, data, count] of [['affiliates', { items }, `${items.length}団体`], ['funds', { items: funds }, `${funds.length}基金`], ['evaluations', { policies, items: evaluations }, `施策${policies.length} 事業${evaluations.length}`]]) {
  const json = JSON.stringify(data);
  const file = new URL(`public/data/hokkaido-${name}.json`, root);
  const gz = new URL(`${file}.gz`);
  if (process.argv.includes('--check')) { if (gunzipSync(readFileSync(gz)).toString('utf8') !== json) fail(`${name}: 保存済みのデータが元データと違う(作り直しが必要)`); }
  else { writeFileSync(file, json); writeFileSync(gz, gzipSync(json, { level: 9 })); }
  console.log(`照合OK ${name}: ${count}`);
}
