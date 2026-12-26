/**
 * バブル図の色と大きさ（Pure）。元の app/lib/project-map-view.ts を 2026-12-26 札幌市版・北海道版に改造:
 * 塗り分けを部局・施策の判定・対応の方針・経費区分に、大きさを事業費・人員に替え、AI 評価と支出先を外した。
 */
import type { Evaluation, MapPoint } from '@/types/pref-pages';
import { NO_DIRECTION, RATINGS, directionsOf, ratingsOf, type PolicyMap } from './evaluations';
import { prefYen } from './pref-format';

const SERIES = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#4a3aa7', '#e34948', '#0e93b0', '#9a6a22', '#b45fd6', '#647d0e'] as const;
const OTHER_COLOR = '#898781';
export const OTHER_KEY = '__other__';

export type ColorMode = 'bureau' | 'rating' | 'direction' | 'category';
export const COLOR_MODE_LABELS: Record<ColorMode, string> = { bureau: '部局', rating: '施策の判定', direction: '対応の方針', category: '経費区分' };
export type SizeMetric = 'cost' | 'general' | 'full' | 'staff' | 'uniform';
export const SIZE_METRIC_LABELS: Record<SizeMetric, string> = {
  cost: '2026年度の事業費', general: 'うち一般財源', full: 'フルコスト', staff: '人員', uniform: '均一',
};
export const sizeCaption = (m: SizeMetric) => m === 'uniform' ? '丸はすべて同じ大きさ' : `大きさは全事業の${SIZE_METRIC_LABELS[m]}の順位`;

export interface LegendEntry { key: string; label: string; color: string; count: number; isOther?: boolean }

export const toMapPoints = (items: Evaluation[]): MapPoint[] =>
  items.map(item => ({ pid: String(item.id), name: item.name, bureau: item.bureau, x: item.x, y: item.y, item }));

function colorKey(p: MapPoint, mode: ColorMode, map: PolicyMap): string {
  if (mode === 'bureau') return p.bureau;
  if (mode === 'category') return p.item.category || '記載なし';
  const values = mode === 'rating' ? ratingsOf(p.item, map) : directionsOf(p.item);
  return values.length === 0 ? NO_DIRECTION : values.length === 1 ? values[0] : '複数';
}

/** 凡例は常に全件から作る。絞り込んでも色が入れ替わらない */
export function buildLegend(points: MapPoint[], mode: ColorMode, map: PolicyMap): LegendEntry[] {
  const counts = new Map<string, number>();
  for (const p of points) { const k = colorKey(p, mode, map); counts.set(k, (counts.get(k) ?? 0) + 1); }
  const grey = new Set(['記載なし']);
  const order = mode === 'rating' ? [...RATINGS, '複数'].filter(r => counts.has(r)).map(r => [r, counts.get(r)!] as const)
    : [...counts].sort((a, b) => Number(grey.has(a[0])) - Number(grey.has(b[0])) || b[1] - a[1] || a[0].localeCompare(b[0], 'ja'));
  const entries: LegendEntry[] = order.slice(0, SERIES.length).map(([key, count], i) => ({ key, label: key, count, color: grey.has(key) ? OTHER_COLOR : SERIES[i] }));
  const tail = order.slice(SERIES.length);
  if (tail.length) entries.push({ key: OTHER_KEY, label: `その他 ${tail.length}区分`, color: OTHER_COLOR, count: tail.reduce((s, [, n]) => s + n, 0), isOther: true });
  return entries;
}
export function legendKeyOf(p: MapPoint, mode: ColorMode, legend: LegendEntry[], map: PolicyMap): string {
  const key = colorKey(p, mode, map);
  return legend.some(e => e.key === key) ? key : OTHER_KEY;
}

export const sizeValue = (p: MapPoint, m: SizeMetric): number | null =>
  m === 'uniform' ? null : m === 'staff' ? p.item.staff.total : p.item[m];

const MIN_R = 2.5, MAX_R = 14, RANK_EXP = 1.5;
/** 半径は値そのものではなく、全事業の中での順位で決める（元と同じ。金額の開きが大きく、比例では小さい事業が読めないため） */
export function buildSizeScale(points: MapPoint[], metric: SizeMetric) {
  if (metric === 'uniform') return { radius: () => 5, ticks: [] as { label: string; radius: number }[] };
  const values = points.map(p => sizeValue(p, metric)).filter((v): v is number => v !== null && v > 0).sort((a, b) => a - b);
  const n = values.length;
  const toRadius = (t: number) => MIN_R + (MAX_R - MIN_R) * Math.pow(Math.max(0, Math.min(1, t)), RANK_EXP);
  const rank = (v: number) => { let lo = 0, hi = n; while (lo < hi) { const mid = (lo + hi) >> 1; if (values[mid] <= v) lo = mid + 1; else hi = mid; } return n <= 1 ? 1 : (lo - 1) / (n - 1); };
  // 0円・記載なしは最小の点にする。消すと「無い」ことが見えなくなる
  const radius = (p: MapPoint) => { const v = sizeValue(p, metric); return v === null || v <= 0 ? MIN_R : toRadius(rank(v)); };
  const label = (v: number) => metric === 'staff' ? `${v}人` : prefYen(v).replace('円', '');
  const ticks = n ? ([['中央', 0.5], ['上位10%', 0.9], ['最大', 1]] as const).map(([name, t]) => ({ label: `${name} ${label(values[Math.round(t * (n - 1))])}`, radius: toRadius(t) })) : [];
  return { radius, ticks };
}
