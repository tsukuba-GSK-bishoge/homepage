# 依存の更新とデプロイ

依存の更新は、CI が通ると自動でマージされます。`master` に PR がマージされると、承認なしで <https://bishojo.gsk-tsukuba.net/> に反映されます (`flake.lock` の自動更新だけは本番に影響しないので、デプロイされません)。

## ワークフロー

| ファイル                                                   | 動くとき                 | 内容                                                                        |
| ---------------------------------------------------------- | ------------------------ | --------------------------------------------------------------------------- |
| [`ci.yml`](workflows/ci.yml)                               | `master` への PR と push | gitleaks・型チェック・ESLint・Prettier・ビルド・起動テスト (`check` ジョブ) |
| [`cd.yml`](workflows/cd.yml)                               | `master` への push       | コンテナを GHCR に、`release/` を `release` ブランチに push する            |
| [`flake-update.yml`](workflows/flake-update.yml)           | 毎週水曜 12:00           | `flake.lock` を更新する PR を作り、CI が通ったらマージする                  |
| [`update-submodules.yml`](workflows/update-submodules.yml) | 毎日 9:00                | サブモジュールを更新する PR を作る (マージは手動)                           |

どれも Actions の画面から手動で実行できます。GitHub の都合で、定期実行は数時間遅れることがあります。

## 依存の更新の流れ

1. [Renovate](../renovate.json) が更新の PR を作る。
2. PR で CI の `check` と CodeQL (脆弱性につながるコードの検査) が動く。`check` は `nix develop` の中で各チェックを行い、最後に本番と同じ nginx のコンテナを動かして、全ページとその CSS・画像などの応答を確認する ([`smoke-test.mjs`](../scripts/smoke-test.mjs))。
3. すべて通れば、Renovate がマージする。メジャー更新も含む。
4. `cd.yml` がコンテナを作り、本番に反映される。

## 更新の時期

| 更新                                                   | 待つ期間      | マージ   |
| ------------------------------------------------------ | ------------- | -------- |
| npm パッケージ、GitHub Actions                         | 公開から 7 日 | 土曜     |
| `package-lock.json` の作り直し (間接的な依存。週 1 回) | 公開から 7 日 | 土曜     |
| `flake.lock` の更新 (週 1 回、水曜 12:00)              | なし          | 水曜     |
| 脆弱性の修正 (`package.json` に書いてあるパッケージ)   | なし          | いつでも |

例外:

- **TypeScript** は 6 系に留める。`astro check` が 7 に対応していないため。
- **Node.js** は Renovate の対象にしない。メジャーバージョンを上げるときは、`.node-version`・`release/Dockerfile`・`flake.nix`・`package.json` の `engines` をまとめて手動で変える。
- **`package.json` の `overrides`** で、`css-select`・`css-what`・`domutils` を修正版に上げている。`svgo` (`astro` の依存) が、脆弱性のある古いバージョンを求めるため。`svgo` が `css-select` 7 以降を使うようになったら消す。
- **コンテナのベースイメージ** (`node:24-slim`・`nginx:stable-alpine`) はバージョンを固定していないので、デプロイのたびにその時点の最新が使われる。
- **GitHub Actions** で、同じバージョンのままコミットだけが変わったときは、手動でマージする。タグの付け替えは改ざんの可能性があるため。

CI が落ちた PR は開いたまま残るので、手動で対応します。保留中の更新は、Renovate が作る issue「Dependency Dashboard」で確認できます。

## `flake.lock`

`flake.lock` で決まるのは、CI と開発環境の Node.js・agent-browser・gitleaks のバージョンです。本番のコンテナには入りません。

1. `nix flake update` の結果で、`chore/update-flake-lock` ブランチから PR を作る。変更がなければ終わり。
2. PR で CI が動くので、終わるのを待つ。
3. CodeQL も通ったらマージする。失敗したら PR は開いたまま残り、翌週また最新の状態で試す。

- PR は GitHub App (`ACTIONS_BOT_*` の secret) のトークンで作っています。標準の `GITHUB_TOKEN` で作った PR では CI が始まらないためです。
- CI のジョブ名 `check` を変えるときは、`flake-update.yml` と `master` の ruleset も直してください。
- リポジトリに 60 日間動きがないと、GitHub が定期実行を止めます。Actions の画面から再開できます。

## CI で見つからないもの

- 見た目の崩れや、操作の不具合
- フォントのサブモジュール (`public/private-fonts`) に関する不具合 (CI では取得しないため)
- 待つ期間のうちに報告されなかった悪意のあるコード (脆弱性の修正と `flake.lock` は待たずに入る)

## 秘密情報が見つかったとき

`check` の gitleaks は、全履歴を調べます。リポジトリは公開なので、push した時点で漏れたものとして扱い、まずそのキーを無効にして作り直してください。後のコミットで消しても履歴に残るため、CI は通りません。ブランチの履歴から取り除いて push し直します。

誤検出のときは、内容を確かめたうえで、表示された Fingerprint を `.gitleaksignore` に足します。

## 問題のある更新が公開されたとき

該当の PR を revert する PR を作り、`master` にマージします。`cd.yml` が前の内容でコンテナを作り直します。

## GitHub の設定

- **Renovate の GitHub App**: このリポジトリを対象に入れておく。
- **Dependabot alerts**: Renovate が脆弱性の修正を見つけるために使う。Dependabot 自身は PR を作らない。
- **secret `ACTIONS_BOT_APP_ID` / `ACTIONS_BOT_PRIVATE_KEY`**: 非公開のサブモジュールの取得と、PR の作成に使う GitHub App。
- **ruleset「protection/master」**: PR を必須にし、`check` と CodeQL が通るまでマージできないようにする。承認は不要。force push と `master` の削除は禁止。例外はなく、管理者にも適用される。
- **CodeQL**: 設定の「Code scanning」の default setup で有効にしている (ワークフローのファイルはない)。
