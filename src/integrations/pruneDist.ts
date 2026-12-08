import type { AstroIntegration } from "astro";
import { readdir, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

// public/ はそのまま dist/ にコピーされるため、サブモジュール (フォント・ブラウザ版の作品) に含まれる
// Git の管理ファイルや macOS のゴミファイルまで公開されてしまう。ビルド後にそれらを取り除く。
const JUNK_NAMES = new Set([".git", ".github", ".gitignore", ".gitmodules", ".DS_Store"]);

// 有料フォントのサブモジュール (public/private-fonts) からは、サイトで実際に使うファイルだけを公開する
const PRIVATE_FONTS_DIR = "private-fonts";
const PRIVATE_FONTS_PUBLISHED = new Set(["fonts/CHI_SavannaG-R.otf"]);

export default function pruneDist(): AstroIntegration {
  return {
    name: "prune-dist",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const root = fileURLToPath(dir);
        const targets: string[] = [];

        for (const entry of await readdir(root, { recursive: true, withFileTypes: true })) {
          const fullPath = path.join(entry.parentPath, entry.name);
          const relativePath = path.relative(root, fullPath).split(path.sep).join("/");
          const [topDir, ...rest] = relativePath.split("/");

          if (JUNK_NAMES.has(entry.name)) {
            targets.push(fullPath);
          } else if (topDir === PRIVATE_FONTS_DIR && entry.isFile() && !PRIVATE_FONTS_PUBLISHED.has(rest.join("/"))) {
            targets.push(fullPath);
          }
        }

        await Promise.all(targets.map((target) => rm(target, { recursive: true, force: true })));
        logger.info(`公開不要なファイルを ${targets.length} 件取り除きました`);
      },
    },
  };
}
