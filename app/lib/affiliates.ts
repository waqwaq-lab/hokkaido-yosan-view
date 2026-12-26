/** 北海道版: 関与団体への支払い（2026-12-26 追加。札幌市版の出資団体をもとにした） */
import type { Affiliate, AffiliatePayment } from '@/types/pref-pages';
import { matchesQuery } from './pref-format';

export const AFFILIATES_PATH = '/data/hokkaido-affiliates.json';
/** 道の決算の年度 */
export const AFFILIATE_YEARS = [2022, 2023, 2024] as const;
export const PAYMENT_KINDS = { subsidy: '補助金', grant: '交付金', share: '負担金', consign: '委託料' } as const;
export type PaymentKind = keyof typeof PAYMENT_KINDS;
export const KIND_KEYS = Object.keys(PAYMENT_KINDS) as PaymentKind[];
/** 貸付金は返してもらうお金なので含めない（点検調書の「補助金等合計」と同じ） */
export const paymentTotal = (p: AffiliatePayment) => p.subsidy + p.grant + p.share + p.consign;

const LAST = AFFILIATE_YEARS.length - 1;
/** 最新の年度と、その前の年度の支払い */
export const currentTotal = (a: Affiliate) => paymentTotal(a.payments[LAST]);
export const previousTotal = (a: Affiliate) => paymentTotal(a.payments[LAST - 1]);

export const KIND_FILTERS = { ...PAYMENT_KINDS, none: '支払いなし' } as const;
export type KindFilter = keyof typeof KIND_FILTERS;
/** 3つの年度のどれかに、その種類の支払いがあるか */
export const matchesKind = (a: Affiliate, kind: KindFilter): boolean =>
  kind === 'none' ? a.payments.every(p => paymentTotal(p) === 0) : a.payments.some(p => p[kind] > 0);

export const AFFILIATE_SORTS = { current: '2024年度の支払い', previous: '2023年度の支払い', delta: '増減額', ratio: '道の出資割合', name: '団体名' } as const;
export type AffiliateSort = keyof typeof AFFILIATE_SORTS;

/** 年度ごとの、種類別の合計 */
export const affiliateTotals = (items: readonly Affiliate[]): AffiliatePayment[] => AFFILIATE_YEARS.map((_, i) => {
  const sum = (k: keyof AffiliatePayment) => items.reduce((s, a) => s + a.payments[i][k], 0);
  return { subsidy: sum('subsidy'), grant: sum('grant'), share: sum('share'), consign: sum('consign'), loan: sum('loan') };
});

export function listAffiliates(items: Affiliate[], o: { q: string; kind: KindFilter | ''; sort: AffiliateSort; desc: boolean }): Affiliate[] {
  const value = (a: Affiliate) => o.sort === 'ratio' ? a.ratio : o.sort === 'previous' ? previousTotal(a) : o.sort === 'delta' ? currentTotal(a) - previousTotal(a) : currentTotal(a);
  return items.filter(a => (!o.q.trim() || matchesQuery([a.name, a.form, a.department, a.division].join(' '), o.q)) && (!o.kind || matchesKind(a, o.kind))).sort((a, b) => {
    const c = o.sort === 'name' ? a.name.localeCompare(b.name, 'ja') : value(a) - value(b);
    return (o.desc ? -c : c) || a.id - b.id;
  });
}
