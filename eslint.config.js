import { defineConfig } from "eslint/config";
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import eslintPluginAstro from "eslint-plugin-astro";
import globals from "globals";

export default defineConfig(
  // ビルド成果物と、サブモジュールで取り込んでいるゲーム等の静的ファイルは対象外
  { ignores: ["dist/", ".astro/", "public/", "tmp/"] },
  js.configs.recommended,
  tseslint.configs.recommended,
  eslintPluginAstro.configs.recommended,
  // scripts/ や設定ファイルは Node.js で実行される
  { files: ["**/*.mjs", "*.js"], languageOptions: { globals: globals.node } }
);
