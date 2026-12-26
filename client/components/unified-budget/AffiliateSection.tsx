'use client';

/** 北海道版: サンキー図で選んだ関与団体の、支払いの内訳（2026-12-26。札幌市版の出資団体の欄をもとにした）。評価や意見は書かない */
import Link from 'next/link';
import type { Affiliate } from '@/types/pref-pages';
import { AFFILIATE_YEARS, KIND_KEYS, PAYMENT_KINDS, paymentTotal } from '@/app/lib/affiliates';
import { formatBudgetFromYen } from '@/client/lib/formatBudget';
import { cn } from '@/lib/utils';
import { FactRow } from './FactRow';

const yen = (n: number) => (n === 0 ? '0円' : formatBudgetFromYen(n));

export function AffiliateSection({ affiliate: a, year }: { affiliate: Affiliate; year: number }) {
  const cell = (y: number) => cn('py-1 pl-2 text-right tabular-nums', y === year && 'font-bold text-mirai-text');
  const row = (label: string, amounts: number[], border = false) => <tr key={label} className={cn(border && 'border-t border-border')}>
    <th scope="row" className="whitespace-nowrap py-1 text-left font-normal">{label}</th>
    {AFFILIATE_YEARS.map((y, i) => <td key={y} className={cell(y)}>{yen(amounts[i])}</td>)}
  </tr>;
  return <div className="space-y-3 pb-1 text-xs text-mirai-text-secondary">
    <table className="w-full">
      <caption className="mb-1 text-left text-xs font-bold text-mirai-text">道からの支払い（決算）</caption>
      <thead><tr className="border-b border-border text-mirai-text-muted"><th scope="col" className="text-left font-normal">種類</th>
        {AFFILIATE_YEARS.map(y => <th key={y} scope="col" className={cell(y)}>{y}年度</th>)}</tr></thead>
      <tbody>
        {KIND_KEYS.map(k => row(PAYMENT_KINDS[k], a.payments.map(p => p[k])))}
        {row('合計', a.payments.map(paymentTotal), true)}
        {a.payments.some(p => p.loan > 0) && row('貸付金（別枠）', a.payments.map(p => p.loan), true)}
      </tbody>
    </table>
    <p className="leading-relaxed">左の予算の内訳ではありません。どの款や項から払われたかは、この資料では分かりません。委託料は、競争なしの随意契約の分だけです。負担金に、道立施設の指定管理の分は入っていません。</p>
    <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 border-t border-border pt-3">
      <FactRow k="団体の種類" v={a.form} />
      <FactRow k="担当" v={`${a.department} ${a.division}`} />
      <FactRow k="道の出資・出えんの割合" v={a.ratio === 0 ? 'なし（0%）' : `${a.ratio}%`} />
    </dl>
    <p><a href={`${a.url}#page=${a.page}`} target="_blank" rel="noopener noreferrer" className="text-primary-accent underline underline-offset-2">出典（令和7年度関与団体点検調書・PDF）</a>
      <Link href={`/affiliates?id=${a.id}`} className="ml-4 text-primary-accent underline underline-offset-2">関与団体の一覧で見る</Link></p>
  </div>;
}
