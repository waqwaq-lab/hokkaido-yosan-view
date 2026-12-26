/**
 * サイトの製品名。ヘッダー・ページタイトル・OGP・利用規約・E2E テストなど、
 * 名前を出す場所はすべてここを参照する（今後も変わる可能性があるため直書きしない）。
 */
export const PRODUCT_NAME = '北海道予算ビュー';

/** 2026-12-26 札幌市版で追加し、北海道版でも使う。画面の題名の上に出す */
export const UNOFFICIAL_LABEL = '市民向けの非公式な解説サイト';
/** ブラウザのタブ・検索結果・共有時の題名（画面の外では上の表示が見えないため、非公式と付ける） */
export const PRODUCT_TITLE = `${PRODUCT_NAME}（非公式）`;
/** 問い合わせ先。利用規約とプライバシーポリシーだけに載せる */
export const CONTACT_EMAIL: string | null = '86imagine@ymail.ne.jp';
/** 元のサイトの製品名 */
export const UPSTREAM_PRODUCT_NAME = '政府予算ビュー';
export const UPSTREAM_URL = 'https://github.com/team-mirai-volunteer/rs-vis';
export const UPSTREAM_COMMIT = '6952c04c611ec415a32661342af3be33f1ab5b09';
export const MODIFIED_ON = '2026年12月26日';
/** 道の資料からデータを取り込んだ日 */
export const DATA_IMPORTED_ON = '2026年12月26日';
/** 途中の版（札幌市予算ビュー）。この版は、札幌市版をさらに改造したもの */
export const SAPPORO_PRODUCT_NAME = '札幌市予算ビュー';
export const SAPPORO_URL = 'https://github.com/waqwaq-lab/sapporo-yosan-view';
/** 北海道版のソースコードの公開場所。公開するときに必ず入れる（AGPL-3.0 第13条） */
export const SOURCE_URL: string | null = 'https://github.com/waqwaq-lab/hokkaido-yosan-view';
