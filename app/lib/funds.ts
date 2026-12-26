/** 基金の残高の並べ替えと増減（札幌市版で追加し、北海道版でも使う） */
import type { Fund } from '@/types/pref-pages';
import { changeRate, matchesQuery } from './pref-format';

export const FUNDS_PATH = '/data/hokkaido-funds.json';
/** 残高は各年度末の現在高 */
export const FUND_YEARS = [2024, 2025] as const;
export const FUND_CHANGES = { up: '増えた', down: '減った', same: '変わらない' } as const;
export type FundChange = keyof typeof FUND_CHANGES;
export const fundChange = (f: Fund): FundChange => f.current > f.previous ? 'up' : f.current < f.previous ? 'down' : 'same';

export const FUND_SORTS = { current: '2025年度末の残高', previous: '2024年度末の残高', delta: '増減額', rate: '増減率', name: '基金名' } as const;
export type FundSort = keyof typeof FUND_SORTS;
/** 道の資料（財政状況）の区分 */
export const FUND_KINDS = { adjust: '財源の調整に使える3基金', debt: '特別会計の減債基金', purpose: '特定の目的の基金' } as const;
export const fundTotals = (funds: Fund[]) => ({
  previous: funds.reduce((s, f) => s + f.previous, 0), current: funds.reduce((s, f) => s + f.current, 0),
});
export function listFunds(funds: Fund[], o: { q: string; change: FundChange | ''; sort: FundSort; desc: boolean }): Fund[] {
  const value = (f: Fund) => o.sort === 'delta' ? f.current - f.previous : o.sort === 'rate' ? changeRate(f.previous, f.current) : o.sort === 'name' ? 0 : f[o.sort];
  return funds.filter(f => (!o.q.trim() || matchesQuery(`${f.name} ${f.purpose}`, o.q)) && (!o.change || fundChange(f) === o.change)).sort((a, b) => {
    const va = value(a), vb = value(b);
    if (va === null || vb === null) return va === vb ? a.id - b.id : va === null ? 1 : -1;
    const c = o.sort === 'name' ? a.name.localeCompare(b.name, 'ja') : va - vb;
    return (o.desc ? -c : c) || a.id - b.id;
  });
}
