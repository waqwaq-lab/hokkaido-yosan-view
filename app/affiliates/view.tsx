'use client';

/**
 * 関与団体への支払い（2026-12-26 北海道版。札幌市版の出資団体の画面をもとにした）。
 * 道が点検調書を公表している78団体について、3つの年度の決算の支払いを並べる。予算の款・項とは結び付けない。
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { AppHeader } from '@/components/navigation/AppHeader';
import { Button } from '@/components/ui/button';
import { HeaderHelp } from '@/client/components/HeaderHelp';
import { DataNote } from '@/client/components/pref/DataNote';
import { usePrefData } from '@/client/hooks/usePrefData';
import { useDialogFocus } from '@/client/hooks/useDialogFocus';
import { useMediaQuery } from '@/client/hooks/useMediaQuery';
import { prefDelta, prefYen } from '@/app/lib/pref-format';
import { AFFILIATE_SOURCE } from '@/app/lib/city-sources';
import {
  AFFILIATES_PATH, AFFILIATE_SORTS, AFFILIATE_YEARS, KIND_FILTERS, KIND_KEYS, PAYMENT_KINDS, affiliateTotals, currentTotal, listAffiliates, matchesKind, paymentTotal, previousTotal,
  type AffiliateSort, type KindFilter, type PaymentKind,
} from '@/app/lib/affiliates';
import type { Affiliate, AffiliatePayment, AffiliatesFile } from '@/types/pref-pages';

const NONE: Affiliate[] = [];
const KIND_COLORS: Record<PaymentKind, string> = { subsidy: 'bg-[#e0a030]', grant: 'bg-[#f0d08a]', share: 'bg-[#8ad3c6]', consign: 'bg-primary-accent' };
const yen = (n: number) => n === 0 ? '0円' : prefYen(n);

export default function AffiliatesView() {
  const { data, retry } = usePrefData<AffiliatesFile>(AFFILIATES_PATH);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<KindFilter | ''>('');
  const [sort, setSort] = useState<{ key: AffiliateSort; desc: boolean }>({ key: 'current', desc: true });
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    setQ(p.get('q') ?? '');
    const k = p.get('kind'), s = p.get('sort');
    if (k && Object.hasOwn(KIND_FILTERS, k)) setKind(k as KindFilter);
    if (s && Object.hasOwn(AFFILIATE_SORTS, s)) setSort({ key: s as AffiliateSort, desc: p.get('dir') !== 'asc' });
    setSelectedId(Number(p.get('id')) || null);
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const p = new URLSearchParams();
    if (q) p.set('q', q);
    if (kind) p.set('kind', kind);
    if (sort.key !== 'current' || !sort.desc) p.set('sort', sort.key);
    if (!sort.desc) p.set('dir', 'asc');
    if (selectedId) p.set('id', String(selectedId));
    const s = p.toString();
    window.history.replaceState(null, '', s ? '?' + s : window.location.pathname);
  }, [ready, q, kind, sort, selectedId]);

  const all = data?.items ?? NONE;
  const rows = useMemo(() => listAffiliates(all, { q, kind, sort: sort.key, desc: sort.desc }), [all, q, kind, sort]);
  const matching = useMemo(() => listAffiliates(all, { q, kind: '', sort: 'current', desc: true }), [all, q]);
  const [, before, latest] = affiliateTotals(all).map(paymentTotal);
  const shown = rows.reduce((s, a) => s + currentTotal(a), 0);
  const max = Math.max(1, ...all.map(currentTotal));
  const index = rows.findIndex(a => a.id === selectedId), selected = rows[index];
  const sortBy = (key: AffiliateSort) => setSort(s => ({ key, desc: s.key === key ? !s.desc : key !== 'name' }));

  useEffect(() => {
    if (!selected) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest('input,select,textarea,[role=dialog]') || e.defaultPrevented) return;
      if (e.key === 'Escape') { setSelectedId(null); return; }
      const next = e.key === 'ArrowDown' ? rows[index + 1] : e.key === 'ArrowUp' ? rows[index - 1] : undefined;
      if (next) { e.preventDefault(); setSelectedId(next.id); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selected, index, rows]);
  useEffect(() => { if (selectedId) document.querySelector(`tr[data-affiliate="${selectedId}"]`)?.scrollIntoView({ block: 'nearest' }); }, [selectedId]);

  const columns: [string, AffiliateSort | null][] = [['団体', 'name'], ['2024年度の支払い', 'current'], ['内訳', null], ['2023年度の支払い', 'previous'], ['増減額', 'delta'], ['道の出資割合', 'ratio']];
  const cell = 'whitespace-nowrap px-2 py-1.5 text-right tabular-nums';
  return <div className="flex h-dvh flex-col bg-background text-mirai-text">
    <AppHeader current="/affiliates"><AffiliatesHelp /></AppHeader>
    <div className="shrink-0 border-b border-mirai-border bg-card px-3 py-3 sm:px-4">
      <h1 className="text-base font-bold sm:text-lg">道の関与団体への支払い</h1>
      {data && <p className="mt-1 text-xs text-mirai-text-muted sm:text-sm">
        <span className="mr-3 inline-block">{all.length}団体</span>
        <span className="mr-3 inline-block"><strong className="text-mirai-text">2024年度の支払い</strong> 計{prefYen(latest)}</span>
        <span className="inline-block">前年度から {prefDelta(latest - before)}</span>
      </p>}
      <DataNote period="2022〜2024年度の決算" sources={[AFFILIATE_SOURCE]} />
    </div>
    <main className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3 sm:p-4 lg:flex-row lg:overflow-hidden">
      <section className="flex min-w-0 flex-col gap-2 lg:min-h-0 lg:flex-1">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="団体名・担当部で検索" aria-label="団体を検索"
            className="min-w-[10rem] flex-1 rounded-md border border-mirai-border bg-card px-3 py-1.5 text-sm outline-none placeholder:text-mirai-text-placeholder focus-visible:border-primary focus-visible:ring-[3px] focus-visible:ring-primary/40" />
          <select value={sort.key} onChange={e => { const key = e.target.value as AffiliateSort; setSort({ key, desc: key !== 'name' }); }} aria-label="並び順" className="rounded-md border border-mirai-border bg-card px-2 py-1.5 text-sm max-sm:text-xs">
            {Object.entries(AFFILIATE_SORTS).map(([k, label]) => <option key={k} value={k}>{label}{k === 'name' ? '（昇順）' : '（大きい順）'}</option>)}</select>
          {data && <span role="status" className="tabular-nums text-mirai-text-muted">表示 {rows.length}団体・2024年度 計{yen(shown)}</span>}
        </div>
        <div role="group" aria-label="支払いの種類で絞り込む" className="flex flex-wrap items-center gap-1">
          <span className="text-xs text-mirai-text-muted">支払いの種類</span>
          {(['', ...Object.keys(KIND_FILTERS)] as (KindFilter | '')[]).map(k => <Button key={k || 'all'} variant="outline" size="xs" aria-pressed={kind === k} onClick={() => setKind(k)}
            className={`h-7 rounded-full px-2 text-xs font-medium ${kind === k ? 'border-primary bg-mirai-surface-teal text-primary-accent hover:bg-mirai-surface-teal' : 'border-mirai-border bg-card text-mirai-text-subtle'}`}>
            {k ? KIND_FILTERS[k] : 'すべて'}<span className="ml-1 tabular-nums text-mirai-text-muted">{k ? matching.filter(a => matchesKind(a, k)).length : matching.length}</span></Button>)}
        </div>
        <Legend />
        <div className="h-[55dvh] shrink-0 overflow-auto rounded-xl border border-mirai-border bg-card shadow-soft lg:h-auto lg:min-h-0 lg:flex-1">
          {data === undefined ? <p role="status" className="p-4 text-sm text-mirai-text-muted">読み込み中…</p>
            : data === null ? <div role="alert" className="p-4 text-sm">関与団体のデータを読み込めませんでした。<Button variant="outline" size="xs" className="ml-2" onClick={retry}>再試行する</Button></div>
              : !rows.length ? <p className="p-4 text-sm text-mirai-text-muted">条件に合う団体はありません。</p>
                : <table aria-label="関与団体一覧" className="w-full min-w-[720px] text-xs">
                  <thead className="sticky top-0 z-10 bg-mirai-surface text-mirai-text-muted"><tr>{columns.map(([label, key]) =>
                    <th key={label} aria-sort={key && sort.key === key ? (sort.desc ? 'descending' : 'ascending') : undefined} className={`whitespace-nowrap px-2 py-2 font-bold ${key && key !== 'name' ? 'text-right' : 'text-left'}`}>
                      {key ? <button type="button" onClick={() => sortBy(key)} className="hover:text-mirai-text">{label}{sort.key === key && <span aria-hidden>{sort.desc ? ' ▼' : ' ▲'}</span>}</button> : label}</th>)}</tr></thead>
                  <tbody className="divide-y divide-border">{rows.map(a => <tr key={a.id} data-affiliate={a.id} aria-selected={selectedId === a.id} onClick={() => setSelectedId(a.id)}
                    className={`scroll-mt-9 cursor-pointer hover:bg-mirai-surface-teal/60 ${selectedId === a.id ? 'bg-mirai-surface-teal/60' : ''}`}>
                    <td className="max-w-[min(260px,calc(100vw-164px))] px-2 py-2"><button type="button" className="block w-full truncate text-left font-medium hover:text-primary-accent hover:underline" title={a.name}>{a.name}</button>
                      <span className="block truncate text-[10px] text-mirai-text-muted">{a.form}・{a.department}</span></td>
                    <td className={cell + ' font-bold'}>{yen(currentTotal(a))}</td>
                    <td className="w-40 px-2 py-1.5"><KindBar payment={a.payments[2]} max={max} /></td>
                    <td className={cell}>{yen(previousTotal(a))}</td>
                    <td className={cell}>{prefDelta(currentTotal(a) - previousTotal(a))}</td>
                    <td className={cell}>{a.ratio === 0 ? 'なし' : `${a.ratio}%`}</td>
                  </tr>)}</tbody>
                </table>}
        </div>
      </section>
      {selected ? <AffiliateDetail key={selected.id} item={selected} index={index} total={rows.length} onClose={() => setSelectedId(null)}
        onPrev={rows[index - 1] && (() => setSelectedId(rows[index - 1].id))} onNext={rows[index + 1] && (() => setSelectedId(rows[index + 1].id))} />
        : data && <Overview rows={rows} filtered={!!q || !!kind} />}
    </main>
  </div>;
}

function Legend() {
  return <ul aria-label="内訳の色" className="m-0 flex list-none flex-wrap gap-x-3 gap-y-1 p-0 text-[11px] text-mirai-text-secondary">
    {KIND_KEYS.map(k => <li key={k} className="flex items-center gap-1"><span aria-hidden="true" className={`size-2.5 rounded-sm ${KIND_COLORS[k]}`} />{PAYMENT_KINDS[k]}</li>)}</ul>;
}

/** 支払いの種類ごとに色を分けた棒。長さは max に対する割合 */
function KindBar({ payment, max }: { payment: AffiliatePayment; max: number }) {
  const label = KIND_KEYS.map(k => `${PAYMENT_KINDS[k]} ${yen(payment[k])}`).join('、');
  return <span role="img" aria-label={label} title={label} className="flex h-2.5 w-full gap-px">
    {KIND_KEYS.filter(k => payment[k] > 0).map(k => <span key={k} className={`h-full min-w-[2px] rounded-sm ${KIND_COLORS[k]}`} style={{ width: `${payment[k] / max * 100}%` }} />)}</span>;
}

/** 3つの年度の棒と、種類ごとの額の表。貸付金は支払いに含めず、別の行に出す */
function Comparison({ payments }: { payments: readonly AffiliatePayment[] }) {
  const max = Math.max(...payments.map(paymentTotal), 1);
  const latest = (i: number) => i === payments.length - 1 ? 'font-bold' : undefined;
  return <>
    <ul className="m-0 mt-2 list-none space-y-1.5 p-0">{payments.map((p, i) => <li key={i} className="grid grid-cols-[4rem_1fr_5rem] items-center gap-2">
      <span className="tabular-nums text-mirai-text-muted">{AFFILIATE_YEARS[i]}年度</span><KindBar payment={p} max={max} /><span className="text-right font-bold tabular-nums">{yen(paymentTotal(p))}</span></li>)}</ul>
    <table className="mt-3 w-full text-right tabular-nums"><thead><tr className="border-b border-border text-[11px] text-mirai-text-muted"><th scope="col" className="py-1 text-left">種類</th>{AFFILIATE_YEARS.map(y => <th key={y} scope="col">{y}年度</th>)}</tr></thead>
      <tbody>{KIND_KEYS.map(k => <tr key={k} className="border-b border-border"><th scope="row" className="py-1.5 text-left font-normal"><span aria-hidden="true" className={`mr-1.5 inline-block size-2.5 rounded-sm ${KIND_COLORS[k]}`} />{PAYMENT_KINDS[k]}</th>{payments.map((p, i) => <td key={i} className={latest(i)}>{yen(p[k])}</td>)}</tr>)}
        {payments.some(p => p.loan > 0) && <tr className="text-mirai-text-muted"><th scope="row" className="py-1.5 text-left font-normal">貸付金（別枠）</th>{payments.map((p, i) => <td key={i}>{yen(p.loan)}</td>)}</tr>}</tbody></table>
  </>;
}

function AffiliateDetail({ item: a, index, total, onClose, onPrev, onNext }: { item: Affiliate; index: number; total: number; onClose: () => void; onPrev?: () => void; onNext?: () => void }) {
  const panel = useRef<HTMLDivElement>(null);
  useDialogFocus(panel, onClose, useMediaQuery('(max-width: 1023px)', true));
  return <aside ref={panel} tabIndex={-1} aria-label={`${a.name} の詳細`}
    className="fixed inset-0 z-50 overflow-y-auto bg-card p-4 text-xs lg:static lg:z-auto lg:min-h-0 lg:w-[380px] lg:shrink-0 lg:rounded-xl lg:border lg:border-mirai-border lg:shadow-soft">
    <div className="mb-2 flex items-center gap-1 border-b border-border pb-2">
      <Button variant="outline" size="xs" onClick={onPrev} disabled={!onPrev} aria-label="前の団体" className="border-mirai-border"><ChevronUp className="size-3.5" />前</Button>
      <Button variant="outline" size="xs" onClick={onNext} disabled={!onNext} aria-label="次の団体" className="border-mirai-border"><ChevronDown className="size-3.5" />次</Button>
      <span className="ml-1 tabular-nums text-mirai-text-muted">{index + 1} / {total}</span>
      <span className="ml-auto hidden text-[10px] text-mirai-text-muted lg:inline">↑↓キーでも移れます</span>
      <Button variant="ghost" size="icon-sm" aria-label="選択を解除" onClick={onClose} className="ml-auto lg:ml-2"><X /></Button>
    </div>
    <h2 className="text-sm font-bold">{a.name}</h2>
    <p className="mt-1 leading-relaxed text-mirai-text-muted">{a.form}・道の出資割合 {a.ratio === 0 ? 'なし' : `${a.ratio}%`}<br />担当：{a.department} {a.division}</p>
    <h3 className="mt-4 font-bold text-mirai-text-secondary">道からの支払い（決算）</h3>
    <Comparison payments={a.payments} />
    <p className="mt-2 text-right font-bold">前年度から {prefDelta(currentTotal(a) - previousTotal(a))}</p>
    <p className="mt-3 leading-relaxed text-mirai-text-muted">委託料は、競争なしの随意契約の分だけです。負担金に、道立施設の指定管理の分は入っていません。貸付金は返してもらうお金なので、合計に入れていません。</p>
    <p className="mt-3"><a href={`${a.url}#page=${a.page}`} target="_blank" rel="noopener noreferrer" className="font-bold text-primary-accent underline underline-offset-2">道の点検調書（PDF）で確かめる ↗</a></p>
  </aside>;
}

function Overview({ rows, filtered }: { rows: Affiliate[]; filtered: boolean }) {
  const changed = rows.map(a => ({ a, d: currentTotal(a) - previousTotal(a) })).filter(x => x.d !== 0).sort((x, y) => Math.abs(y.d) - Math.abs(x.d)).slice(0, 5);
  return <aside aria-label="全体の内訳" className="min-h-0 shrink-0 rounded-xl border border-mirai-border bg-card p-4 text-xs shadow-soft lg:w-[380px] lg:overflow-y-auto">
    <h2 className="text-sm font-bold">支払いの内訳{filtered && <span className="ml-1 text-xs font-normal text-mirai-text-muted">（絞り込み中）</span>}</h2>
    <Comparison payments={affiliateTotals(rows)} />
    {changed.length > 0 && <><h2 className="mt-4 border-t border-border pt-4 text-sm font-bold">2023年度からの増減が大きい団体</h2>
      <ul className="m-0 mt-2 list-none space-y-1.5 p-0">{changed.map(({ a, d }) => <li key={a.id} className="flex justify-between gap-3"><span className="min-w-0">{a.name}</span><b className="whitespace-nowrap tabular-nums">{prefDelta(d)}</b></li>)}</ul></>}
    <p className="mt-4 leading-relaxed text-mirai-text-muted">表の行を選ぶと、団体ごとの詳細が出ます。支払いが多いこと、増えたこと自体は、問題を示すものではありません。</p>
  </aside>;
}

function AffiliatesHelp() {
  return <HeaderHelp id="affiliates-help" label="出資団体への支払いの説明">
    <h2 className="mb-2 text-[13px] font-bold">関与団体とは</h2>
    <p className="text-mirai-text-subtle">道が出資している団体、道の補助金などが支出の半分以上を占める団体、道の職員を派遣している団体のどれかに当てはまる団体です。2025年6月1日現在で78団体あり、出資のない団体も含みます。</p>
    <h2 className="mb-2 mt-4 text-[13px] font-bold">支払いの種類</h2>
    <ul className="m-0 list-disc space-y-1 pl-4 text-mirai-text-subtle">
      <li>補助金・交付金：団体の活動や、団体を通した事業を支えるためのお金です。</li>
      <li>負担金：費用を分担するためのお金です。道立施設の指定管理の分は入っていません。</li>
      <li>委託料：道の仕事を団体に頼んで払うお金です。競争なしの随意契約の分だけで、競争入札などの分は入っていません。</li>
    </ul>
    <h2 className="mb-2 mt-4 text-[13px] font-bold">データについて</h2>
    <ul className="m-0 list-disc space-y-1 pl-4 text-mirai-text-subtle">
      <li>道の「令和7年度関与団体点検調書」から読み取りました。支払いは道の決算の額で、2022〜2024年度があります。</li>
      <li>予算ではなく、実際に支払った額です。サンキー図の予算とは範囲が違うため、金額の帯ではつないでいません。</li>
      <li>2024年度の合計は、道が別に公表している総数（78団体、213億4千1百万円）と一致しています。</li>
      <li>貸付金は別に示し、合計に入れていません。損失補償と債務保証は載せていません。</li>
    </ul>
  </HeaderHelp>;
}
