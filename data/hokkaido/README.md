# 北海道の元データ

北海道（道庁）の公開資料から読み取ったデータ。北海道が作成したものではない。金額は千円。

- `yosan.json`: 2024〜2026年度の当初予算（18会計の款・項、PDF のページ）。出典は「予算の要領」第1回定例会（[令和6年度](https://www.pref.hokkaido.lg.jp/sm/zsi/181627.html)、[7年度](https://www.pref.hokkaido.lg.jp/sm/zsi/216949.html)、[8年度](https://www.pref.hokkaido.lg.jp/sm/zsi/249091.html)）
  - `gian` は議案の番号（1 一般会計、2〜13 特別会計、14〜18 企業会計）、`rev` は歳入、`exp` は歳出、`tr`・`te` はその合計
- `sogo_2026.json`: 2026年度の総合政策費の項・目・事業。出典は[令和8年度総合政策部予算概要](https://www.pref.hokkaido.lg.jp/ss/sum/sum/254387.html)
- `dantai.json`: 関与団体78への支払い（2022〜2024年度の決算）と出資・出えんの割合。出典は[令和7年度関与団体点検調書](https://www.pref.hokkaido.lg.jp/sm/hdk/251554.html)。担当者や代表者の個人名は取り込んでいない。`scripts/hokkaido/read_dantai.py` で読む
- `hyoka.json`: 基本評価調書の施策121と事業2,257。出典は[令和8年度 基本評価調書](https://www.pref.hokkaido.lg.jp/ss/sks/ksk/sesakuhyoka/261041.html)（PDF 128個。同じ調書が2回載っているものが7つある）。`scripts/hokkaido/read_hyoka.py` で読む
- `map.json`: バブル図の配置。`scripts/hokkaido/layout-hyoka.mjs` で作る（`hyoka.json` を作り直したら必ず動かす）
- `kikin.json`: 基金29の残高（2024・2025年度末）。出典は[財政状況 第158号](https://www.pref.hokkaido.lg.jp/sm/zsi/zsijokyo.html)の第23表。`scripts/hokkaido/read_kikin.py` で読む（後半の12基金は画像から書き写し、検算した）
- `readme.template.txt`: 「自分で分析する」で配る説明のもと。CSV と一緒に `scripts/hokkaido/generate-hokkaido-csv.mjs` で `public/downloads/hokkaido/` に作る

作り方: 元の PDF を `work/`（git に入れない）に `r6_yoryo.pdf`・`r7_yoryo.pdf`・`r8_yoryo.pdf`・`sogo_yosan.pdf` の名前で置き、`scripts/hokkaido/read_yosan.py` と `read_sogo.py` を動かす（Python と pdfplumber が要る）。款と項の合計、第1条の総額、企業会計の「不足する額」、議案の款・項の額と合わなければ止まる。
