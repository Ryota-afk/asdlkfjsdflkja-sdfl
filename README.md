# ポケモンチャンピオンズ メガの味方探し（段階2）

段階1で残った上位20種類のメガそれぞれについて、一緒に出す味方2体の組を探します。

- 味方の候補：上位206構築（シーズンM-7）で3体以上が使う「ポケモン×持ち物」の76単位（`ai/megascr/units.json`）
- 組：メガと同じポケモン、同じ持ち物どうしを除いた約2562組
- 1組あたり8試合。相手は上位206構築からランダム。相手の選出は構築記事から整理した選出（`ai/data/selections_m7.json`）で決める
- 対戦は、Showdown と照合した対戦エンジン（`engine/`、poke-engine をもとに修正したもの）と、先読みする対戦AI（`pebench/src/bin/pegame.rs`）で行う

## 動かし方

1. このリポジトリを GitHub に公開リポジトリとして置く
2. Actions タブ → 「段階2 メガの味方探し」→ Run workflow
3. 20メガ×4分割＝80個の作業が、同時に最大20個ずつ動く。終わると `results/stage2.jsonl` が保存される

## ライセンス

- `engine/` は poke-engine（MIT License、`engine/LICENSE`）をもとにしています
- Pokémon Showdown（MIT License）は、作業のたびに公式のリポジトリから取得します
- `ai/data/` の選出データは、構築記事の内容を整理したものです。記事の文章は含めず、記事のURLだけを置いています
