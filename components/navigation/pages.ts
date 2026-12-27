/**
 * 公開ページの一覧。AppHeader（主要ナビ）と PageNavMenu（全件メニュー）とトップページのカードが共有する。
 * 追加するときはここに 1 行足すだけでナビ・メニュー・トップページの 3 箇所に反映される。
 * 2026-12-26 北海道版に改造: できた画面だけを載せる。
 *
 * - `label`: ページタイトル・OGP に使う正式名
 * - `navLabel`: ヘッダーの主要ナビ・メニュー・トップのカードに出す短い名前
 */
interface NavPage { href: string; label: string; navLabel: string; prototype: boolean; description: string; primary: boolean; secondary: boolean }
export const PAGES = [
  { href: '/issues', label: '問題と対応案', navLabel: '問題と対応案', prototype: false, description: '北海道の財政の問題点と対応案。この画面だけは、作成者の評価と試算を含む', primary: true, secondary: false },
  { href: '/budget-sankey', label: 'サンキー図', navLabel: 'サンキー図', prototype: false, description: '北海道（道庁）の当初予算を、歳入から会計・款・項までひとつながりで追う。関与団体への支払いも並べて見る', primary: true, secondary: false },
  { href: '/project-bubble', label: 'バブルチャート', navLabel: 'バブル図', prototype: false, description: '道の2,257の事業を内容の近さで配置し、部局や施策の判定、事業費の大きさを切り替えて比べる', primary: true, secondary: false },
  { href: '/quality', label: '評価一覧', navLabel: '評価一覧', prototype: false, description: '道の基本評価調書（121施策・2,257事業）の事業費、人員、施策の目標と道の判定を一覧で見る', primary: true, secondary: false },
  { href: '/funds', label: '基金', navLabel: '基金', prototype: false, description: '道の29の基金の残高と、前年度末からの増減、目的を見る', primary: true, secondary: false },
  { href: '/analyze', label: '自分で分析する', navLabel: '自分で分析する', prototype: false, description: '道のデータをダウンロードし、ふだん使っているAIに渡して分析する', primary: true, secondary: false },
  { href: '/affiliates', label: '関与団体への支払い', navLabel: '関与団体', prototype: false, description: '道がかかわる78団体への補助金・負担金・委託料などを、2022〜2024年度の決算で見る', primary: false, secondary: true },
] as const satisfies readonly NavPage[];

export type NavPageHref = (typeof PAGES)[number]['href'];

/** ヘッダーの主要ナビに出すページ */
export const PRIMARY_PAGES = PAGES.filter(p => p.primary);

/** 補助ビュー。主要ナビには出さず、メニューの「補助ビュー」とトップの一覧に出す */
export const SECONDARY_PAGES: readonly (NavPage & { href: NavPageHref })[] = PAGES.filter(p => p.secondary);

/**
 * 外部のサイトへのリンク。主要ナビの右端とメニューの「外部サイト」に出し、新しいタブで開く（札幌市版で追加）。
 * デジタル庁のダッシュボードは画面で都道府県を選ぶ作り。
 */
export const EXTERNAL_LINKS = [
  { href: 'https://www.digital.go.jp/resources/japandashboard/prefectural-finance', label: 'デジタル庁', navLabel: 'デジタル庁', description: 'デジタル庁の「地方財政（都道府県ごと）に関するダッシュボード」で、北海道の決算をほかの都府県と比べる（外部サイトを新しいタブで開く。画面で北海道を選んでください）' },
] as const;

/** ヘッダー・トップページで使う製品名（正典は app/lib/product.ts。既存の import 先として再 export） */
export { PRODUCT_NAME, UNOFFICIAL_LABEL } from '@/app/lib/product';
