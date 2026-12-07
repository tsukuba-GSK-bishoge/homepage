import eslintPluginAstro from "eslint-plugin-astro";
export default [
  // ビルド成果物と、サブモジュールで取り込んでいるゲーム等の静的ファイルは対象外
  { ignores: ["dist/", ".astro/", "public/"] },
  // add more generic rule sets here, such as:
  // js.configs.recommended,
  ...eslintPluginAstro.configs.recommended,
  {
    rules: {
      // override/add rules settings here, such as:
      // "astro/no-set-html-directive": "error"
    },
  },
];
