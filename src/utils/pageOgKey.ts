// ページの OGP 用スクリーンショットのファイル名を、URL のパスから決める。
// scripts/capture-page-ogp.mjs (撮影) と Layout.astro (参照) の両方から使うため、他のモジュールに依存させない。

/** スクリーンショットの保存先 (public/ からの相対パス) */
export const PAGE_OG_DIR = "og/pages";

/** "/" → "home", "/about/" → "about", "/foo/bar/" → "foo-bar" */
export function pageOgKey(pathname: string): string {
  const key = pathname.replace(/^\/+|\/+$/g, "").replaceAll("/", "-");
  return key || "home";
}
