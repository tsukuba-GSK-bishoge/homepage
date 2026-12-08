// src/assets/ の画像のうち、大きすぎるものを縮小・再圧縮するスクリプト。
//
// 使い方: npm run optimize:images
//
// サイト上の画像はビルド時に表示サイズに合わせて最適化されますが、元画像が巨大 (例: 7179x10114) だと
// Markdown 内の画像で数 MB の候補が配信されたり、ビルドが遅くなったりします。
// 長辺が MAX_EDGE を超える画像を縮小し、元より小さくなった場合だけ上書きします (元画像は git の履歴に残ります)。
import { readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

/** 本文幅 880px の 2 倍強。これより大きい画像はサイト上で使われない */
const MAX_EDGE = 2400;
const root = fileURLToPath(new URL("..", import.meta.url));
const assetsDir = path.join(root, "src/assets");

const images = readdirSync(assetsDir, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && /\.(png|jpe?g|webp)$/i.test(entry.name))
  .map((entry) => path.join(entry.parentPath, entry.name));

const jpeg = (image) => image.jpeg({ quality: 88, mozjpeg: true });
const encode = {
  ".webp": (image) => image.webp({ quality: 88, effort: 6 }),
  ".png": (image) => image.png({ compressionLevel: 9, effort: 10 }),
  ".jpg": jpeg,
  ".jpeg": jpeg,
};

let saved = 0;
for (const file of images) {
  const { width = 0, height = 0, pages = 1 } = await sharp(file).metadata();
  if (pages > 1) continue;
  if (Math.max(width, height) <= MAX_EDGE) continue;

  const before = statSync(file).size;
  const image = sharp(file).autoOrient().resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside" });
  const output = await encode[path.extname(file).toLowerCase()](image).toBuffer();
  if (output.length >= before) continue;

  writeFileSync(file, output);
  saved += before - output.length;
  const { width: w, height: h } = await sharp(output).metadata();
  console.log(
    `${path.relative(root, file)}: ${width}x${height} → ${w}x${h}, ${Math.round(before / 1024)}KB → ${Math.round(output.length / 1024)}KB`
  );
}
console.log(saved ? `合計 ${Math.round(saved / 1024)}KB 削減しました` : "縮小が必要な画像はありませんでした");
