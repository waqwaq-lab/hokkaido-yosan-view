'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { EvaluationMoney, EvaluationTags, PolicyList, PrefText } from '@/client/components/pref/EvaluationSections';
import { prefYen } from '@/app/lib/pref-format';
import type { Evaluation, Policy } from '@/types/pref-pages';

/** 図を操作したまま比較できる詳細パネル。2026-12-26 北海道版に改造: 中身を道の基本評価調書にした */
export function ProjectDetailPanel({ item, policies, onClose }: { item: Evaluation; policies: Policy[]; onClose: () => void }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { ref.current?.scrollIntoView({ block: 'nearest' }); ref.current?.focus({ preventScroll: true }); }, []);
  return <section ref={ref} tabIndex={-1} aria-label={`${item.name} の詳細`}
    onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } }}
    className="min-w-0 shrink-0 overflow-hidden rounded-xl border border-mirai-border bg-card shadow-soft outline-none xl:col-start-2 xl:row-start-1 xl:max-h-[calc(100dvh-var(--app-header-h)-48px)] xl:overflow-y-auto">
    <div className="flex items-start justify-between gap-2 border-b border-border p-4">
      <div className="min-w-0 space-y-1">
        <EvaluationTags item={item} />
        <h2 className="text-sm font-bold">{item.name}</h2>
        <p><span className="text-lg font-bold tabular-nums">{prefYen(item.cost)}</span><span className="ml-2 text-[11px] text-mirai-text-muted">2026年度の事業費</span></p>
        <p className="flex flex-wrap gap-x-3 text-[11px]">
          <Link className="text-primary-accent underline underline-offset-2" href={`/quality?detail=${item.id}`}>評価一覧で開く</Link>
          <a className="text-primary-accent underline underline-offset-2" href={`${policies[0].url}#page=${item.policies[0].page}`} target="_blank" rel="noopener noreferrer">道の調書（PDF）↗</a>
        </p>
      </div>
      <Button variant="ghost" size="icon-sm" aria-label="選択を解除" onClick={onClose}><X /></Button>
    </div>
    <div className="space-y-5 p-4">
      <PrefText title="事務事業の概要" text={item.summary} />
      <EvaluationMoney item={item} />
      <PolicyList item={item} policies={policies} link />
    </div>
  </section>;
}
