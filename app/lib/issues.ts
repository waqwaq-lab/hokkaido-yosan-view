/**
 * 「問題と対応案」（/issues）の数字と試算（2026-12-26。札幌市版をもとに北海道版を作った）。
 * このページだけは作成者の評価と試算を含む。取り上げるのは予算・財政に関することだけ。ほかの画面のデータとは混ぜない。
 * 数字は 2026-12-26 に出典の原本と照合した。直すときは REVISIONS に日付と内容を書き足す。
 */

/** 記事の日付。公開するときに publishedOn を、直したときに updatedOn を入れる */
export const ISSUES_DATES: { writtenOn: string; publishedOn: string | null; updatedOn: string | null; checkedOn: string } = {
  writtenOn: '2026年12月26日', publishedOn: '2026年12月27日', updatedOn: null, checkedOn: '2026年12月26日',
};
export const REVISIONS: readonly { on: string; what: string }[] = [
  { on: '2026年12月26日', what: 'はじめて書きました。' },
];

/** 道の「行財政運営の基本方針＜2026-2030＞」13ページ「今後の収支見通し」。一般財源、億円。gap=収支不足、debt=道債償還費、duty=義務的経費 */
export const OUTLOOK = [
  { year: 2026, gap: 460, debt: 3860, duty: 8290 }, { year: 2027, gap: 520, debt: 3970, duty: 8300 },
  { year: 2028, gap: 540, debt: 4060, duty: 8340 }, { year: 2029, gap: 640, debt: 4210, duty: 8400 },
  { year: 2030, gap: 650, debt: 4210, duty: 8480 }, { year: 2031, gap: 630, debt: 4220, duty: 8560 },
  { year: 2032, gap: 600, debt: 4240, duty: 8600 }, { year: 2033, gap: 680, debt: 4250, duty: 8660 },
  { year: 2034, gap: 670, debt: 4270, duty: 8740 }, { year: 2035, gap: 620, debt: 4220, duty: 8820 },
] as const;
export const GAP_2035 = OUTLOOK[OUTLOOK.length - 1].gap;

/** 道の「公債費負担適正化計画」（2026年6月）5ページ。実質公債費比率（%）、算定の年度。2026年度は算定済みの値と同じ */
export const RATIOS = [
  [2026, 20.9], [2027, 20.4], [2028, 20.6], [2029, 21.1], [2030, 22.0], [2031, 22.0], [2032, 22.0], [2033, 22.8],
  [2034, 23.6], [2035, 24.0], [2036, 24.1], [2037, 24.0], [2038, 23.7], [2039, 23.5], [2040, 23.4],
] as const;
/** 地方債の発行に国の許可が要る基準と、早期健全化基準（%） */
export const PERMIT_LINE = 18;
export const EARLY_LINE = 25;

/** 総務省の速報（2025年度決算）。比率の高い4道府県と、都道府県の平均 */
export const COMPARED = ['北海道', '兵庫県', '新潟県', '京都府', '都道府県の平均'] as const;
export const COMPARISONS: readonly { title: string; note: string; values: readonly number[]; rank: string }[] = [
  { title: '実質公債費比率', note: '低いほど、借金の返済が軽い', values: [20.9, 19.2, 18.9, 17.2, 10.2], rank: '47都道府県で最も高い' },
  { title: '将来負担比率', note: '低いほど、これから返す額などが軽い', values: [302.4, 299.3, 273.9, 250.3, 139.2], rank: '47都道府県で最も高い' },
];

/** 返済のための積み立て（減債基金）の不足。2025年度末、億円 */
export const RESERVE_SHORTAGE = 2190;
/** 道の計画の積み戻し額（毎年度の当初予算）、億円 */
export const RESERVE_PLAN = 50;
/** 2035年度の「その他歳出」（道の見通し）、億円 */
const OTHER_COSTS = 1900;
/** 2026年度の当初予算の道税 7,148.63億円から、都道府県の間で清算する地方消費税 2,129.40億円を除いた額 */
export const TAX_BASE = 7148.63 - 2129.40;

export interface Measures { otherCosts: number; tax: number; reserve: number }
export const MEASURE_DEFAULTS: Measures = { otherCosts: 5, tax: 0.5, reserve: RESERVE_PLAN };

/** 2035年度の不足がどれだけ残るか（億円）。otherCosts と tax はパーセント、reserve は2027年度からの毎年の積み戻し額 */
export function estimateEffects(m: Measures) {
  const otherCosts = OTHER_COSTS * m.otherCosts / 100;
  // 道の見通しの伸びに上乗せして9年間伸び、増えた分の25%が残る
  const tax = TAX_BASE * ((1 + m.tax / 100) ** 9 - 1) * 0.25;
  const reserveCost = m.reserve - RESERVE_PLAN;
  const total = otherCosts + tax;
  const rest = RESERVE_SHORTAGE - RESERVE_PLAN;
  return {
    otherCosts, tax, reserveCost, total,
    left: Math.max(0, GAP_2035 - total + reserveCost),
    /** 2035年度末に残る積み立て不足 */
    shortage2035: Math.max(0, rest - m.reserve * 9),
    /** 積み立て不足がなくなる年度 */
    filledIn: 2026 + Math.ceil(rest / m.reserve),
  };
}

export const ISSUE_SOURCES: readonly { group: string; items: readonly { title: string; url: string }[] }[] = [
  { group: '北海道', items: [
    { title: '行財政運営の基本方針＜2026-2030＞（2026年3月策定）', url: 'https://www.pref.hokkaido.lg.jp/sm/gms/gyouzaisei/gyouzaiseitop.html' },
    { title: '公債費負担適正化計画（2026〜2040年度、2026年6月）', url: 'https://www.pref.hokkaido.lg.jp/sm/zsi/new_kosaihi.html' },
    { title: '令和8年度算定 健全化判断比率', url: 'https://www.pref.hokkaido.lg.jp/sm/zsi/new_kenzenka.html' },
    { title: '令和9年度予算編成方針（2026年11月）', url: 'https://www.pref.hokkaido.lg.jp/sm/zsi/275450.html' },
    { title: '財政状況 第158号（基金の残高）', url: 'https://www.pref.hokkaido.lg.jp/sm/zsi/zsijokyo.html' },
    { title: '令和8年度 基本評価調書', url: 'https://www.pref.hokkaido.lg.jp/ss/sks/ksk/sesakuhyoka/261041.html' },
    { title: '令和8年度予算の要領（道税の額）', url: 'https://www.pref.hokkaido.lg.jp/fs/1/3/0/9/9/9/5/7/_/r8-1-1.pdf' },
  ] },
  { group: '総務省', items: [
    { title: '令和7年度決算に基づく健全化判断比率・資金不足比率の概要（速報、2026年9月29日）', url: 'https://www.soumu.go.jp/main_content/001095729.pdf' },
    { title: '普通交付税の計算', url: 'https://www.soumu.go.jp/main_sosiki/c-zaisei/kouhu.html' },
  ] },
];
