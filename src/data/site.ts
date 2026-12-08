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
/**
 * サイトの基本色。CSS では src/styles/global.css の変数 (--color-*) を使う。
 * ここの値は CSS を使えない場所 (OGP 画像の生成、<meta name="theme-color">) のためのもので、global.css と揃える
 */
export const BRAND_COLORS = {
  text: "#4a3433",
  muted: "#85696a",
  pink: "#f6cadd",
  accent: "#b2527a",
  card: "#ffffff",
  /** ヘッダー・フッターのグラデーションの終点 (アプリコット) */
  gradientEnd: "#ffdcca",
} as const;

/** ブラウザのアドレスバーなどに使われる色 (manifest.json の theme_color と揃える) */
export const THEME_COLOR = BRAND_COLORS.pink;

export const TWITTER_ACCOUNT = "@tsukuba_bishojo";
/** 問い合わせ・入班の連絡先は公式 X の DM のみ */
export const TWITTER_URL = "https://x.com/tsukuba_bishojo";

/** OGP 画像の大きさ。1200x630 (1.91:1) は X / Facebook / LINE などで切り抜かれにくい推奨サイズ */
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;

/** SNS でシェアされたときの既定の画像。scripts/generate-og-image.mjs で生成する */
export const DEFAULT_OG_IMAGE: OgImage = {
  src: "/og-image.jpg",
  width: OG_IMAGE_WIDTH,
  height: OG_IMAGE_HEIGHT,
  type: "image/jpeg",
  alt: "筑波大学現代視覚文化研究会 美少女ゲーム制作班 ロゴ",
};
