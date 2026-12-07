// OGP 画像 (public/og-image.jpg) を生成するスクリプト。
// ロゴ (public/og-image.webp, 白背景) を中央に置き、上下にヘッダーと同じグラデーションの帯を付けた 1200x630 の JPEG にする。
// 1200x630 (1.91:1) は Facebook / X / LINE などで切り抜かれにくい推奨サイズ。
//
// 使い方: node scripts/generate-og-image.mjs
import sharp from "sharp";
import { fileURLToPath } from "node:url";

const WIDTH = 1200;
const HEIGHT = 630;
const LOGO_WIDTH = 820;
const BAND = 28;

const root = new URL("../public/", import.meta.url);
const logoPath = fileURLToPath(new URL("og-image.webp", root));
const outputPath = fileURLToPath(new URL("og-image.jpg", root));

// global.css の --gradient-header と同じ配色
const background = Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#f6cadd" />
      <stop offset="1" stop-color="#ffdcca" />
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" fill="#ffffff" />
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
