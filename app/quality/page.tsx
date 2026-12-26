'use client';

/**
 * 評価一覧。2026-12-26 北海道版に改造: 道の基本評価調書（121施策・2,257事業）を
 * 元と同じ並び（見出し → 分布の棒と絞り込み → 表 → 詳細窓）で見せる。点数は付けない。
 */
import { Fragment, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { isPagePath } from '@/app/lib/site-url';
import { SlidersHorizontal } from 'lucide-react';
import { AppHeader } from '@/components/navigation/AppHeader';
import { MultiSelectDropdown } from '@/components/filters/MultiSelectDropdown';
import { Button } from '@/components/ui/button';
import { HeaderHelp } from '@/client/components/HeaderHelp';
import LoadingSpinner from '@/client/components/LoadingSpinner';
import { DataNote } from '@/client/components/pref/DataNote';
import { EvaluationDialog } from '@/client/components/pref/EvaluationDialog';
import { EvaluationMoney, EvaluationTags, PrefText } from '@/client/components/pref/EvaluationSections';
import { RatingBadge } from '@/client/components/pref/RatingBadge';
import { usePrefData } from '@/client/hooks/usePrefData';
import { cn } from '@/lib/utils';
import { prefYen } from '@/app/lib/pref-format';
import { EVALUATION_SOURCES } from '@/app/lib/city-sources';
import type { Evaluation, EvaluationsFile, Policy } from '@/types/pref-pages';
import {
  AMOUNT_BINS, EVALUATIONS_PATH, EVALUATION_FILTER_DEFAULT, EVALUATION_PAGE_SIZE as PAGE_SIZE, EVALUATION_SORTS, NO_DIRECTION, RATINGS,
  amountBin, directionsOf, evaluationParams, filterEvaluations, isTextSort, policiesOf, policyMap, ratingsOf, readEvaluationFilter, sortEvaluations,
  type EvaluationFilter, type EvaluationSort,
} from '@/app/lib/evaluations';

const NONE: Evaluation[] = [];
const NO_POLICIES: Policy[] = [];

const COLUMNS: { label: string; key?: EvaluationSort; width: number; right?: boolean; help?: string }[] = [
  { label: '番号', key: 'id', width: 56, help: 'このサイトで付けた番号です。道の番号ではありません。' },
  { label: '事業名', key: 'name', width: 270 },
  { label: '詳細', width: 60 },
  { label: '2026年度の事業費', key: 'cost', width: 124, right: true, help: '調書に載っている2026年度（令和8年度）の事業費です。' },
  { label: 'うち一般財源', key: 'general', width: 104, right: true, help: '使いみちの決まっていない、道税や地方交付税などのお金です。' },
  { label: 'フルコスト', key: 'full', width: 104, right: true, help: '事業費に、人員の分の人件費を足した額です。' },
  { label: '人員', key: 'staff', width: 76, right: true, help: '本庁と出先機関の人数の計です。' },
  { label: '施策の判定', key: 'rating', width: 150, help: '事業が載っている施策に、道が付けた総合判定です。事業そのものの判定ではありません。' },
  { label: '対応の方針', width: 130, help: '道が事業に付けた、一次政策評価の方向性です。書いていない事業が多くあります。' },
  { label: '部局', key: 'bureau', width: 110 },
  { label: '課', width: 130 },
  { label: '経費区分', width: 120 },
];
const select = 'cursor-pointer rounded-md border border-mirai-border bg-card px-2 py-1.5 text-xs text-mirai-text outline-none focus-visible:ring-[3px] focus-visible:ring-primary/40';

export default function QualityPage() {
  const { data, retry } = usePrefData<EvaluationsFile>(EVALUATIONS_PATH);
  const [filter, setFilter] = useState<EvaluationFilter>(EVALUATION_FILTER_DEFAULT);
  const [ready, setReady] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [expanded, setExpanded] = useState<number | null>(null);
  const scroll = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const restore = () => { setFilter(readEvaluationFilter(new URLSearchParams(window.location.search))); setReady(true); };
    restore();
    window.addEventListener('popstate', restore);
    return () => window.removeEventListener('popstate', restore);
  }, []);
  useEffect(() => {
    if (!ready || !isPagePath(window.location.pathname, '/quality')) return;
    const params = evaluationParams(filter);
    const url = window.location.pathname + (params ? '?' + params : '');
    if (url !== window.location.pathname + window.location.search) window.history.replaceState(null, '', url);
  }, [filter, ready]);

  const all = data?.items ?? NONE;
  const map = useMemo(() => policyMap(data?.policies ?? NO_POLICIES), [data]);
  const change = (patch: Partial<EvaluationFilter>) => { setExpanded(null); setFilter(f => ({ ...f, page: 1, ...patch })); };
  const deferred = useDeferredValue(filter);
  const { q, bureaus, ratings, directions, category, policy, bin, sort, desc } = deferred;
  const conditions = useMemo(() => ({ ...EVALUATION_FILTER_DEFAULT, q, bureaus, ratings, directions, category, policy, bin }), [q, bureaus, ratings, directions, category, policy, bin]);
  const rows = useMemo(() => sortEvaluations(filterEvaluations(all, conditions, map), sort, desc, map), [all, conditions, sort, desc, map]);
  const binCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const e of filterEvaluations(all, conditions, map, true)) { const k = amountBin(e.cost); m.set(k, (m.get(k) ?? 0) + 1); }
    return m;
  }, [all, conditions, map]);
  const bureauOptions = useMemo(() => [...new Set(all.map(e => e.bureau))], [all]);
  const categoryOptions = useMemo(() => [...new Set(all.map(e => e.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'ja')), [all]);
  const directionOptions = useMemo(() => [...new Set(all.flatMap(directionsOf)), NO_DIRECTION], [all]);
  const policies = data?.policies ?? NO_POLICIES;
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const page = Math.min(filter.page, totalPages);
  const pageItems = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const hasFilters = !!(filter.q || filter.bureaus.length || filter.ratings.length || filter.directions.length || filter.category || filter.policy || filter.bin);
  const clear = () => change({ q: '', bureaus: [], ratings: [], directions: [], category: '', policy: '', bin: '' });
  const goToPage = (n: number) => { setExpanded(null); setFilter(f => ({ ...f, page: n })); scroll.current?.scrollTo({ top: 0 }); };
  const sortBy = (key: EvaluationSort) => change({ sort: key, desc: filter.sort === key ? !filter.desc : !isTextSort(key) });
  const open = (id: number | null) => setFilter(f => ({ ...f, detail: id }));
  const detail = filter.detail ? all.find(e => e.id === filter.detail) : undefined;
  const index = detail ? rows.indexOf(detail) : -1;
  const maxBin = Math.max(1, ...binCounts.values());

  return <div className="flex h-dvh flex-col bg-background text-mirai-text">
    <AppHeader current="/quality">
      <Button variant="outline" size="sm" aria-expanded={filterOpen} onClick={() => setFilterOpen(v => !v)} className="h-9 border-mirai-border px-2.5 text-xs lg:hidden">
        <SlidersHorizontal className="size-3.5" />絞り込み</Button>
      <QualityHelp />
    </AppHeader>
    {data === undefined ? <LoadingSpinner className="flex-1" /> : data === null ? <div role="alert" className="p-6 text-sm">
      評価調書のデータを読み込めませんでした。<Button variant="outline" size="xs" className="ml-2" onClick={retry}>再試行する</Button></div> : <>
      <div className={cn('shrink-0 border-b border-mirai-border bg-card px-3 py-3', filterOpen && 'max-lg:hidden')}>
        <h1 className="text-lg font-bold">道の事業と施策の評価<span className="max-sm:sr-only">・事業費と人員と目標</span></h1>
        <p className="mt-1 text-xs leading-relaxed text-mirai-text-muted">北海道が自ら書いた基本評価調書を、事業ごとの一覧にしたものです。このサイトでは点数を付けていません。</p>
        <p className="mt-1 hidden flex-wrap gap-x-3 text-sm text-mirai-text-muted sm:flex">
          <span className="tabular-nums">{all.length.toLocaleString()}事業</span>
          <span className="tabular-nums">{policies.length}施策</span>
          {RATINGS.map(r => <span key={r}><span className="text-mirai-text-subtle">道の総合判定：{r}</span> <span className="tabular-nums">{policies.filter(p => p.rating === r).length}施策</span></span>)}
        </p>
        <DataNote period="2026年度の事業費、おもに2025年度までの指標の実績" sources={EVALUATION_SOURCES} />
      </div>

      <div className={cn('shrink-0 px-3 py-3 max-lg:max-h-[70dvh] max-lg:overflow-y-auto lg:block', filterOpen ? 'block' : 'hidden')}>
        <div className="flex items-start gap-4 max-md:flex-wrap">
          <div>
            <p className="mb-1 text-[11px] text-mirai-text-muted">2026年度の事業費の大きさごとの事業数（押すと絞り込み）</p>
            <div className="flex items-end gap-1">
              {AMOUNT_BINS.map(b => { const n = binCounts.get(b.key) ?? 0, active = filter.bin === b.key;
                return <button key={b.key} type="button" aria-pressed={active} aria-label={`${b.label} ${n}件`} onClick={() => change({ bin: active ? '' : b.key })}
                  className={cn('flex w-[38px] flex-col items-center rounded-md px-0.5 focus-visible:outline-2 focus-visible:outline-primary-accent sm:w-[46px]', active && 'bg-mirai-surface-teal ring-1 ring-primary')}>
                  <span className="mb-0.5 text-[10px] tabular-nums text-mirai-text-muted">{n || ''}</span>
                  <span className={cn('w-full max-w-7 rounded-sm', b.key === 'none' ? 'bg-mirai-text-muted/50' : 'bg-primary')} style={{ height: Math.max(2, n / maxBin * 56) }} />
                  <span className="mt-1 whitespace-nowrap text-[9px] tabular-nums text-mirai-text-muted">{b.label}</span>
                </button>; })}
            </div>
          </div>
          <div className="flex min-w-0 flex-auto flex-col gap-2 max-md:basis-full">
            <div className="flex flex-wrap items-center gap-2">
              <input type="search" aria-label="事業を検索" placeholder="事業名・概要・部局・施策名で検索..." maxLength={200} value={filter.q} onChange={e => change({ q: e.target.value })}
                className="min-w-[140px] grow rounded-md border border-mirai-border bg-card px-3 py-1.5 text-xs outline-none placeholder:text-mirai-text-placeholder focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/40 xl:text-sm" />
              <div className="w-[170px]"><MultiSelectDropdown options={bureauOptions} selected={filter.bureaus} onChange={v => change({ bureaus: v })} allLabel="部局" placeholder="部局：すべて" minWidth={0} placeholderTone="strong" triggerClassName={select + ' pr-10'} /></div>
              <div className="w-[170px]"><MultiSelectDropdown options={[...RATINGS]} selected={filter.ratings} onChange={v => change({ ratings: v })} allLabel="施策の判定" placeholder="施策の判定：すべて" minWidth={0} placeholderTone="strong" triggerClassName={select + ' pr-10'} /></div>
              <div className="w-[170px]"><MultiSelectDropdown options={directionOptions} selected={filter.directions} onChange={v => change({ directions: v })} allLabel="対応の方針" placeholder="対応の方針：すべて" minWidth={0} placeholderTone="strong" triggerClassName={select + ' pr-10'} /></div>
              <select aria-label="経費区分" value={filter.category} onChange={e => change({ category: e.target.value })} className={select}>
                <option value="">経費区分：すべて</option>{categoryOptions.map(c => <option key={c}>{c}</option>)}
              </select>
              <select aria-label="施策" value={filter.policy} onChange={e => change({ policy: e.target.value })} className={select + ' max-w-[220px]'}>
                <option value="">施策：すべて</option>{policies.map(p => <option key={p.code} value={p.code}>{p.code} {p.name}</option>)}
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span role="status" className="tabular-nums">表示 <strong className={rows.length !== all.length ? 'text-primary-accent' : ''} data-testid="quality-match-count">{rows.length.toLocaleString()}</strong> / {all.length.toLocaleString()}事業</span>
              <Button variant="ghost" size="xs" onClick={clear} disabled={!hasFilters} className="text-mirai-text-muted">✕ 条件をクリア</Button>
              <span className="text-mirai-text-muted">1つの事業が複数の施策に載ることがあるため、金額の合計は出していません。</span>
            </div>
          </div>
        </div>
        <Button className="mt-3 w-full lg:hidden" onClick={() => setFilterOpen(false)}>結果を見る（{rows.length.toLocaleString()}件）</Button>
      </div>

      <div className={cn('flex shrink-0 flex-wrap items-center gap-2 px-3 py-2 text-xs lg:pt-0', filterOpen && 'max-lg:hidden')}>
        <input type="search" aria-label="事業を検索" placeholder="事業名・概要・施策名" maxLength={200} value={filter.q} onChange={e => change({ q: e.target.value })} className="w-full rounded-lg border border-mirai-border bg-card p-2 text-sm lg:hidden" />
        <span className="shrink-0 tabular-nums lg:hidden">{rows.length.toLocaleString()}件</span>
        <label htmlFor="quality-sort" className="shrink-0">並び順</label>
        <select id="quality-sort" value={filter.sort} onChange={e => { const key = e.target.value as EvaluationSort; change({ sort: key, desc: !isTextSort(key) }); }} className="min-w-0 flex-1 rounded border border-mirai-border bg-card p-2 sm:h-7 sm:flex-none sm:px-1.5 sm:py-0.5">
          {Object.entries(EVALUATION_SORTS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
        </select>
        <Button variant="outline" size="xs" onClick={() => change({ desc: !filter.desc })}>{filter.desc ? '降順' : '昇順'}</Button>
        {hasFilters && <Button variant="ghost" size="xs" className="text-primary-accent lg:hidden" onClick={clear}>条件をクリア</Button>}
      </div>

      <div className="flex min-h-56 w-full flex-1 flex-col px-3 pb-4">
        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-mirai-border bg-card shadow-xs">
          <div ref={scroll} className="relative min-h-0 flex-1 overflow-auto">
            <ul aria-label="事業の評価" className="divide-y divide-mirai-border md:hidden">
              {pageItems.map(e => <li key={e.id} className="space-y-3 p-4">
                <div><p className="text-xs text-mirai-text-muted">{e.bureau} · No.{e.id}</p><h2 className="mt-1 break-words text-sm font-bold leading-relaxed">{e.name}</h2></div>
                <p className="flex flex-wrap items-center gap-1 text-xs"><span className="text-mirai-text-muted">施策の判定</span>{ratingsOf(e, map).map(r => <RatingBadge key={r} rating={r} />)}</p>
                <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs tabular-nums">
                  {([['2026年度の事業費', prefYen(e.cost)], ['うち一般財源', prefYen(e.general)], ['フルコスト', prefYen(e.full)], ['人員', e.staff.total === null ? '記載なし' : `${e.staff.total}人`]] as const).map(([k, v]) =>
                    <div key={k}><dt className="text-mirai-text-muted">{k}</dt><dd className="mt-0.5 font-bold">{v}</dd></div>)}
                </dl>
                <Button variant="outline" size="sm" className="w-full" onClick={() => open(e.id)}>事業と施策の詳細</Button>
              </li>)}
            </ul>
            <table aria-label="事業の評価" className="hidden w-full table-fixed text-xs md:table" style={{ minWidth: COLUMNS.reduce((s, c) => s + c.width, 0) }}>
              <colgroup>{COLUMNS.map(c => <col key={c.label} style={{ width: c.width }} />)}</colgroup>
              <thead className="sticky top-0 z-10 bg-mirai-surface text-mirai-text-subtle"><tr>
                {COLUMNS.map(({ label, key, right, help }) => <th key={label} title={help} aria-sort={key && filter.sort === key ? (filter.desc ? 'descending' : 'ascending') : undefined}
                  className={cn('whitespace-nowrap px-2 py-2', right ? 'text-right' : label === '詳細' ? 'text-center' : 'text-left')}>
                  {key ? <button type="button" className="font-bold hover:text-mirai-text" onClick={() => sortBy(key)}>{label}{filter.sort === key && <span aria-hidden>{filter.desc ? ' ▼' : ' ▲'}</span>}</button> : label}</th>)}
              </tr></thead>
              <tbody className="divide-y divide-border">
                {pageItems.map(e => { const money = 'whitespace-nowrap px-2 py-1.5 text-right tabular-nums text-mirai-text-subtle';
                  return <Fragment key={e.id}>
                    <tr className="cursor-pointer transition-colors hover:bg-mirai-surface-teal/60" onClick={() => setExpanded(expanded === e.id ? null : e.id)}>
                      <td className="px-2 py-1.5 tabular-nums text-mirai-text-muted">{e.id}</td>
                      <td className="truncate px-2 py-1.5" title={e.name}>{e.name}</td>
                      <td className="px-2 py-1.5 text-center"><Button variant="outline" size="xs" aria-label={`${e.name}の詳細`} onClick={ev => { ev.stopPropagation(); open(e.id); }} className="h-6 border-primary px-2 text-[11px] font-medium text-primary-accent shadow-none">詳細</Button></td>
                      <td className={money + ' font-bold text-mirai-text'}>{prefYen(e.cost)}</td>
                      <td className={money}>{prefYen(e.general)}</td>
                      <td className={money}>{prefYen(e.full)}</td>
                      <td className={money}>{e.staff.total === null ? '記載なし' : `${e.staff.total}人`}</td>
                      <td className="px-2 py-1.5"><span className="flex gap-1 overflow-hidden">{ratingsOf(e, map).map(r => <RatingBadge key={r} rating={r} />)}</span></td>
                      <td className="truncate px-2 py-1.5 text-mirai-text-subtle" title={directionsOf(e).join('・')}>{directionsOf(e).join('・') || '記載なし'}</td>
                      <td className="truncate px-2 py-1.5 text-mirai-text-subtle" title={e.bureau}>{e.bureau}</td>
                      <td className="truncate px-2 py-1.5 text-mirai-text-subtle" title={e.division}>{e.division}</td>
                      <td className="truncate px-2 py-1.5 text-mirai-text-subtle" title={e.category}>{e.category || '記載なし'}</td>
                    </tr>
                    {expanded === e.id && <tr className="bg-mirai-surface-gray"><td colSpan={COLUMNS.length} className="px-4 py-3">
                      <div className="sticky left-4 w-[min(72rem,calc(100vw-4rem))] space-y-3">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1"><strong className="text-sm">{e.name}</strong><EvaluationTags item={e} /></div>
                        <div className="grid gap-5 lg:grid-cols-2">
                          <div className="space-y-3"><PrefText title="事務事業の概要" text={e.summary} />
                            <div><h3 className="mb-1 text-xs font-bold text-mirai-text-secondary">載っている施策</h3>
                              <ul className="m-0 list-none space-y-1 p-0 text-sm">{policiesOf(e, map).map(p => <li key={p.code} className="flex flex-wrap items-center gap-2">{p.name}<RatingBadge rating={p.rating} /></li>)}</ul></div></div>
                          <EvaluationMoney item={e} />
                        </div>
                      </div></td></tr>}
                  </Fragment>; })}
              </tbody>
            </table>
            {!pageItems.length && <div className="px-4 py-16 text-center text-sm text-mirai-text-muted">条件に合う事業がありません
              <div><Button variant="outline" size="sm" onClick={clear} className="mt-3 border-mirai-border text-xs">すべての絞り込みを解除</Button></div></div>}
          </div>
          {totalPages > 1 && <nav aria-label="ページ" className="flex shrink-0 items-center justify-between gap-2 border-t border-mirai-border bg-mirai-surface-gray px-3 py-1.5">
            <Button variant="outline" size="xs" onClick={() => goToPage(page - 1)} disabled={page === 1} className="border-mirai-border">前へ</Button>
            <span className="text-xs tabular-nums text-mirai-text-muted">{page} / {totalPages}<span className="ml-2">{((page - 1) * PAGE_SIZE + 1).toLocaleString()}–{Math.min(page * PAGE_SIZE, rows.length).toLocaleString()} 件目</span></span>
            <Button variant="outline" size="xs" onClick={() => goToPage(page + 1)} disabled={page === totalPages} className="border-mirai-border">次へ</Button>
          </nav>}
        </div>
      </div>
    </>}
    {detail && <EvaluationDialog item={detail} policies={policiesOf(detail, map)} position={index >= 0 ? `${index + 1} / ${rows.length}` : undefined} onClose={() => open(null)}
      onPrev={index > 0 ? () => open(rows[index - 1].id) : undefined} onNext={index >= 0 && index < rows.length - 1 ? () => open(rows[index + 1].id) : undefined} />}
  </div>;
}

function QualityHelp() {
  return <HeaderHelp id="quality-help" label="評価一覧の説明">
    <h2 className="mb-2 text-[13px] font-bold">この一覧で分かること</h2>
    <p className="text-mirai-text-subtle">北海道が令和8年度（2026年度）に作った基本評価調書です。121の施策と、それを形づくる2,257の事業について、事業費と人員、施策の目標と指標、道の判定を読めます。このサイトで点数や順位は付けていません。</p>
    <h2 className="mb-2 mt-4 text-[13px] font-bold">判定の見方</h2>
    <ul className="m-0 list-disc space-y-1 pl-4 text-mirai-text-subtle">
      <li>「施策の判定」は、道が施策に付けた総合判定（順調、概ね順調、やや遅れている、遅れている）です。成果指標の達成率などから、道が決めています。</li>
      <li>判定は施策ごとです。事業そのものがうまくいっているかを示すものではありません。1つの事業が複数の施策に載っているときは、判定を並べています。</li>
      <li>「対応の方針」は、道が事業に付けた一次政策評価の方向性です。書いていない事業が多くあります。</li>
    </ul>
    <h2 className="mb-2 mt-4 text-[13px] font-bold">データについて</h2>
    <ul className="m-0 list-disc space-y-1 pl-4 text-mirai-text-subtle">
      <li>金額は2026年度の事業費だけです。事業ごとの過去の予算や決算は、この調書に載っていません。施策の予算額は2024〜2026年度があります。</li>
      <li>事業費が0円の事業の多くは、職員だけで行う仕事です。「記載なし」は数字が載っていないもので、0円とは区別しています。</li>
      <li>同じ部局・整理番号・名前・事業費の事業は、1つにまとめています。名前か事業費が違うものは、別の行に残しています。</li>
      <li>施策「地域スポーツ活動の推進」は、調書の中で、予算額（848,573千円）と事業費の計（856,977千円）が合っていません。</li>
      <li>調書の事業と、サンキー図の款・項は、つながりが公表されていないため、結び付けていません。</li>
      <li>文章は PDF から自動で読み取ったものです。正確な内容は、詳細から道の調書を開いて確かめてください。</li>
    </ul>
  </HeaderHelp>;
}
