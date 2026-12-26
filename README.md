# 筑波大学現代視覚文化研究会 美少女ゲーム制作班 公式ホームページ

[![CI](https://github.com/tsukuba-GSK-bishoge/homepage/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/tsukuba-GSK-bishoge/homepage/actions/workflows/ci.yml)
[![CD](https://github.com/tsukuba-GSK-bishoge/homepage/actions/workflows/cd.yml/badge.svg?branch=master)](https://github.com/tsukuba-GSK-bishoge/homepage/actions/workflows/cd.yml)
[![Astro](https://img.shields.io/badge/Astro-BC52EE?logo=astro&logoColor=white)](https://astro.build/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![npm](https://img.shields.io/badge/npm-CB3837?logo=npm&logoColor=white)](https://www.npmjs.com/)
[![nginx](https://img.shields.io/badge/nginx-009639?logo=nginx&logoColor=white)](https://nginx.org/)
[![Docker](https://img.shields.io/badge/Docker-2496ED?logo=docker&logoColor=white)](https://www.docker.com/)
[![Nix](https://img.shields.io/badge/Nix-5277C3?logo=nixos&logoColor=white)](https://nixos.org/)
[![ESLint](https://img.shields.io/badge/ESLint-4B32C3?logo=eslint&logoColor=white)](https://eslint.org/)
[![Prettier](https://img.shields.io/badge/Prettier-F7B93E?logo=prettier&logoColor=black)](https://prettier.io/)

[https://bishojo.gsk-tsukuba.net/](https://bishojo.gsk-tsukuba.net/) にて公開されている公式ホームページです。

このrepositoryを編集したい方の中でここに書いてあることが全くわからないという人はdocs/for-beginner.mdを見てください

| 目次                       | リンク                      |
| -------------------------- | --------------------------- |
| 開発者向け                 | [リンク](#開発者向け)       |
| **コンテンツの更新の仕方** | [リンク](#コンテンツの更新) |

- 更新履歴
  - 2026/12: 旧 URL の転送: `/news/` → `/blog/`、`/contact/` → `/members/`、`/character/` → `/` (`astro.config.mjs` の `redirects`)。問い合わせ先は公式 X の DM のみで、キャラクターページは廃止しました (びしょげちゃんはトップのファーストビューと ABOUT の「イメージキャラクター」にいます)。

## 開発者向け

### 開発環境

[Astro](https://astro.build/) で開発されています。コード品質のために以下を導入しています。

- **[`@astrojs/check`](https://github.com/withastro/language-tools)** — Astro / TypeScript の型チェックを行います。
- **[ESLint](https://eslint.org/)** — `.astro` / TypeScript / JavaScript のソースコード上の問題を発見・修正します。
- **[Prettier](https://prettier.io/)** — ソースコードのフォーマットを統一します。
- **[lefthook](https://lefthook.dev/)** — コミット時に上記のチェックなどを自動で実行します ([コミット時のチェック](#コミット時のチェック-pre-commit))。

### セットアップ

以下が必要です。Nix を使う場合は、どちらも `nix develop` で用意されます。

- Node.js 24 以上 (開発・CI・本番のメジャーバージョンは `.node-version` に揃えています)
- [gitleaks](https://github.com/gitleaks/gitleaks) (コミット時のチェックで使います。Windows は `winget install gitleaks`、macOS は `brew install gitleaks` で入ります)

```bash
git clone --recurse-submodules https://github.com/tsukuba-GSK-bishoge/homepage.git
cd homepage
npm install
```

コミット時のチェックを行う pre-commit フックも、`npm install` で登録されます。

### コマンド一覧

#### 開発サーバの起動

```bash
npm run dev
```

#### 本番環境のプレビュー

```bash
npm run build # 本番ビルド
npm run preview # ビルド結果のプレビュー
```

#### ファイルのフォーマット

```bash
npm run format
```

#### コードのチェックと自動修正

```bash
npm run eslint
```

#### 型のチェック

```bash
npm run check
```

#### 起動テスト

本番と同じ nginx のコンテナを動かし、全ページとその CSS・画像などが正しく返ってくるかを確認します (Docker が必要です)。

```bash
docker build -f release/Dockerfile -t homepage .
docker run --rm -d -p 8080:80 --name homepage homepage
npm run test:smoke
docker stop homepage
```

### コミット時のチェック (pre-commit)

[lefthook](https://lefthook.dev/) により、コミット時に以下が自動で実行されます。1 つでも失敗すると、コミットは中断されます。設定は [`lefthook.yml`](./lefthook.yml) にあります。

| 名前        | 内容                                                                                |
| ----------- | ----------------------------------------------------------------------------------- |
| `build`     | ビルドが通るかの確認                                                                |
| `fmt`       | コミット対象のファイルを Prettier で整形 (整形した結果は自動でコミットに含まれます) |
| `gitleaks`  | コミット対象に API キーなどの秘密情報が含まれていないかの確認                       |
| `lint`      | ESLint                                                                              |
| `typecheck` | 型チェック (`astro check`)                                                          |

コミットせずに実行する場合は、対象のファイルを `git add` してから以下を実行してください。

```bash
npx lefthook run pre-commit
```

### CI/CD

依存の自動更新も含めた全体の流れは [.github/WORKFLOW.md](./.github/WORKFLOW.md) にまとめています。

#### CI（継続的インテグレーション）

`master` ブランチへの Pull Request 時に gitleaks (秘密情報の検出)・型チェック・ESLint・Prettier によるチェックとビルド、起動テストが自動で走ります。CodeQL による検査も行われ、すべて通らないと PR をマージできません。`master` への直接の push もできません。

以下のコマンドを実行することで、手元でも事前に確認できます。

```bash
npm run check        # 型チェック
npm run eslint:check # ESLint チェック
npm run format:check # フォーマットチェック
```

問題があれば、以下のコマンドで自動修正できます。

```bash
npm run eslint
npm run format
```

#### CD（継続的デプロイ）

`master` ブランチへのマージ時に自動でデプロイされます。Docker イメージ（`release/Dockerfile`。Node 24 でビルド → nginx の安定版で配信）をビルドして GHCR に push し、さくらインターネット VPS 上の [Portainer](https://www.portainer.io/) 経由で反映されます。

#### 依存パッケージの更新

更新は自動で行われ、CI が通ると `master` にマージされて本番に反映されます。

- **[Renovate](https://docs.renovatebot.com/)** (`renovate.json`): npm パッケージと GitHub Actions を、公開から 7 日待って更新し、土曜にマージします。`package.json` に書いてあるパッケージの脆弱性の修正は、待たずにマージします。
- **`flake-update`** (`.github/workflows/flake-update.yml`): 毎週水曜に `flake.lock` を更新します (本番には影響しません)。
- **`update-submodules`** (`.github/workflows/update-submodules.yml`): 毎日、サブモジュールの更新を確認して PR を作ります。マージは手動です。

例外や、問題のある更新が入ったときの戻し方は [.github/WORKFLOW.md](./.github/WORKFLOW.md) を参照してください。

### ディレクトリ構成

```text
src/
├── assets/            # 画像 (ビルド時に最適化される)
├── components/
│   ├── ui/            # PageTitle / Section / Card / LinkButton / Accent などのデザイン部品
│   └── ...            # Header / Footer / SiteNavigation / ContactCta / ContentArticle / WorkThumbnail など
├── contents/          # Markdown で書くコンテンツ (blog, works)
├── data/
│   ├── navigation.ts  # ナビゲーションのタブ定義 (SiteNavigation・PageLayout で共有)
│   └── site.ts        # サイト名・説明文・基本色・SNS アカウント・OGP 画像の大きさなどの定数
├── integrations/      # ビルド後に、サブモジュールの不要なファイル (.git や使わないフォント) を dist から取り除く
├── layouts/
│   ├── Layout.astro      # HTML の外枠。<head> (SEO・OGP・アイコン・構造化データ) を管理
│   └── PageLayout.astro  # 通常ページ用。Header + ページタイトル + <main> + Footer
├── pages/             # ファイルベースルーティング
├── styles/
│   ├── global.css     # 全ページ共通のスタイル・フォント・CSS 変数 (色・グラデーション・フォント・幅)
│   └── markdown.css   # Markdown 本文 (ブログ・作品ページ) のスタイル
└── utils/             # ブログ記事・作品の並び替えと URL、キービジュアルの読み込み、OGP 画像・構造化データの生成
scripts/
├── optimize-images.mjs    # 大きすぎる画像の縮小 (npm run optimize:images)
├── capture-page-ogp.mjs   # 固定ページの OGP 用スクリーンショットの撮影
├── generate-og-image.mjs  # サイト共通の OGP 画像 (public/og-image.jpg) の生成
└── smoke-test.mjs         # 本番と同じコンテナの起動テスト (npm run test:smoke)
```

### デザインとスタイルのルール

デザインの世界観は「パッチワーク」— ジーンズに縫い付けたポケットや、つぎはぎの布です。色は少なく、クリーム色の地・ココアの文字・基本のピンクは 2 色 — 枠・縫い目・マーカーの `--color-pink` と、英字ラベル・日付・リンクの文字用 `--color-accent` — を使います。引用や表の見出しなど広い面はピンクで塗らず、白地にピンクの線で表します (アプリコットはヘッダーとフッターのグラデーションの端のみ)。強調は濃い色の文字ではなく、ピンクのマーカーです。カード (`Card`) は白い布 + 縁の少し内側を一周する縫い目で「縫い付けた布」に見せています。ヘッダーとフッターには同じ淡いグラデーションを使います。フッターにはヘッダーと共通のロゴ・班名を置き、その下にコピーライトを置きます。ごちゃごちゃしないよう、新しい装飾 (柄・傾き・タグなど) はむやみに足さないでください。枠は均一な太さ (2px) にし、下側だけ濃い影を付けるなどの立体的な表現は使いません。

文字は丸ゴシックの Zen Maru Gothic (Fontsource でセルフホスト。使う文字の分だけ読み込まれる)、英字のロゴ・見出しは CHI_SavannaG です。

- **部品を使う**: 見出し・カード・ボタンは `src/components/ui/` の部品を使うと、他のページと見た目が揃います。

  | 部品         | 用途                                                                       |
  | ------------ | -------------------------------------------------------------------------- |
  | `PageTitle`  | 「××× ABOUT ×××」形式の大見出し (`PageLayout` が自動で表示)                |
  | `Section`    | 英字ラベル + 日本語見出し + 下線付きのセクション (`en` / `title`)          |
  | `Card`       | 角丸・白地に縫い目のカード。`class` を渡すと padding などを上書きできる。  |
  | `LinkButton` | 白地のピル型リンク。ホバーで淡いピンクになり、外部リンクは新しいタブで開く |
  | `Accent`     | 本文中の強調 (ピンクのマーカー)                                            |
  | `XIcon`      | X のロゴ (文字色・文字サイズに合わせて表示)                                |

  問い合わせ先 (公式 X の DM) の案内は `src/components/ContactCta.astro` にまとめています。縫い目だけを付けたい場合は、グローバルの `stitched` クラスを使います (`--stitch-radius` で角丸を指定)。

- **本文は左揃え**: 長い文章を中央揃えにすると読みにくいため、中央揃えは見出し・ボタン・ヘッダーなどに使います。本文中に `<br />` で改行位置を固定するのも避けてください (画面幅によって不自然な折り返しになります)。
- **CSS 変数を使う**: 色・グラデーション・フォント・本文幅は `src/styles/global.css` の変数 (`--color-accent`, `--site-gradient`, `--font-display`, `--content-width` など) を使ってください。色を変える場合は、OGP 画像の生成などに使う `src/data/site.ts` の `BRAND_COLORS` も揃えてください。
- スタイルは各 `.astro` ファイルの `<style>` (スコープ付き) に書きます。`<style is:global>` は他のページに影響しやすいので避けてください。Markdown から生成される要素にはスコープが効かないため、本文のスタイルは `src/styles/markdown.css` (`.markdown` クラス配下) にまとめています。
- レスポンシブのブレークポイントは `768px` です。モバイルは `@media (max-width: 767.98px)`、PC は `@media (min-width: 768px)` と書きます (この幅未満でハンバーガーメニューに切り替わります)。
- サイト内リンクは **末尾スラッシュ付き** (`/about/`) で書いてください (`astro.config.mjs` の `trailingSlash: "always"`)。スラッシュなしだと nginx でのリダイレクトが 1 回余分に発生します。

### SEO・meta タグ

`<head>` は `src/layouts/Layout.astro` でまとめて出力しています。ページごとに次の props を渡せます (`PageLayout` 経由でも同じ)。

| props           | 内容                                                                                             |
| --------------- | ------------------------------------------------------------------------------------------------ |
| `title`         | `<title>` と `og:title`。`PageLayout` では省略するとタブ名から「班について \| サイト名」になる   |
| `description`   | meta description と `og:description`。**ページごとに固有の文 (120 文字程度まで)** を書く         |
| `ogImage`       | シェア時の画像 (`src` / `width` / `height` / `alt`)。省略時はスクリーンショットか共通画像 (下記) |
| `ogType`        | `website` (既定) / `article` (ブログ記事・作品ページ)                                            |
| `publishedTime` | 記事の公開日 (`article:published_time`)                                                          |
| `noindex`       | 検索エンジンに載せない (404 ページなど)                                                          |
| `jsonLd`        | 構造化データ。`src/utils/structuredData.ts` のヘルパーで作る                                     |

- **OGP 画像** (SNS でシェアされたときの画像、1200×630 の JPEG) は 3 種類あります。
  - **作品ページ・ブログ記事**: ビルド時に自動生成されます (キービジュアルまたは日付 + タイトル入り、`src/utils/ogImage.ts`)。作品や記事を追加するだけで作られます。専用の画像を使いたい場合は `src/assets/{works|blog}/{slug}/ogp.{png|jpg|webp}` を置くと、そちらが優先されます (1200×630 に切り抜かれます)。
  - **固定ページ (トップ・ABOUT など)**: ページごとのファーストビュー画像を `public/og/` に置きます。デザインや内容を変えたら `npm run build && npm run ogp:pages` で撮り直してください。Chrome が見つからない場合は `CHROME_PATH` で指定します。撮影対象を追加する場合は `src/utils/pageOgImage.ts` に登録します。
  - **スクリーンショットがないページ**: サイト共通の `public/og-image.jpg`。元のロゴは `src/assets/og-image-logo.webp` で、差し替えたら `node scripts/generate-og-image.mjs` で再生成してください。
- サイト名・SNS アカウント・説明文などは `src/data/site.ts` で管理しています。`public/manifest.json` の `name` / `short_name` / `theme_color` も合わせて更新してください。

## コンテンツの更新

### ブログ（blog）

`src/contents/blog/{slug}.md` を作成します。`{slug}` はアルファベット・ハイフン区切り推奨。
例えば、`src/contents/blog/very-funny-adv-released.md` みたいに。

```md
---
title: ホームページを公開しました
description: 一覧ページと検索結果・SNS に表示される概要文 (120 文字程度まで)
date: 2025/04/27
---

本文をここにMarkdown形式で書きます。
```

- `date` は `YYYY/MM/DD` 形式 (ゼロ埋め, つまり `2026/01/01` みたいに。) で書いてください。新しい順に並びます。
- URL: `https://bishojo.gsk-tsukuba.net/blog/{slug}/` (一覧は `/blog/`、トップページには最新 3 件が表示されます)
- 画像などのアセット: `src/assets/blog/{slug}/` に置き、`![説明](../../assets/blog/{slug}/fuga.png)` で参照できます。
  `![メインヒロインのビジュアル](../../assets/blog/very-funny-adv-released/main-heroine-visual.png)` みたいに。

### 作品（works）

`src/contents/works/{slug}.md` を作成します。

```md
---
title: 作品タイトル
# 作品番号 (頒布した順の通し番号)
workNumber: 8
description: 作品の説明
# ブラウザで遊べる作品だけ (下記)。指定すると「ブラウザで遊ぶ」ボタンが表示される
play: /works/{slug}/play/
---

本文をここにMarkdown形式で書きます。
```

- `workNumber` (必須) は頒布した順に 1 から振る作品番号です。新しい作品には、今ある最大の番号 + 1 を付けてください。トップページと作品一覧では番号の大きい (新しい) 順に並びます。番号は 1 から作品数までの連番 (自然数) でなければならず、重複・欠番・0 以下・小数があるとビルドが失敗します。
- キービジュアル画像（必須）: `src/assets/works/{slug}/keyvisual.{webp|png|jpg|jpeg|gif}` に配置してください。
- 画像を追加したら `npm run optimize:images` を実行してください。長辺 2400px を超える画像を縮小・再圧縮します (サイトでは表示サイズに合わせて自動で最適化されますが、元画像が巨大だと記事内の画像で数 MB 配信されることがあります)。
- URL: `https://bishojo.gsk-tsukuba.net/works/{slug}/`
- 画像などのアセット: `src/assets/works/{slug}/` に置き、`![説明](../../assets/works/{slug}/fuga.png)` で参照できます。

### ブラウザでプレイ可能な作品の追加

TyranoScript で作成した作品は、Git サブモジュールとして `public/works/{slug}/play/` に配置することでブラウザから直接プレイできます。

```bash
# サブモジュールとして追加
git submodule add <リポジトリURL> public/works/{slug}/play

# コミット
git add .gitmodules public/works/{slug}/play
git commit -m "feat: add playable build for {slug}"
```

- URL: `https://bishojo.gsk-tsukuba.net/works/{slug}/play/`
- 作品ページと作品一覧に「ブラウザで遊ぶ」ボタンが出るよう、`src/contents/works/{slug}.md` の frontmatter に `play: /works/{slug}/play/` を書いてください。
- `npm run build && npm run preview` でローカルでもそのまま動作確認できます。 (一度、buildする必要があります。)

> [!NOTE]
> クローン時にサブモジュールを取得するには `git clone --recursive` を使うか、既存リポジトリでは `git submodule update --init --recursive` を実行してください。

### その他のページ

`src/pages/` 以下のファイルがそのまま URL に対応しています。新しいページを作るときは `PageLayout` を使うと、ヘッダー・フッター・余白が他のページと揃います。

```astro
---
import PageLayout from "../layouts/PageLayout.astro";
import Section from "../components/ui/Section.astro";
---

<PageLayout selected="ABOUT" description="このページの説明文">
  <Section en="CONCEPT" title="見出し">
    <p>本文</p>
  </Section>
</PageLayout>
```

- `selected`: ナビゲーションで選択状態にするタブ (`src/data/navigation.ts` の `text`)。どれにも該当しなければ `""`
- `heading`: ページ冒頭の大見出し。省略時はタブ名 (例: ABOUT / 班について) から自動で作られる。`false` で非表示
- ナビゲーションにタブを追加する場合は `src/data/navigation.ts` に追記してください。

| ファイル                      | URL             |
| ----------------------------- | --------------- |
| `src/pages/index.astro`       | `/`             |
| `src/pages/about.astro`       | `/about/`       |
| `src/pages/works.astro`       | `/works/`       |
| `src/pages/blog/index.astro`  | `/blog/`        |
| `src/pages/blog/[slug].astro` | `/blog/{slug}/` |
| `src/pages/members.astro`     | `/members/`     |
