import Link from 'next/link';
import type { Evaluation, Policy } from '@/types/pref-pages';
import { prefYen } from '@/app/lib/pref-format';
import { BUDGET_YEARS } from '@/app/lib/evaluations';
import { RatingBadge } from './RatingBadge';

/** 北海道版: 基本評価調書の中身（2026-12-26 追加）。評価一覧の詳細窓とバブル図の詳細欄で共用する */
const people = (n: number | null) => n === null ? '記載なし' : `${n.toLocaleString('ja-JP')}人`;
const sen = (yen: number | null) => yen === null ? '記載なし' : `${(yen / 1000).toLocaleString('ja-JP')}千円`;

export function EvaluationMoney({ item }: { item: Evaluation }) {
  const rows: [string, string][] = [
    ['2026年度の事業費', sen(item.cost)], ['うち一般財源', sen(item.general)], ['前年度からの繰越事業費（別枠）', sen(item.carry)],
    ['人員', `${people(item.staff.total)}（本庁 ${people(item.staff.hq)}、出先機関 ${people(item.staff.branch)}）`], ['フルコスト', sen(item.full)],
  ];
  return <div className="space-y-3">
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-xs">
      {rows.map(([k, v]) => <div key={k} className="contents"><dt className="text-mirai-text-muted">{k}</dt><dd className="text-right font-bold tabular-nums">{v}</dd></div>)}
    </dl>
    <p className="text-[11px] leading-relaxed text-mirai-text-muted">フルコストは、事業費に人員1人あたり849万6千円を足した額です（調書の数字から逆算し、全事業で合うことを確かめました）。0円の多くは、職員だけで行う仕事です。</p>
    {item.notes.map(n => <p key={n} className="rounded-md bg-mirai-surface px-3 py-2 text-xs leading-relaxed">{n}</p>)}
  </div>;
}

/** 道の文章。空欄は空欄と示す */
export function PrefText({ title, text }: { title: string; text: string }) {
  return <div>
    <h3 className="mb-1 text-xs font-bold text-mirai-text-secondary">{title}</h3>
    <p className="whitespace-pre-wrap text-sm leading-relaxed">{text || <span className="text-mirai-text-muted">調書の欄が空欄です。</span>}</p>
  </div>;
}

export function EvaluationTags({ item }: { item: Evaluation }) {
  return <span className="flex flex-wrap items-center gap-1.5 text-[11px] text-mirai-text-muted lg:text-xs">
    <span className="rounded-md bg-mirai-surface-light px-1.5 py-0.5 tabular-nums text-mirai-text-subtle" title="このサイトで付けた番号（道の番号ではありません）">No.{item.id}</span>
    <span className="font-medium">{item.bureau} {item.division}</span>
    <span>経費区分：{item.category || '記載なし'}</span>
    <span>道の整理番号：{item.no}</span>
  </span>;
}

export function PolicyIndicators({ policy }: { policy: Policy }) {
  if (!policy.indicators.length) return <p className="text-xs text-mirai-text-muted">この施策の調書には、成果指標が載っていません。</p>;
  return <ul className="m-0 list-none space-y-4 p-0">
    {policy.indicators.map((x, i) => <li key={i} className="space-y-2">
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm font-bold">{x.name}
        <span className="text-xs font-normal text-mirai-text-muted">{[x.unit && `単位：${x.unit}`, x.direction && `めざす向き：${x.direction}`].filter(Boolean).join('　')}</span></p>
      <div className="overflow-x-auto"><table className="w-full min-w-[30rem] text-xs tabular-nums">
        <thead className="bg-mirai-surface text-mirai-text-muted"><tr><th className="px-2 py-1 text-left font-normal">年度</th>
          {x.years.map((y, k) => <th key={k} className="px-2 py-1 text-right font-normal">{y || '—'}</th>)}
          <th className="px-2 py-1 text-right font-normal">最終目標{x.goalYear && `（${x.goalYear}）`}</th><th className="px-2 py-1 text-right font-normal">達成率</th><th className="px-2 py-1 text-right font-normal">道の判定</th></tr></thead>
        <tbody>
          <tr><th className="px-2 py-1 text-left font-normal">目標値</th>{x.target.map((v, k) => <td key={k} className="px-2 py-1 text-right">{v || '空欄'}</td>)}
            <td className="px-2 py-1 text-right">{x.goal || '空欄'}</td><td rowSpan={2} className="px-2 py-1 text-right font-bold">{x.rate || '空欄'}</td><td rowSpan={2} className="px-2 py-1 text-right font-bold">{x.grade || '空欄'}</td></tr>
          <tr><th className="px-2 py-1 text-left font-normal">実績値</th>{x.actual.map((v, k) => <td key={k} className="px-2 py-1 text-right font-bold">{v || '空欄'}</td>)}<td /></tr>
        </tbody>
      </table></div>
      {x.analysis && <p className="text-xs leading-relaxed"><span className="font-bold text-mirai-text-secondary">道の分析：</span>{x.analysis}</p>}
    </li>)}
  </ul>;
}

/** 事業が載っている施策。目標・指標・判定は、事業ごとではなく施策ごとに書かれている */
export function PolicyList({ item, policies, link }: { item: Evaluation; policies: Policy[]; link?: boolean }) {
  return <div className="space-y-3">
    <p className="text-xs leading-relaxed text-mirai-text-muted">目標、指標、判定は、道が施策（いくつかの事業をまとめたもの）ごとに書いたものです。この事業だけの成果や判定ではありません。</p>
    {policies.map((p, i) => { const at = item.policies[i];
      return <details key={p.code} open={i === 0} className="rounded-xl border border-mirai-border">
        <summary className="cursor-pointer px-3 py-2 text-sm font-bold"><span className="mr-2 text-xs font-normal tabular-nums text-mirai-text-muted">施策{p.code}</span>{p.name}<span className="ml-2"><RatingBadge rating={p.rating} /></span></summary>
        <div className="space-y-4 border-t border-border px-3 py-3">
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
            <dt className="text-mirai-text-muted">担当</dt><dd>{p.bureau}（{p.divisions}）</dd>
            <dt className="text-mirai-text-muted">施策の予算額</dt><dd className="tabular-nums">{p.budgets.map((b, k) => `${BUDGET_YEARS[k]}年度 ${prefYen(b)}`).join('、')}</dd>
            <dt className="text-mirai-text-muted">この事業への対応方針</dt><dd>{at.direction || '記載なし'}</dd>
            <dt className="text-mirai-text-muted">出典</dt><dd><a href={`${p.url}#page=${at.page}`} target="_blank" rel="noopener noreferrer" className="text-primary-accent underline underline-offset-2">基本評価調書（PDF）{at.page}ページ ↗</a>
              {link && <Link href={`/quality?policy=${p.code}`} className="ml-3 text-primary-accent underline underline-offset-2">この施策の事業を一覧で見る</Link>}</dd>
          </dl>
          <PrefText title="施策の目標" text={p.goal} />
          <PolicyIndicators policy={p} />
          <PrefText title="現状と課題" text={p.issues} />
          <PrefText title="今年度の取組" text={p.actions} />
          <PrefText title="実績と成果" text={p.results} />
          <PrefText title="今後の対応方針" text={p.plans.join('\n')} />
        </div>
      </details>; })}
    <p className="text-xs leading-relaxed text-mirai-text-muted">文章は、道の調書（PDF）から自動で読み取ったものです。読み取りの誤りがありうるため、正確な内容は原本で確かめてください。</p>
  </div>;
}
