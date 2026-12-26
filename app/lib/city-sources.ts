/** 北海道版: 予算データの出典（scripts/hokkaido/generate-hokkaido-graph.mjs の DOCS と同じ）。2026-12-26 追加 */
export const BUDGET_SOURCES: ReadonlyArray<{ year: number; title: string; url: string }> = [
  { year: 2026, title: '令和8年度予算の要領（第1回定例会）', url: 'https://www.pref.hokkaido.lg.jp/fs/1/3/0/9/9/9/5/7/_/r8-1-1.pdf' },
  {
    year: 2026, title: '令和8年度総合政策部予算概要',
    url: 'https://www.pref.hokkaido.lg.jp/fs/1/3/1/6/1/8/3/0/_/1%E4%BB%A4%E5%92%8C8%E5%B9%B4%E5%BA%A6%E7%B7%8F%E5%90%88%E6%94%BF%E7%AD%96%E9%83%A8%E4%BA%88%E7%AE%97%E6%A6%82%E8%A6%81.pdf',
  },
  { year: 2025, title: '令和7年度予算の要領（第1回定例会）', url: 'https://www.pref.hokkaido.lg.jp/fs/1/3/0/7/7/2/2/6/_/r7-1-1.pdf' },
  { year: 2024, title: '令和6年度予算の要領（第1回定例会）', url: 'https://www.pref.hokkaido.lg.jp/fs/1/1/3/5/1/3/6/7/_/r6-1-1.pdf' },
];
/** 関与団体 */
export const AFFILIATE_SOURCE = { title: '令和7年度関与団体点検調書（法人別）', url: 'https://www.pref.hokkaido.lg.jp/sm/hdk/251554.html' } as const;
/** 評価一覧・バブル図 */
export const EVALUATION_SOURCES = [{ title: '令和8年度 基本評価調書', url: 'https://www.pref.hokkaido.lg.jp/ss/sks/ksk/sesakuhyoka/261041.html' }] as const;
/** 基金 */
export const FUND_SOURCES = [{ title: '財政状況 第158号（令和8年12月）第23表', url: 'https://www.pref.hokkaido.lg.jp/fs/1/3/2/5/7/8/8/7/_/%E8%B2%A1%E6%94%BF%E7%8A%B6%E6%B3%81(158)4-6.pdf#page=2' }] as const;
