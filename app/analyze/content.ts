/**
 * 「自分で分析する」ページ（/analyze）の文言とデータ。
 * 2026-12-26 北海道版に改造: AI がサイトから直接データを引く仕組み（API・MCP）は無いため、
 * 「CSV をダウンロードして、依頼文と一緒に AI に渡す」手順にしている（札幌市版と同じ）。
 * 答えの例の数字は yosan_kou_3nen.csv の、一般会計・歳出・保健福祉費の年度ごとの合計（tests/analyze-content.test.ts で照合）。
 */
import { withBase } from '@/app/lib/site-url';

export const DOWNLOAD_DIR = withBase('/downloads/hokkaido/');
export interface DataDownload { file: string; title: string; detail: string; unit: string; rows: number; source: string }
export const DOWNLOADS: readonly DataDownload[] = [
  { file: 'yosan_kou_3nen.csv', title: '当初予算（款・項ごと）', detail: '2024〜2026年度・全18会計の歳入と歳出', unit: '千円', rows: 874, source: '予算の要領（第1回定例会）' },
  { file: 'yosan_sogoseisaku_2026.csv', title: '総合政策費の目と事業', detail: '2026年度の当初予算。項・目・事業のつながりが公表されている款だけ', unit: '千円', rows: 60, source: '令和8年度総合政策部予算概要' },
  { file: 'jigyo.csv', title: '事業（事務事業）', detail: '2026年度の事業費・一般財源・人員・フルコストと、載っている施策', unit: '千円・人', rows: 2257, source: '令和8年度 基本評価調書' },
  { file: 'shisaku.csv', title: '施策', detail: '2024〜2026年度の予算額、目標、課題、取組、成果、道の総合判定', unit: '千円', rows: 121, source: '令和8年度 基本評価調書' },
  { file: 'shisaku_shihyo.csv', title: '施策の成果指標', detail: '目標値と実績値、達成率、道の判定', unit: '指標ごと', rows: 277, source: '令和8年度 基本評価調書' },
  { file: 'kikin.csv', title: '基金の残高', detail: '2024・2025年度末、29基金', unit: '千円', rows: 29, source: '財政状況 第158号 第23表' },
  { file: 'dantai.csv', title: '関与団体への支払い', detail: '2022〜2024年度の決算、78団体', unit: '千円', rows: 234, source: '令和7年度関与団体点検調書' },
];
export const README_FILE = 'readme.txt';
export const MAIN_FILE = DOWNLOADS[0].file;

/** 依頼文。2行目の question だけ書き換えてもらう */
export const PROMPT = {
  before: '添付した「北海道予算ビュー（非公式）」のデータと、その説明（readme.txt）を読んで調べてください。',
  label: '知りたいこと：',
  question: '北海道は保健福祉費にいくら使う予定？ 2024〜2026年度の当初予算の推移をグラフにして。',
  after: '数字には、元になった年度・会計・款・項の名前と、出典の資料名を付けてください。金額の単位に注意し、データから分かることと分からないことを分けて書いてください。',
} as const;

/** 3行の形を崩さないよう、改行は空白にまとめる。空のときは例の質問を使う */
export function buildPromptText(question: string = PROMPT.question): string {
  const q = question.replace(/\s*[\r\n]+\s*/g, ' ').trim() || PROMPT.question;
  return `${PROMPT.before}\n${PROMPT.label}${q}\n${PROMPT.after}`;
}
export const PROMPT_TEXT = buildPromptText();

/**
 * チャットの画面を開くボタン。依頼文は URL に入れない。
 * 入れると、ファイルを付ける前に自動で送信されることがあるため（元の版の ?q= は使わない）。
 */
export const CHAT_SERVICES = [
  { id: 'chatgpt', label: 'ChatGPT', url: 'https://chatgpt.com/' },
  { id: 'claude', label: 'Claude', url: 'https://claude.ai/new' },
] as const;

export const NOTICE = {
  hint: '押すと、依頼文をコピーして、新しいタブでチャットを開きます。',
  opened: 'チャットを開きました。ファイルを付けて、依頼文を貼り付けてください。',
  failed: 'コピーできませんでした。下の文を選んでコピーしてください',
} as const;

/** 答えの例（単位は千円） */
export const EXAMPLE_KAN = '保健福祉費';
export const EXAMPLE_SERIES: readonly { year: number; thousandYen: number; label: string }[] = [
  { year: 2024, thousandYen: 444_877_080, label: '4,449億' },
  { year: 2025, thousandYen: 462_687_887, label: '4,627億' },
  { year: 2026, thousandYen: 480_185_301, label: '4,802億' },
];
export const EXAMPLE_LINK = `/budget-sankey?year=2026&sel=${encodeURIComponent(`kan-一般会計|${EXAMPLE_KAN}`)}`;
/** 出典の書き方の例 */
export const attribution = (title: string) => `出典：${title}（北海道の公開資料を個人が加工）`;
