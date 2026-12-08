import type { ImageMetadata } from "astro";

// src/ 内の画像はビルド時に最適化されて /_astro/ 内に格納される。
// 一般には import を使って取り込むが、パスが文字列リテラルにならない場合は
// import.meta.glob を用いて動的に取り込む必要がある。
const keyVisuals = import.meta.glob<{ default: ImageMetadata }>(
  "/src/assets/works/*/keyvisual.{jpeg,jpg,png,gif,webp}"
);

/** `src/assets/works/{slug}/keyvisual.{拡張子}` の、プロジェクトのルートからのパス (例: /src/assets/works/foo/keyvisual.webp) */
export function keyVisualPath(slug: string): string {
  const prefix = `/src/assets/works/${slug}/keyvisual.`;
  const path = Object.keys(keyVisuals).find((key) => key.startsWith(prefix));
  if (!path) {
    throw new Error(`Key visual for "${slug}" does not exist: expected "${prefix}{jpeg,jpg,png,gif,webp}"`);
  }
  return path;
}

/** `src/assets/works/{slug}/keyvisual.{拡張子}` を拡張子を問わず読み込む */
export function loadKeyVisual(slug: string): Promise<{ default: ImageMetadata }> {
  return keyVisuals[keyVisualPath(slug)]();
}
