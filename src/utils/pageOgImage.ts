// 作品ページ・ブログ記事以外のすべてのページで共通に使う OGP 画像 (トップページのファーストビューのスクリーンショット)。
// scripts/capture-page-ogp.mjs (撮影) と Layout.astro (参照) の両方から使うため、他のモジュールに依存させない。

/** 保存先 (public/ からの相対パス) */
export const PAGE_OG_IMAGE = "og/home.jpg";
