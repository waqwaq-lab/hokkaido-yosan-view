'use client';

/**
 * 北海道版: 歳入の款・歳出の款・項の詳細（当初予算の推移・項の内訳・目と事業）。2026-12-26 追加。
 * 元の rs-vis の UnifiedProjectSections（国の事業の説明を API で引く）の代わり。中身は生成済みグラフのノードに入っている。
 */
import type { PrefItem } from '@/types/unified-budget';
import { formatBudgetFromYen } from '@/client/lib/formatBudget';
import { cn } from '@/lib/utils';

const HEADING = 'mb-1 text-xs font-bold text-mirai-text';

function AmountRow({ name, amount, strong }: { name: string; amount: number; strong?: boolean }) {
  return <div className={cn('flex justify-between gap-3', strong && 'font-bold text-mirai-text')}>
    <dt>{name}</dt>
    <dd className="shrink-0 tabular-nums">{formatBudgetFromYen(amount)}</dd>
  </div>;
}

export function PrefItemSection({ item, year }: { item: PrefItem; year: number }) {
  const max = Math.max(1, ...item.history.map(h => h.amount ?? 0));
  const missing = item.history.some(h => h.amount === null);
  return <div className="mt-3 space-y-3 text-xs text-mirai-text-secondary">
    <section aria-label="当初予算の推移" className="border-t border-border pt-3">
      <h3 className={HEADING}>当初予算の推移</h3>
      <dl className="space-y-1">
        {item.history.map(h => <div key={h.year} className="grid grid-cols-[4.5rem_1fr_6rem] items-center gap-2">
          <dt className={cn('tabular-nums', h.year === year && 'font-bold text-mirai-text')}>{h.year}年度</dt>
          <dd aria-hidden className="h-2.5 rounded-full bg-mirai-surface">
            {h.amount !== null && <span className={cn('block h-full rounded-full', h.year === year ? 'bg-primary' : 'bg-primary/40')} style={{ width: `${Math.max(1, 100 * h.amount / max)}%` }} />}
          </dd>
          <dd className={cn('text-right tabular-nums', h.year === year && 'font-bold text-mirai-text')}>{h.amount === null ? '—' : formatBudgetFromYen(h.amount)}</dd>
        </div>)}
      </dl>
      <p className="mt-1 text-[11px] leading-relaxed text-mirai-text-muted">
        会計・款・項の名前が完全に同じものを並べています。部の間で仕事を移した年度は、同じ名前でも中身が違うことがあります。
        {missing && '「—」は同じ名前がない年度です。名前が変わった場合も含み、0円とは限りません。'}
      </p>
    </section>
    {item.items && <section aria-label="項の内訳" className="border-t border-border pt-3">
      <h3 className={HEADING}>項の内訳</h3>
      <dl className="space-y-0.5">{item.items.map(i => <AmountRow key={i.name} {...i} />)}</dl>
    </section>}
    {item.moku && <section aria-label="目と事業" className="border-t border-border pt-3">
      <h3 className={HEADING}>目と事業</h3>
      <div className="space-y-2">
        {item.moku.items.map(m => <dl key={m.name} className="space-y-0.5">
          <AmountRow name={m.name} amount={m.amount} strong />
          <div className="space-y-0.5 border-l-2 border-mirai-border pl-2">{m.programs.map(p => <AmountRow key={p.name} {...p} />)}</div>
        </dl>)}
      </div>
      <p className="mt-1 text-[11px] leading-relaxed text-mirai-text-muted">
        太字が目、その下が事業です。出典：<a href={item.moku.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-primary-accent underline underline-offset-2">北海道「{item.moku.sourceTitle}」{item.moku.page}ページ（PDF）</a>。
        項・目・事業のつながりを確かめられたのは、2026年度の総合政策費だけです。ほかの款は、2026年12月26日の時点で見つけられませんでした。
      </p>
    </section>}
  </div>;
}
