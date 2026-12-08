// OGP 画像 (public/og-image.jpg) を生成するスクリプト。
// ロゴ (src/assets/og-image-logo.webp, 白背景) を中央に置き、上下にヘッダーと同じグラデーションの帯を付けた 1200x630 の JPEG にする。
//
// 使い方: node scripts/generate-og-image.mjs
import sharp from "sharp";
import { fileURLToPath } from "node:url";
import { BRAND_COLORS, OG_IMAGE_HEIGHT as HEIGHT, OG_IMAGE_WIDTH as WIDTH } from "../src/data/site.ts";

const LOGO_WIDTH = 820;
const BAND = 28;

const logoPath = fileURLToPath(new URL("../src/assets/og-image-logo.webp", import.meta.url));
const outputPath = fileURLToPath(new URL("../public/og-image.jpg", import.meta.url));

// global.css の --site-gradient と同じ配色
const background = Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${BRAND_COLORS.pink}" />
      <stop offset="1" stop-color="${BRAND_COLORS.gradientEnd}" />
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" fill="${BRAND_COLORS.card}" />
  <rect width="100%" height="${BAND}" fill="url(#g)" />
  <rect y="${HEIGHT - BAND}" width="100%" height="${BAND}" fill="url(#g)" />
</svg>`);

const logo = await sharp(logoPath).resize({ width: LOGO_WIDTH }).toBuffer();
const { height: logoHeight = 0 } = await sharp(logo).metadata();

await sharp(background)
  .composite([{ input: logo, left: Math.round((WIDTH - LOGO_WIDTH) / 2), top: Math.round((HEIGHT - logoHeight) / 2) }])
  .jpeg({ quality: 88, mozjpeg: true })
  .toFile(outputPath);

console.log(`Generated ${outputPath}`);
