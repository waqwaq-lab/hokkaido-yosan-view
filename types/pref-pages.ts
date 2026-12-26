/** 北海道版: サンキー図以外のデータの型（2026-12-26 追加）。金額は円 */

/** 関与団体への1年度分の支払い（道の決算） */
export interface AffiliatePayment {
  /** 補助金 */
  subsidy: number;
  /** 交付金 */
  grant: number;
  /** 負担金（指定管理業務に係るものを除く） */
  share: number;
  /** 委託料（競争性のない随意契約だけ） */
  consign: number;
  /** 貸付金。支払いの合計には含めない */
  loan: number;
}
export interface Affiliate {
  /** 点検調書の団体番号 */
  id: number;
  name: string;
  form: string;
  /** 調書を作った部と課 */
  department: string;
  division: string;
  /** 担当の部の名前に対応する、一般会計の款 */
  kan: string;
  /** 道の出資・出えんの割合（%） */
  ratio: number;
  url: string;
  page: number;
  /** 2022・2023・2024年度の順 */
  payments: [AffiliatePayment, AffiliatePayment, AffiliatePayment];
}
export interface AffiliatesFile { items: Affiliate[] }

/** 施策の成果指標（道の基本評価調書。数字は調書の書き方のまま） */
export interface PolicyIndicator {
  name: string;
  /** 増加・減少・維持 */
  direction: string;
  unit: string;
  /** 過去①・過去②・直近の年度 */
  years: string[];
  target: string[];
  actual: string[];
  goalYear: string;
  goal: string;
  /** 達成率 */
  rate: string;
  /** 道の判定（A〜D） */
  grade: string;
  reason: string;
  analysis: string;
}
export type PolicyRating = '順調' | '概ね順調' | 'やや遅れている' | '遅れている';
/** 施策（道の基本評価調書 1つ分） */
export interface Policy {
  code: string;
  name: string;
  bureau: string;
  divisions: string;
  /** 2024・2025・2026年度の予算額（円） */
  budgets: [number, number, number];
  /** 道の総合判定 */
  rating: PolicyRating;
  goal: string;
  issues: string;
  actions: string;
  results: string;
  indicators: PolicyIndicator[];
  /** 今後の対応方針 */
  plans: string[];
  url: string;
}
/** 事務事業（同じ部局・整理番号・名前・事業費のものを1つにまとめた）。null は「記載なし」で、0円と区別する */
export interface Evaluation {
  /** このサイトで付けた番号（道の番号ではない） */
  id: number;
  /** 道の整理番号（部局ごと） */
  no: string;
  name: string;
  summary: string;
  bureau: string;
  division: string;
  /** 経費区分 */
  category: string;
  /** 2026年度の事業費 */
  cost: number | null;
  /** うち一般財源 */
  general: number | null;
  /** 前年度からの繰越事業費 */
  carry: number | null;
  /** 事業費に、人員分の人件費を足した額 */
  full: number | null;
  /** 執行体制（人）: 本庁・出先機関・計 */
  staff: { hq: number | null; branch: number | null; total: number | null };
  policies: { code: string; page: number; direction: string }[];
  notes: string[];
  /** 説明文の言葉の近さによる配置 */
  x: number;
  y: number;
}
export interface EvaluationsFile { policies: Policy[]; items: Evaluation[] }
/** バブル図の丸1つ分 */
export interface MapPoint { pid: string; name: string; bureau: string; x: number; y: number; item: Evaluation }

/** 基金の残高（円） */
export interface Fund {
  id: number;
  name: string;
  /** 道の資料に書かれた目的 */
  purpose: string;
  /** 設置した年月 */
  since: string;
  /** adjust=財源の調整に使える3基金、debt=特別会計の減債基金、purpose=特定の目的の基金 */
  kind: 'adjust' | 'debt' | 'purpose';
  /** 2024・2025年度末の現在高 */
  previous: number;
  current: number;
  /** 管理の形態（現金・有価証券など） */
  form: string;
  /** 2025年度の運用益金 */
  income: number;
  page: number;
}
export interface FundsFile { items: Fund[] }
