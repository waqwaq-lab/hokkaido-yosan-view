/**
 * 北海道版（2026-12-26。札幌市版の出資団体の列をもとにした）: サンキー図の右端に並べる「関与団体」の列。純関数。
 *
 * 金額は道の決算の支払い（補助金・交付金・負担金・委託料）で、当初予算の内訳ではない。どの款から払ったかも公表されていないため、
 * 金額の帯ではつながず、担当の部の名前に対応する款と、点線で目印として結ぶだけにする。
 */
import type { Affiliate } from '@/types/pref-pages';
import type { UnifiedViewDetails, UnifiedViewFilter, UnifiedViewNode } from '@/types/unified-budget-view';
import { AFFILIATE_YEARS, paymentTotal } from '../affiliates';
import { normalizeText } from './node-search';

/** 予算の年度に並べる決算の年度。同じ年度が無ければ、公表されている最新の年度 */
export const affiliateYearFor = (budgetYear: number): number =>
  (AFFILIATE_YEARS as readonly number[]).includes(budgetYear) ? budgetYear : Math.max(...AFFILIATE_YEARS);

/** その年度に支払いがあった団体を、図のノードにする。会計の条件があるときは、当てはまるか判断できないので出さない */
export function affiliateNodes(items: readonly Affiliate[], budgetYear: number, filter: UnifiedViewFilter): UnifiedViewNode[] {
  if (filter.accountTypes.length > 0) return [];
  const index = (AFFILIATE_YEARS as readonly number[]).indexOf(affiliateYearFor(budgetYear));
  const query = normalizeText(filter.nameQuery.trim());
  return items
    .filter(a => filter.ministries.length === 0 || filter.ministries.includes(a.kan))
    .filter(a => !query || normalizeText(`${a.name} ${a.department}`).includes(query))
    .map(a => ({ a, value: paymentTotal(a.payments[index]) }))
    .filter(({ value }) => value > 0)
    .sort((x, y) => y.value - x.value)
    .map(({ a, value }) => ({ id: `affiliate-${a.id}`, name: a.name, value, type: 'recipient', details: { column: 'recipient', affiliate: a } }));
}

interface NodeLike { id: string; details?: UnifiedViewDetails }

/** 款と団体の組。款の列を隠しているときは作らない */
export function affiliateConnectors<N extends NodeLike>(nodes: readonly N[]): Array<{ kan: N; affiliate: N }> {
  const kans = new Map(nodes.filter(n => n.details?.column === 'ministry' && !n.details.aggregated).map(n => [n.details?.ministry, n]));
  return nodes.flatMap(n => {
    const kan = n.details?.affiliate && kans.get(n.details.affiliate.kan);
    return kan ? [{ kan, affiliate: n }] : [];
  });
}

/** 選んだ点に連なる強調に、款と団体の組を足す。款を選べばその団体、団体を選べばその款 */
export function withAffiliates(related: Set<string>, selectedId: string, nodes: readonly NodeLike[]): Set<string> {
  const out = new Set(related);
  for (const { kan, affiliate } of affiliateConnectors(nodes)) {
    if (kan.id === selectedId) out.add(affiliate.id);
    if (affiliate.id === selectedId) out.add(kan.id);
  }
  return out;
}
