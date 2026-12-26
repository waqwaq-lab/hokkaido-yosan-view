import Link from 'next/link';
import { ArrowRight, ClipboardList, Landmark, Lightbulb, PiggyBank, ScatterChart, Sparkles, Waypoints, Workflow, type LucideIcon } from 'lucide-react';
import { AppHeader } from '@/components/navigation/AppHeader';
import { LegalLinks } from '@/components/legal/LegalLinks';
import { PRIMARY_PAGES, SECONDARY_PAGES } from '@/components/navigation/pages';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

/** 各ビューの内容を表すアイコン。未登録のページは Waypoints にフォールバックする */
const PAGE_ICONS: Partial<Record<string, LucideIcon>> = {
  '/budget-sankey': Workflow,
  '/project-bubble': ScatterChart,
  '/quality': ClipboardList,
  '/funds': PiggyBank,
  '/analyze': Sparkles,
  '/issues': Lightbulb,
  '/affiliates': Landmark,
};

const GROUPS = [
  { id: 'views-heading', heading: '主なビュー', pages: PRIMARY_PAGES },
  { id: 'secondary-heading', heading: '補助ビュー', pages: SECONDARY_PAGES },
].filter(g => g.pages.length > 0);

const EXAMPLES = [
  { question: '道の収入は何が多い？', description: '一般会計の歳入（2026年度当初予算）', href: '/budget-sankey?year=2026&sel=acct-general' },
  { question: '保健福祉費は何に使う？', description: '保健福祉費の項（2026年度当初予算）', href: '/budget-sankey?year=2026&sel=kan-一般会計|保健福祉費' },
  { question: '新幹線にいくらかかる？', description: '交通政策費の目と事業（2026年度当初予算）', href: '/budget-sankey?year=2026&sel=kou-一般会計|総合政策費|交通政策費' },
];

/**
 * 2026-12-26 北海道版に改造: 文言と例を北海道の予算に書き換え、国のデータの案内を外した。
 * トップページ。各ビューへの入口（gikai-home パターン: Hero + カード一覧）。
 * ツール本体は各ビューに任せ、ここは「何が見られるか」を説明するだけにする。
 */
export default function Home() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-mirai-text">
      <AppHeader current="/" />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-4 sm:space-y-8 sm:px-6 sm:py-6 lg:px-8">
        <section className="flex flex-col justify-between gap-4 rounded-2xl bg-mirai-gradient p-5 md:flex-row md:items-center md:gap-6 md:p-8 lg:p-10">
          <div className="max-w-2xl">
            <h1 className="text-xl font-bold tracking-normal min-[390px]:text-2xl sm:text-3xl/10">
              <span className="inline-block">北海道の予算は、</span><span className="inline-block">どこから来て、</span><span className="inline-block">どこへ行くのか。</span>
            </h1>
            <p className="mt-2 text-sm font-medium leading-relaxed text-pretty sm:text-[15px]">
              道の公開資料から、18の会計の当初予算（2024〜2026年度）を、歳入から款・項までたどれます。2,257の事業の事業費と、施策の評価、基金の残高、関与団体への支払いも調べられます。
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-2 sm:flex-row md:w-56 md:flex-col">
            <Button asChild size="lg">
              <Link href="/budget-sankey">
                サンキー図を見る <ArrowRight />
              </Link>
            </Button>
          </div>
        </section>

        <section aria-labelledby="examples-heading" className="space-y-3">
          <h2 id="examples-heading" className="text-lg font-bold tracking-normal">気になることから調べる</h2>
          <div className="grid divide-y divide-mirai-border overflow-hidden rounded-2xl border border-mirai-border bg-card shadow-xs lg:grid-cols-3 lg:divide-x lg:divide-y-0">
            {EXAMPLES.map(({ question, description, href }) => (
              <Link
                key={href}
                href={href}
                prefetch={false}
                className="group flex items-center justify-between gap-2 px-4 py-3 transition-colors hover:bg-mirai-surface-teal/60 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary-accent lg:p-5"
              >
                <span>
                  <span className="block text-sm font-bold sm:text-base">{question}</span>
                  <span className="mt-1 block text-xs leading-relaxed text-mirai-text-subtle">{description}</span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-primary-accent transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>

        {GROUPS.map(({ id, heading, pages }) => (
        <section key={id} aria-labelledby={id} className="space-y-3">
          <h2 id={id} className="text-lg font-bold tracking-normal">{heading}</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {pages.map(p => {
              const Icon = PAGE_ICONS[p.href] ?? Waypoints;
              return (
                <Link key={p.href} href={p.href} className="group flex flex-col gap-3 rounded-2xl border border-mirai-border bg-card p-5 shadow-xs transition-colors hover:border-primary">
                  <span className="flex items-center gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-mirai-surface-teal text-primary-accent">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1 text-base font-bold">{p.navLabel}</span>
                    {p.prototype && <Badge variant="muted">試作</Badge>}
                  </span>
                  <span className="flex-1 text-sm leading-relaxed text-mirai-text-subtle">{p.description}</span>
                  <span className="inline-flex items-center gap-1 text-sm font-bold text-primary-accent">
                    開く <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
        ))}

      </main>

      <footer className="mt-4 bg-mirai-text px-4 py-6 text-xs leading-relaxed text-white sm:px-6 lg:px-8">
        <div className="mx-auto max-w-6xl">
          <LegalLinks />
        </div>
      </footer>
    </div>
  );
}
