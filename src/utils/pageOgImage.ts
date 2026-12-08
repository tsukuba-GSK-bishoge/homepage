// 固定ページの OGP 画像 (ファーストビューのスクリーンショット)。
// npm run ogp:pages (scripts/capture-page-ogp.mjs) が撮影して public/ に保存し、Layout.astro が og:image に使う。
// scripts/ から Node.js で直接読み込むため、このファイルでは他のモジュールを import しない。
export const PAGE_OG_IMAGES: Readonly<Record<string, string>> = {
  "/": "og/home.jpg",
  "/about/": "og/about.jpg",
  "/blog/": "og/blog.jpg",
  "/members/": "og/members.jpg",
  "/works/": "og/works.jpg",
  "/404.html": "og/404.jpg",
};
