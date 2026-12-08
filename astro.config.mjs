import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import pruneDist from "./src/integrations/pruneDist.ts";

const redirects = {
  "/news/": "/blog/",
  "/contact/": "/members/",
  "/character/": "/",
};
const legacyPaths = new Set(Object.keys(redirects));

export default defineConfig({
  site: "https://bishojo.gsk-tsukuba.net",
  // dist には {page}/index.html の形で出力されるため、リンクも末尾スラッシュ付きに統一する
  // (スラッシュなしの URL は nginx でのリダイレクトが 1 回余分に発生する)
  trailingSlash: "always",
  redirects,
  integrations: [
    sitemap({
      // リダイレクト用のページはサイトマップに載せない
      filter: (page) => !legacyPaths.has(new URL(page).pathname),
    }),
    pruneDist(),
  ],
  // リンクにカーソルを合わせた (スマホではタップした) 時点で次のページを先読みし、ページ移動を速くする
  prefetch: {
    prefetchAll: true,
    defaultStrategy: "hover",
  },
  vite: {
    build: {
      // Vite は 4KB 未満のファイルを CSS に base64 で埋め込むが、フォントの小さな分割ファイルまで埋め込まれると
      // 表示前に必ず読む CSS が大きく (約 80KB 増) なるため、フォントは別ファイルのままにする
      assetsInlineLimit: (filePath) => (/\.(woff2?|ttf|otf)$/.test(filePath) ? false : undefined),
    },
  },
  markdown: {
    // コードブロックのシンタックスハイライト (Shiki)。クリーム色の地になじむ明るいテーマにする。
    // ハイライトされるのは ```c のように言語名を書いたコードブロックだけ
    shikiConfig: {
      theme: "github-light",
    },
  },
  image: {
    // Markdown 内の画像も含め、表示サイズに応じた srcset を生成する (巨大な原寸画像の配信を防ぐ)
    layout: "constrained",
  },
});
