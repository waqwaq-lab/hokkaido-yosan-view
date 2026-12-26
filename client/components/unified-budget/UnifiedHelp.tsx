'use client';

/**
 * サンキー図（/budget-sankey）のヘッダーの「説明」。図の読み方とデータの出典をまとめる。
 * 2026-12-26 北海道版に改造: 北海道（道庁）の当初予算の説明に書き換えた。
 */
import Link from 'next/link';
import { DATA_IMPORTED_ON } from '@/app/lib/product';
import { AFFILIATE_SOURCE } from '@/app/lib/city-sources';
import { HeaderHelp } from '@/client/components/HeaderHelp';

export function UnifiedHelp({ documents }: { documents: ReadonlyArray<{ url: string; title: string }> }) {
  return <HeaderHelp id="sankey-help" label="この図の説明">
        <h2 className="mb-2 text-[13px] font-bold">この図の読み方</h2>
        <dl className="space-y-2 text-mirai-text-subtle">
          <div><dt className="font-bold text-mirai-text">流れ</dt>
            <dd>左から、歳入 → 会計 → 款 → 項 の順に、お金がどこからどこへ流れるかを1本の図で示します。帯の太さが金額です。款は支出の大きな区分、項はその下の区分です。列は右上の歯車（表示設定）で出し入れできます。</dd></div>
          <div><dt className="font-bold text-mirai-text">表示件数と「N件」</dt>
            <dd>歳入と項の列は、金額の大きい順に上位だけを出し、残りは「127項」のような集約ノードにまとめます。上部のバーで表示件数と表示位置を変えられます。</dd></div>
          <div><dt className="font-bold text-mirai-text">詳細パネル</dt>
            <dd>ノードをクリックすると左に詳細が出ます。3年度の当初予算と、出典のページを確認できます。歳入なら、項の内訳も出ます。</dd></div>
          <div><dt className="font-bold text-mirai-text">右端の「関与団体」</dt>
            <dd>関与団体は、道が出資している団体、道の補助金などが支出の半分以上を占める団体、道の職員を派遣している団体のどれかに当てはまる78団体です（2025年6月1日現在）。そのうち、その年度に支払いがあった団体と金額を並べています。道の決算の額（補助金、交付金、負担金、委託料）で、左の予算の内訳ではありません。どの款から払ったかはこの資料では分からないため、金額の帯ではつながず、担当の部と名前が対応する款（経済部なら経済費）を、目印として点線で結んでいます。公表は2022〜2024年度の決算なので、2025・2026年度の図には2024年度の額を並べます。委託料は競争なしの随意契約の分だけです。貸付金と、道立施設の指定管理の負担金は入っていません。<Link href="/affiliates" className="text-primary-accent underline underline-offset-2">関与団体の一覧</Link>で内訳を比べられます。</dd></div>
          <div><dt className="font-bold text-mirai-text">目・事業の列がない理由</dt>
            <dd>道が議会に提出した「予算の要領」が、款と項までの資料だからです。2026年度の総合政策費だけは、項・目・事業のつながりが部の資料で公表されているため、項の詳細に載せています。ほかの款は、2026年12月26日の時点で見つけられませんでした。推測では結びません。</dd></div>
        </dl>
        <h2 className="mb-2 mt-4 text-[13px] font-bold">データについて</h2>
        <ul className="m-0 list-disc space-y-1 pl-4 text-mirai-text-subtle">
          <li>2024〜2026年度の当初予算です。一般会計、12の特別会計、5つの企業会計が入っています。補正予算と決算は、右端の関与団体の列を除いて入っていません。データを取り込んだ日：{DATA_IMPORTED_ON}</li>
          <li>全会計の合計には、会計の間の繰入れなど、同じお金を重ねて数えた分が含まれます。道が実際に使う額より大きくなります。</li>
          <li>一般会計にも、いったん受け取って支払うお金が入っています。たとえば地方消費税の清算金は、都道府県の間でやりとりするお金です。</li>
          <li>会計から先の帯は、歳入の種類ごとの使い道を示すものではありません。どの収入がどの款や項に使われたかは、この図からは分かりません。</li>
          <li>企業会計（公共下水道、流域下水道、電気、工業用水道、病院）は、歳入と歳出の額が同じではありません。</li>
          <li>部の間で仕事を移した年度は、同じ名前の款や項でも中身が違うことがあります。</li>
          <li>道の資料（PDF）から自動で読み取り、会計ごとの歳入・歳出の合計を照合しています。引用するときは原本を確かめてください。</li>
        </ul>
        {documents.length > 0 && <>
          <h2 className="mb-2 mt-4 text-[13px] font-bold">この年度の出典</h2>
          <ul className="m-0 list-disc space-y-1 pl-4">
            <li><a href={AFFILIATE_SOURCE.url} target="_blank" rel="noopener noreferrer" className="text-primary-accent underline underline-offset-2">北海道「{AFFILIATE_SOURCE.title}」</a></li>
            {documents.map(d => <li key={d.url}><a href={d.url} target="_blank" rel="noopener noreferrer" className="text-primary-accent underline underline-offset-2">北海道「{d.title}」（PDF）</a></li>)}
          </ul>
        </>}
        <h2 className="mb-2 mt-4 text-[13px] font-bold">このサイトについて</h2>
        <p className="text-mirai-text-subtle">市民向けの非公式な解説サイトです。北海道の公開資料を加工したもので、北海道やチームみらいが作成したものではありません。元のプログラムとソースコードについては<Link href="/terms#ip" className="text-primary-accent underline underline-offset-2">利用規約</Link>をご覧ください。</p>
  </HeaderHelp>;
}
