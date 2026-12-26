import type { PolicyRating } from '@/types/pref-pages';

/** 施策の「総合判定」。道が付けた判定をそのまま出す。事業そのものの判定ではないので、良し悪しの色は付けない */
export function RatingBadge({ rating }: { rating: PolicyRating }) {
  const cls = rating === '順調' ? 'border-primary bg-mirai-surface-teal text-primary-accent'
    : rating === '概ね順調' ? 'border-mirai-border bg-mirai-surface text-mirai-text-secondary' : 'border-mirai-text-muted bg-card text-mirai-text';
  return <span className={`inline-block whitespace-nowrap rounded-md border px-1.5 py-0.5 text-[11px] font-bold ${cls}`}>{rating}</span>;
}
