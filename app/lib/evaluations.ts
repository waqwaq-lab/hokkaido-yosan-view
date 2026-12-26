/**
 * 北海道版: 基本評価調書の絞り込みと並べ替え（2026-12-26。札幌市版の評価一覧をもとにした）。
 * 点数は付けない。施策の判定は、道が調書に書いた「総合判定」をそのまま出す。
 */
import type { Evaluation, Policy, PolicyRating } from '@/types/pref-pages';
import { matchesQuery } from './pref-format';

export const EVALUATIONS_PATH = '/data/hokkaido-evaluations.json';
export const BUDGET_YEARS = [2024, 2025, 2026] as const;
export const RATINGS: readonly PolicyRating[] = ['順調', '概ね順調', 'やや遅れている', '遅れている'];

export type PolicyMap = ReadonlyMap<string, Policy>;
export const policyMap = (policies: readonly Policy[]): PolicyMap => new Map(policies.map(p => [p.code, p]));
/** 事業が載っている施策 */
export const policiesOf = (e: Evaluation, map: PolicyMap): Policy[] => e.policies.map(p => map.get(p.code)!);
/** 載っている施策の判定（重なりを除き、決まった順に並べる）。事業そのものの判定ではない */
export function ratingsOf(e: Evaluation, map: PolicyMap): PolicyRating[] {
  const found = new Set(policiesOf(e, map).map(p => p.rating));
  return RATINGS.filter(r => found.has(r));
}
export const ratingText = (e: Evaluation, map: PolicyMap): string => ratingsOf(e, map).join('／');
/** 道が事業に付けた「一次政策評価」の方向性。書いていなければ空 */
export const directionsOf = (e: Evaluation): string[] => [...new Set(e.policies.map(p => p.direction).filter(Boolean))];
export const NO_DIRECTION = '記載なし';

/** 2026年度の事業費の大きさの区分（分布の棒と絞り込みに使う）。下限以上・上限未満 */
export const AMOUNT_BINS = [
  { key: 'none', label: '記載なし', min: null, max: null },
  { key: 'zero', label: '0円', min: 0, max: 1 },
  { key: '0', label: '1千万未満', min: 1, max: 1e7 },
  { key: '1', label: '〜3千万', min: 1e7, max: 3e7 },
  { key: '2', label: '〜1億', min: 3e7, max: 1e8 },
  { key: '3', label: '〜3億', min: 1e8, max: 3e8 },
  { key: '4', label: '〜10億', min: 3e8, max: 1e9 },
  { key: '5', label: '〜30億', min: 1e9, max: 3e9 },
  { key: '6', label: '〜100億', min: 3e9, max: 1e10 },
  { key: '7', label: '100億以上', min: 1e10, max: Infinity },
] as const;
export function amountBin(yen: number | null): string {
  return yen === null ? 'none' : AMOUNT_BINS.find(b => b.min !== null && yen >= b.min && yen < b.max)!.key;
}

export const EVALUATION_SORTS = {
  cost: '2026年度の事業費', general: 'うち一般財源', full: 'フルコスト', staff: '人員', rating: '施策の判定', bureau: '部局', name: '事業名', id: '番号',
} as const;
export type EvaluationSort = keyof typeof EVALUATION_SORTS;
export const isTextSort = (k: EvaluationSort) => k === 'name' || k === 'bureau' || k === 'id' || k === 'rating';

export interface EvaluationFilter {
  q: string; bureaus: string[]; ratings: string[]; directions: string[]; category: string; policy: string; bin: string;
  sort: EvaluationSort; desc: boolean; page: number; detail: number | null;
}
export const EVALUATION_FILTER_DEFAULT: EvaluationFilter = {
  q: '', bureaus: [], ratings: [], directions: [], category: '', policy: '', bin: '', sort: 'cost', desc: true, page: 1, detail: null,
};
export const EVALUATION_PAGE_SIZE = 50;

function sortValue(e: Evaluation, key: EvaluationSort, map: PolicyMap): number | string | null {
  switch (key) {
    case 'staff': return e.staff.total;
    case 'rating': return Math.max(...ratingsOf(e, map).map(r => RATINGS.indexOf(r)));
    default: return e[key];
  }
}
export function sortEvaluations(items: Evaluation[], key: EvaluationSort, desc: boolean, map: PolicyMap): Evaluation[] {
  return items.map(e => ({ e, v: sortValue(e, key, map) })).sort((a, b) => {
    // 記載なしは向きによらず最後
    if (a.v === null || b.v === null) return a.v === b.v ? a.e.id - b.e.id : a.v === null ? 1 : -1;
    const c = typeof a.v === 'string' ? a.v.localeCompare(String(b.v), 'ja') : a.v - Number(b.v);
    return (desc ? -c : c) || a.e.id - b.e.id;
  }).map(r => r.e);
}

/** 検索の対象: 事業名・概要・部局・課・施策名 */
export const evaluationText = (e: Evaluation, map: PolicyMap) =>
  [e.name, e.summary, e.bureau, e.division, ...policiesOf(e, map).map(p => p.name)].join(' ');

/** ignoreBin は、棒グラフの件数を数えるとき（自分自身の絞り込みは外す） */
export function filterEvaluations(items: Evaluation[], f: EvaluationFilter, map: PolicyMap, ignoreBin = false): Evaluation[] {
  return items.filter(e =>
    (!f.q.trim() || matchesQuery(evaluationText(e, map), f.q))
    && (!f.bureaus.length || f.bureaus.includes(e.bureau))
    && (!f.ratings.length || ratingsOf(e, map).some(r => f.ratings.includes(r)))
    && (!f.directions.length || (directionsOf(e).length ? directionsOf(e) : [NO_DIRECTION]).some(d => f.directions.includes(d)))
    && (!f.category || e.category === f.category)
    && (!f.policy || e.policies.some(p => p.code === f.policy))
    && (ignoreBin || !f.bin || amountBin(e.cost) === f.bin));
}

export function readEvaluationFilter(p: URLSearchParams): EvaluationFilter {
  const sort = p.get('sort') as EvaluationSort | null;
  const detail = Number(p.get('detail')), page = Number(p.get('page'));
  return {
    q: (p.get('q') ?? '').slice(0, 200), bureaus: p.getAll('bureau'), ratings: p.getAll('rating'), directions: p.getAll('direction'),
    category: p.get('category') ?? '', policy: p.get('policy') ?? '', bin: AMOUNT_BINS.some(b => b.key === p.get('amount')) ? p.get('amount')! : '',
    sort: sort && Object.hasOwn(EVALUATION_SORTS, sort) ? sort : 'cost',
    desc: p.get('dir') !== 'asc', page: Number.isInteger(page) && page > 0 ? page : 1,
    detail: Number.isInteger(detail) && detail > 0 ? detail : null,
  };
}
export function evaluationParams(f: EvaluationFilter): string {
  const p = new URLSearchParams();
  if (f.q) p.set('q', f.q);
  for (const v of f.bureaus) p.append('bureau', v);
  for (const v of f.ratings) p.append('rating', v);
  for (const v of f.directions) p.append('direction', v);
  if (f.category) p.set('category', f.category);
  if (f.policy) p.set('policy', f.policy);
  if (f.bin) p.set('amount', f.bin);
  if (f.sort !== 'cost') p.set('sort', f.sort);
  if (!f.desc) p.set('dir', 'asc');
  if (f.page > 1) p.set('page', String(f.page));
  if (f.detail) p.set('detail', String(f.detail));
  return p.toString();
}
