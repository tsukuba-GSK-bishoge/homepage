export interface OgImage {
  src: string;
  width: number;
  height: number;
  alt: string;
  type?: string;
}

export const SITE_TITLE = "筑波大学現代視覚文化研究会 美少女ゲーム制作班";
/** ホーム画面に追加したときなど、短い名前が必要な場所で使う (manifest.json の short_name と揃える) */
export const SITE_SHORT_NAME = "美少女ゲーム制作班";
/** 班のノベルゲームブランド名 */
export const BRAND_NAME = "Philia";
export const SITE_DESCRIPTION =
  "筑波大学公認サークル・現代視覚文化研究会 美少女ゲーム制作班「Philia」の公式サイトです。ノベルゲーム（美少女ゲーム）を制作し、コミックマーケットやコミティアで頒布しています。新入生・上級生の入班も募集中です。";
/** ブラウザのアドレスバーなどに使われる色 (manifest.json の theme_color と揃える) */
export const THEME_COLOR = "#f6cadd";

export const TWITTER_ACCOUNT = "@tsukuba_bishojo";
/** 問い合わせ・入班の連絡先は公式 X の DM のみ */
export const TWITTER_URL = "https://x.com/tsukuba_bishojo";

/** SNS でシェアされたときの既定の画像。scripts/generate-og-image.mjs で生成する */
export const DEFAULT_OG_IMAGE: OgImage = {
  src: "/og-image.jpg",
  width: 1200,
  height: 630,
  type: "image/jpeg",
  alt: "筑波大学現代視覚文化研究会 美少女ゲーム制作班 ロゴ",
};
