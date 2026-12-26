'use client';

import { useState } from 'react';
import { GAP_2035, MEASURE_DEFAULTS, RESERVE_PLAN, estimateEffects, type Measures } from '@/app/lib/issues';

const SLIDERS: readonly { key: keyof Measures; label: string; min: number; max: number; step: number; show: (v: number) => string }[] = [
  { key: 'otherCosts', label: 'その他の歳出（1,900億円）を減らす', min: 0, max: 20, step: 1, show: v => `${v}%減` },
  { key: 'tax', label: '道税が、道の見通しよりさらに伸びる', min: 0, max: 2, step: 0.5, show: v => `年${v}%` },
  { key: 'reserve', label: '返済のための積み立てを毎年戻す額', min: RESERVE_PLAN, max: 250, step: 10, show: v => `${v}億円` },
];
const round10 = (v: number) => (Math.round(v / 10) * 10).toLocaleString('ja-JP');

/** 「どこまでやれば足りるか」の試算（2026-12-26。札幌市版をもとにした）。計算は app/lib/issues.ts */
export function IssueSimulator() {
  const [measures, setMeasures] = useState<Measures>(MEASURE_DEFAULTS);
  const r = estimateEffects(measures);
  const scale = Math.max(GAP_2035 + r.reserveCost, r.total);
  return <div className="grid gap-6 md:grid-cols-2">
    <div className="space-y-4">
      {SLIDERS.map(s => <label key={s.key} className="block text-sm">
        <span className="flex items-baseline justify-between gap-3"><span>{s.label}</span><b className="whitespace-nowrap tabular-nums">{s.show(measures[s.key])}</b></span>
        <input type="range" min={s.min} max={s.max} step={s.step} value={measures[s.key]} aria-valuetext={s.show(measures[s.key])}
          onChange={e => { const value = Number(e.target.value); setMeasures(m => ({ ...m, [s.key]: value })); }}
          className="mt-1 h-8 w-full cursor-pointer accent-[var(--primary-accent)]" />
      </label>)}
    </div>
    <div>
      <p className="text-sm">2035年度に残る不足（試算）</p>
      <p role="status" className="mt-1 text-3xl font-bold tabular-nums">{r.left > 0 ? `約${round10(r.left)}億円` : 'なし（計算上は足りる）'}</p>
      <div className="mt-3 flex h-5 gap-0.5 overflow-hidden rounded bg-mirai-surface-gray" aria-hidden="true">
        {[r.otherCosts, r.tax].map((v, i) => <i key={i} className="block h-full bg-primary" style={{ width: `${v / scale * 100}%` }} />)}
      </div>
      <dl className="mt-3 space-y-1 text-sm tabular-nums">
        <div className="flex justify-between gap-3"><dt>その他の歳出を減らす</dt><dd>約{Math.round(r.otherCosts)}億円</dd></div>
        <div className="flex justify-between gap-3"><dt>道税の伸び</dt><dd>約{Math.round(r.tax)}億円</dd></div>
        <div className="flex justify-between gap-3 border-t border-mirai-border pt-1 font-bold"><dt>埋まる額の合計</dt><dd>約{Math.round(r.total)}億円</dd></div>
        <div className="flex justify-between gap-3"><dt>積み立てを増やす分（不足が増える）</dt><dd>{r.reserveCost ? `+${r.reserveCost}億円` : '0円'}</dd></div>
      </dl>
      <p className="mt-3 border-t border-mirai-border pt-3 text-sm leading-relaxed">返済のための積み立ての不足は、2035年度末に<b className="tabular-nums">{r.shortage2035 > 0 ? `約${round10(r.shortage2035)}億円` : '0円'}</b>。なくなるのは<b className="tabular-nums">{r.filledIn}年度</b>です。</p>
    </div>
  </div>;
}
