'use client';

import { useRef } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useDialogFocus } from '@/client/hooks/useDialogFocus';
import { useMediaQuery } from '@/client/hooks/useMediaQuery';
import { DetailNav, DetailSection, useDetailNav } from '@/client/components/quality/project-detail/DetailSection';
import type { Evaluation, Policy } from '@/types/pref-pages';
import { prefYen } from '@/app/lib/pref-format';
import { EvaluationMoney, EvaluationTags, PolicyList, PrefText } from './EvaluationSections';

const NAV = [
  { id: 'pd-money', label: '事業費と人員' }, { id: 'pd-about', label: '事業の概要' }, { id: 'pd-policy', label: '施策の目標と評価' },
] as const;

/** 事業の詳細窓。元の ScoreDetailDialog の枠と目次をそのまま使い、中身を道の基本評価調書にした（2026-12-26 北海道版） */
export function EvaluationDialog({ item, policies, position, onClose, onPrev, onNext }: {
  item: Evaluation; policies: Policy[]; position?: string; onClose: () => void; onPrev?: () => void; onNext?: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  useDialogFocus(dialogRef, onClose);
  const nav = useDetailNav(scrollRef, NAV, String(item.id));
  const desktop = useMediaQuery('(min-width: 1024px)', true);
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40" onClick={onClose}>
    <div ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={`${item.name} の詳細`} onClick={e => e.stopPropagation()}
      className="mx-4 flex max-h-[92dvh] w-full min-w-0 max-w-6xl flex-col rounded-3xl border border-mirai-border bg-card shadow-soft">
      <header className="flex shrink-0 items-start justify-between gap-2 rounded-t-3xl border-b border-mirai-border bg-mirai-surface-gray px-3 py-3 min-[360px]:px-6 lg:px-8 lg:py-4">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="m-0 text-sm font-bold leading-snug text-mirai-text lg:text-xl">{item.name}</h1>
            {position && <span className="flex items-center gap-1 text-xs">
              <Button variant="outline" size="xs" onClick={onPrev} disabled={!onPrev} aria-label="前の事業" className="border-mirai-border"><ChevronUp className="size-3.5" />前</Button>
              <Button variant="outline" size="xs" onClick={onNext} disabled={!onNext} aria-label="次の事業" className="border-mirai-border"><ChevronDown className="size-3.5" />次</Button>
              <span className="tabular-nums text-mirai-text-muted">{position}</span>
            </span>}
          </div>
          <EvaluationTags item={item} />
          <p className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs lg:text-sm">
            <span><span className="text-mirai-text-muted">2026年度の事業費 </span><strong className="tabular-nums">{prefYen(item.cost)}</strong></span>
            <a href={`${policies[0].url}#page=${item.policies[0].page}`} target="_blank" rel="noopener noreferrer" className="text-primary-accent hover:underline">道の調書（PDF）で確かめる ↗</a>
          </p>
        </div>
        <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="閉じる（Esc）" title="閉じる（Esc）" className="shrink-0 text-mirai-text-muted"><X className="size-4" /></Button>
      </header>
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
        {!desktop && <DetailNav nav={nav} variant="bar" />}
        <div className="lg:flex lg:items-stretch">
          {desktop && <div className="w-44 shrink-0 border-r border-mirai-border"><DetailNav nav={nav} variant="side" /></div>}
          <div className="min-w-0 lg:flex-1">
            <DetailSection id="pd-money" title="事業費と人員"><EvaluationMoney item={item} /></DetailSection>
            <DetailSection id="pd-about" title="事業の概要"><PrefText title="事務事業の概要" text={item.summary} /></DetailSection>
            <DetailSection id="pd-policy" title="施策の目標と評価"><PolicyList key={item.id} item={item} policies={policies} /></DetailSection>
          </div>
        </div>
      </div>
    </div>
  </div>;
}
