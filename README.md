# 北海道予算ビュー（非公式）

市民向けの非公式な解説サイトです。北海道（道庁）の公開資料を加工したもので、北海道やチームみらいが作成したものではありません。

公開しているサイト: https://waqwaq-lab.github.io/hokkaido-yosan-view/

- 元のプログラム: チームみらいの [rs-vis](https://github.com/team-mirai-volunteer/rs-vis)（政府予算ビュー）、[版 `6952c04`](https://github.com/team-mirai-volunteer/rs-vis/tree/6952c04c611ec415a32661342af3be33f1ab5b09)
- 途中の版: [札幌市予算ビュー](https://github.com/waqwaq-lab/sapporo-yosan-view)（コミット `2c82e2e`）。この版は、札幌市版をさらに改造したもの
- 改造した日: 2026年12月26日から
- 改造の内容: 札幌市のデータを北海道のデータに差し替え、所管（局）・目・事業の列を、道の資料にある款・項に変えた。札幌市版のほかの画面は外してあり、北海道のデータで作ったものから順に足す
- ライセンス: 元と同じ [AGPL-3.0](LICENSE)

## 画面

| 画面 | 内容 |
|---|---|
| `/budget-sankey` | サンキー図。2024〜2026年度の当初予算（18会計）。歳入 → 会計 → 款 → 項。目と事業は、2026年度の総合政策費だけ項の詳細に出す。右端に関与団体への支払い（2022〜2024年度の決算。予算の内訳ではない） |
| `/project-bubble` | バブル図。基本評価調書の2,257事業 |
| `/quality` | 評価一覧。同じ2,257事業と、121施策の目標・指標・道の判定 |
| `/analyze` | 自分で分析する。CSV の配布と、AI に渡す依頼文 |
| `/funds` | 基金。29基金の残高（2024・2025年度末） |
| `/issues` | 問題と対応案（予算・財政）。この画面だけは、作成者の評価・提案・試算を含む |
| `/affiliates` | 関与団体（補助ビュー）。78団体への支払い（2022〜2024年度の決算） |

## 動かし方

```bash
npm install
npm run dev        # http://localhost:3000/hokkaido-yosan-view/
npm run build      # 公開用のファイルを out/ に作る
npm start          # out/ を公開版と同じ形の住所で開く。http://localhost:3100/hokkaido-yosan-view/（このパソコンだけ）
npm run typecheck && npm run lint && npm test
```

## 公開

GitHub Pages の `https://waqwaq-lab.github.io/hokkaido-yosan-view/` に置く作りです。`.github/workflows/pages.yml` を GitHub の「Actions」の画面から手で動かしたときだけ公開されます。先に、リポジトリの Settings → Pages の Source を「GitHub Actions」にします。住所を変えるときは `app/lib/site-url.ts` と、`app/lib/product.ts` の `SOURCE_URL` を直します。

## データ

元データと出典は [data/hokkaido/README.md](data/hokkaido/README.md)。画面用のデータは `npm run generate-hokkaido-graph` と `npm run generate-hokkaido-pages`、配る CSV は `npm run generate-hokkaido-csv` で作り、`validate-` で始まる命令で照合します。

## ライセンス

ソースコードは [GNU Affero General Public License v3.0](LICENSE) で公開しています。元データの利用条件は[北海道のサイトポリシー](https://www.pref.hokkaido.lg.jp/site-info/sitepolicy.html)をご確認ください。
