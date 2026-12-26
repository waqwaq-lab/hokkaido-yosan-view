import type { ReactNode } from 'react';
import Link from 'next/link';
import { AppHeader } from '@/components/navigation/AppHeader';
import { LegalLinks } from '@/components/legal/LegalLinks';
import { ExternalLink } from '@/components/legal/LegalDocument';
import { IssueSimulator } from '@/client/components/pref/IssueSimulator';
import { pageMetadata } from '@/app/lib/page-metadata';
import { COMPARED, COMPARISONS, EARLY_LINE, ISSUES_DATES, ISSUE_SOURCES, OUTLOOK, PERMIT_LINE, RATIOS, REVISIONS } from '@/app/lib/issues';

export const metadata = pageMetadata('/issues');

const CARD = 'rounded-2xl border border-mirai-border bg-card p-5 sm:p-6';
const NOTE = 'text-xs leading-relaxed text-mirai-text-subtle';
const LINK = 'text-primary-accent underline underline-offset-4';
const oku = (v: number) => `${v.toLocaleString('ja-JP')}億円`;
const MAX_GAP = Math.max(...OUTLOOK.map(o => o.gap));

const PROBLEMS: readonly { title: string; body: ReactNode }[] = [
  { title: '収入に対する借金返済の重さが、全国で最も重い水準です。', body: '実質公債費比率は20.9%で、47都道府県で最も高い値です。都道府県の平均は10.2%です。これから返す額などの重さを示す将来負担比率も302.4%で、最も高い値です（平均139.2%）。どちらも2025年度の決算による速報の数字です。' },
  { title: '返済の重さは、これからさらに増す見通しです。', body: '早期健全化基準の25%は下回りますが、道債を出すのに国の許可が要る18%をすでに超えています。道の見通しでは、2027年度に20.4%へ一度下がったあと、2036年度に24.1%と過去最高の2011年度に並び、2040年度でも23.4%です。' },
  { title: '返済のための積み立てが、2,190億円足りません。', body: '道は2002〜2014年度に、収支の穴を埋めるため、減債基金（返済のための貯金）への積み立てを一部見送りました。道は、比率が高止まりする最大の要因だとしています。2025年度に算定した比率20.0%は、この影響を除くと15.5%になります。' },
  { title: '道路などの整備費が、財政の規模に比べて大きいです。', body: '普通建設事業費は、標準財政規模の36.8%です（2024年度）。財政の規模が近い7府県の平均は20.9%、面積の大きい6県の平均は34.7%です。広い道内で多くの施設を守る必要があり、その財源に道債を使うため、返済が重くなります。' },
  { title: '金利が上がると、返済も増えます。', body: '道の見通しは、10年で返す道債の金利を3.0%と置いています。これより上がれば、不足は見通しより広がります。' },
];

const PROPOSALS: readonly { title: string; body: ReactNode; pref?: string }[] = [
  { title: '積み立ての不足を、早く戻す。', body: '毎年戻す額を決めて守り、年度の終わりにお金が余ったときは上乗せします。返済の重さを下げるのに、いちばん直接に効くと考えます。ただし、戻す額を増やすと、その年の不足は増えます。', pref: '当初予算で戻す額を、2026年度から年30億円から50億円に増やしました。' },
  { title: '新しい道債を増やさない。', body: '毎年の発行額に上限を決めます。施設は、更新するもの、まとめるもの、やめるものに分け、命に関わる防災と古い施設の更新を先にします。', pref: '新しい道債の発行を、2025年度と同じ水準までに抑える方針です。' },
  { title: '事業に、見直しの期限を付ける。', body: <>期限が来たら効果を確かめ、確かめられない事業は縮小か廃止にします。<Link href="/quality" className={LINK}>評価一覧</Link>では、事業費のある1,651事業のうち1,399事業に、道の対応の方針が書かれていません。まず、ここから期限と方針を決めます。</>, pref: '2027年度の予算の編成方針で、政策評価の結果を踏まえた見直しを確実に予算に反映させるとしています。' },
  { title: '財政調整基金を、500億円以上にして守る。', body: <>災害や税収の急な落ち込みに備えるお金です。2025年度末の残高は408億円です（<Link href="/funds" className={LINK}>基金</Link>）。不足の穴埋めに使う額にも、上限を決めます。</>, pref: '500億円以上の残高を、将来の目標にしています。' },
  { title: '広さと寒さによる費用を、国に示して財政措置を求める。', body: '面積の広さや寒さのために余分にかかる費用を、項目ごとに計算して公表します。根拠の数字があれば、国に求めるときの説明になり、道民も確かめられます。' },
];

function Section({ id, title, lead, children }: { id: string; title: string; lead?: ReactNode; children: ReactNode }) {
  return <section aria-labelledby={id} className="space-y-3">
    <h2 id={id} className="scroll-mt-24 text-xl font-bold tracking-normal sm:text-2xl">{title}</h2>
    {lead && <p className="text-sm leading-relaxed text-mirai-text-subtle">{lead}</p>}
    {children}
  </section>;
}

function Points({ items }: { items: readonly { title: string; body: ReactNode; pref?: string }[] }) {
  return <ol className={`${CARD} space-y-5`}>
    {items.map((p, i) => <li key={p.title} className="flex gap-3">
      <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-mirai-surface-teal text-sm font-bold text-primary-accent">{i + 1}</span>
      <div className="min-w-0 text-sm leading-[1.9]"><h3 className="text-base font-bold">{p.title}</h3><p>{p.body}</p>
        {p.pref && <p className="mt-1 text-mirai-text-subtle"><b>道の動き：</b>{p.pref}</p>}</div>
    </li>)}
  </ol>;
}

/** 「問題と対応案」。このページだけは作成者の評価・提案・試算を含む（2026-12-26。札幌市版をもとにした） */
export default function IssuesPage() {
  const { writtenOn, publishedOn, updatedOn, checkedOn } = ISSUES_DATES;
  return <div className="flex min-h-screen flex-col bg-background text-mirai-text">
    <AppHeader current="/issues" />
    <main className="mx-auto w-full max-w-5xl flex-1 space-y-10 px-4 py-4 sm:px-6 sm:py-6 lg:px-8">
      <header className="space-y-3">
        <div className="rounded-2xl bg-mirai-gradient p-5 md:p-8 lg:p-10">
          <p className="text-sm font-bold">問題と対応案</p>
          <h1 className="mt-1 text-2xl font-bold tracking-normal [word-break:auto-phrase] sm:text-3xl/10">借金の返済の重さが全国でいちばん。不足は毎年400億〜600億円台</h1>
          <p className="mt-2 text-sm font-medium leading-relaxed sm:text-[15px]">北海道は、収入に対する借金返済の重さが47都道府県で最も高く、道の見通しでは2036年度に24.1%まで上がります。毎年のお金も、2035年度まで足りない見込みです。</p>
        </div>
        <div className={`${CARD} text-sm leading-relaxed`}>
          <p><b>このページは分析です。</b>ほかの画面は道の資料の数字を整理したものですが、ここには作成者の評価、対応案、概算が入っています。概算には「試算」と書きました。北海道の見解ではありません。</p>
          <p className="mt-2 text-xs text-mirai-text-subtle">書いた日：{writtenOn}　公開日：{publishedOn ?? 'まだ公開していません'}{updatedOn && `　更新日：${updatedOn}`}　資料を確認した日：{checkedOn}</p>
        </div>
      </header>

      <Section id="outlook" title="不足は毎年460億〜680億円" lead="北海道が2026年3月に決めた方針にある見通しで、対策をする前の一般財源の収支不足です。">
        <div className={CARD}>
          <ul className="space-y-1.5 text-sm tabular-nums">
            {OUTLOOK.map(o => <li key={o.year} className="grid grid-cols-[5em_minmax(0,1fr)_5em] items-center gap-2"><span>{o.year}年度</span>
              <span className="block h-4 rounded-r bg-primary" style={{ width: `${o.gap / MAX_GAP * 100}%` }} aria-hidden="true" /><b className="text-right">{oku(o.gap)}</b></li>)}
          </ul>
          <details className="mt-4 text-sm"><summary className="cursor-pointer font-bold text-primary-accent">道債の返済と義務的経費も表で見る</summary>
            <div className="overflow-x-auto"><table className="mt-2 w-full whitespace-nowrap text-right tabular-nums">
              <thead><tr className="border-b border-mirai-border text-xs"><th scope="col" className="py-1.5 text-left">年度</th><th scope="col" className="px-2">収支不足</th><th scope="col" className="px-2">道債償還費</th><th scope="col">義務的経費</th></tr></thead>
              <tbody>{OUTLOOK.map(o => <tr key={o.year} className="border-b border-border"><th scope="row" className="py-1.5 text-left font-normal">{o.year}</th><td className="px-2">{oku(o.gap)}</td><td className="px-2">{oku(o.debt)}</td><td>{oku(o.duty)}</td></tr>)}</tbody>
            </table></div>
            <p className={`mt-2 ${NOTE}`}>道は、保健福祉関係の義務的経費が、高齢化による医療費などで年60億円ほど増えるとみています。</p>
          </details>
        </div>
        <div className={`${CARD} text-sm leading-[1.9]`}><h3 className="text-base font-bold">対策はどこまで決まっているか</h3>
          <p>2026年度と2027年度は、道債の追加や歳出の削減などの対策が示されています。それでも2027年度は180億円が残ります。2028年度から先の対策は、前の年度の予算を決めるときに公表するとしています。</p>
          <p className="mt-2">2026年11月の編成方針では、2027年度のはじめの予算を、知事と道議会議員の改選期のため、基本の経費を中心にした「骨格予算」にするとしています。多額の収支不足が続く見通しは変わっていません。</p></div>
      </Section>

      <Section id="ratio" title="返済の重さは2036年度に24.1%へ" lead={`道の計画にある、実質公債費比率の見通しです。道債の発行に国の許可が要る基準は${PERMIT_LINE}%、早期健全化基準は${EARLY_LINE}%です。`}>
        <div className={CARD}>
          <ul className="space-y-1 text-sm tabular-nums">
            {RATIOS.map(([year, v]) => <li key={year} className="grid grid-cols-[5em_minmax(0,1fr)_4em] items-center gap-2"><span>{year}年度</span>
              <span aria-hidden="true" className="relative block h-3.5 bg-mirai-surface-gray"><span className="block h-full rounded-r bg-primary" style={{ width: `${v / EARLY_LINE * 100}%` }} />
                <span className="absolute inset-y-0 w-0.5 bg-mirai-text" style={{ left: `${PERMIT_LINE / EARLY_LINE * 100}%` }} /></span>
              <b className="text-right">{v.toFixed(1)}%</b></li>)}
          </ul>
          <p className={`mt-3 ${NOTE}`}>黒い縦線が18%、右端が25%です。積み立ての不足を戻すなど、道の計画の取組をした場合の見通しです。年度は比率を算定する年度で、その前の3年の決算から計算します。</p>
        </div>
      </Section>

      <Section id="problems" title="問題点"><Points items={PROBLEMS} /></Section>

      <Section id="proposals" title="対応案（優先する順）" lead="順番と内容は、作成者の考えです。"><Points items={PROPOSALS} /></Section>

      <Section id="simulation" title="どこまでやれば足りるか（試算）" lead="つまみを動かすと、2035年度の不足620億円がどれだけ残るかが変わります。">
        <div className={CARD}><IssueSimulator />
          <details className="mt-5 text-sm"><summary className="cursor-pointer font-bold text-primary-accent">計算の前提</summary>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed text-mirai-text-subtle">
              <li>その他の歳出：道の見通しの2035年度の「その他歳出」1,900億円を、一律に減らした場合です。どの事業を減らすかは決めていません。</li>
              <li>道税：2026年度予算の道税7,149億円から、都道府県の間で清算する地方消費税2,129億円を除いた5,019億円が、道の見通しの伸びに上乗せして9年間伸びると置きました。増えた税の75%は地方交付税の計算に入るため、残るのは25%としました。市町村へ渡す分を引いていないため、効果は多めです。</li>
              <li>積み立て：2027年度から毎年同じ額を戻すと置きました。道の計画の50億円を超える分は、不足に足しています。戻すことで返済の重さや利子が減る効果は、入れていません。</li>
              <li>物価や金利が道の見通しと変わる場合は、計算に入れていません。</li>
            </ul></details></div>
      </Section>

      <Section id="comparison" title="ほかの府県との比較" lead="緑が北海道です。実質公債費比率の高い順に4道府県と、都道府県の平均を並べました。総務省の、2025年度決算による速報の数字です。">
        <div className="grid gap-3 sm:grid-cols-2">{COMPARISONS.map(c => { const max = Math.max(...c.values); return <div key={c.title} className="rounded-2xl border border-mirai-border bg-card p-4">
          <h3 className="text-sm font-bold">{c.title}</h3><p className={NOTE}>{c.note}</p>
          <ul className="mt-2 space-y-1 text-sm tabular-nums">{c.values.map((v, i) => <li key={COMPARED[i]} className={`grid grid-cols-[7em_minmax(0,1fr)_4.2em] items-center gap-2 ${i === 0 ? 'font-bold' : ''}`}><span className="whitespace-nowrap">{COMPARED[i]}</span>
            <span aria-hidden="true" className={`block h-3 rounded-r ${i === 0 ? 'bg-primary' : 'bg-[#b1b1b1]'}`} style={{ width: `${v / max * 100}%` }} /><span className="text-right">{v.toFixed(1)}%</span></li>)}</ul>
          <p className={`mt-2 ${NOTE}`}>北海道は{c.rank}</p></div>; })}</div>
        <p className={NOTE}>平均は、総務省が計算した加重平均です。速報のため、あとで数字が変わることがあります。</p>
      </Section>

      <Section id="unknown" title="確認できていないこと"><ul className={`${CARD} list-disc space-y-2 !pl-9 text-sm leading-relaxed`}>
        <li>2028年度から先の収支対策の中身は、2026年12月26日の時点では見つけられませんでした。</li>
        <li>対応案にかかる費用と、道民の暮らしへの影響は、事業ごとには調べていません。</li>
        <li>契約の面からの分析はしていません。工事などの入札結果を載せる電子調達ポータルサイトは、2026年12月26日は保守のため見られませんでした。</li>
      </ul></Section>

      <Section id="sources" title="出典と更新の記録"><div className={`${CARD} space-y-3 text-sm leading-relaxed`}>
        {ISSUE_SOURCES.map(g => <div key={g.group}><h3 className="font-bold">{g.group}</h3><ul className="list-disc pl-5">{g.items.map(s => <li key={s.url}><ExternalLink href={s.url}>{s.title}</ExternalLink></li>)}</ul></div>)}
        <div className="border-t border-mirai-border pt-3"><h3 className="font-bold">更新の記録</h3><ul>{REVISIONS.map(r => <li key={r.on + r.what}>{r.on}　{r.what}</li>)}</ul></div>
      </div></Section>
    </main>
    <footer className="mt-4 bg-mirai-text px-4 py-6 text-xs leading-relaxed text-white sm:px-6 lg:px-8"><div className="mx-auto max-w-6xl"><LegalLinks /></div></footer>
  </div>;
}
