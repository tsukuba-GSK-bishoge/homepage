# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev          # Start development server
npm run build        # Production build
npm run preview      # Preview production build

npm run check        # Type-check all Astro/TS files (astro check)
npm run eslint       # Run ESLint with auto-fix
npm run eslint:check # Check ESLint without fixing
npm run format       # Format with Prettier
npm run format:check # Check formatting without modifying
npm run optimize:images # Downscale src/assets images whose long edge exceeds 2400px
npm run ogp:pages    # Re-capture the home first-view OG screenshot into public/og/home.jpg (run after build; needs Chrome)
```

CI runs `check`, `eslint:check` and `format:check` on every PR to master.

## Architecture

**Framework**: Astro 5 (static site generator) with TypeScript strict mode.

**Routing**: File-based. `src/pages/[name].astro` maps to `/{name}/`. All pages are pre-built to static HTML. `trailingSlash: "always"` — write internal links with a trailing slash (`/about/`). Old URLs redirect (`redirects` in `astro.config.mjs`): `/news/` → `/blog/`, `/contact/` → `/members/`, `/character/` → `/`. Contact is X DM only (no email anywhere); there is no character page (びしょげちゃん appears in the home hero).

**Content Collections** (`src/contents/`): Markdown files loaded via Astro's glob loader with Zod schema validation.

- `blog/{slug}.md` — frontmatter: `title`, `description` (used for list excerpt + meta/OGP), `date` (`YYYY/MM/DD`, zero-padded, regex-validated). Pages: `/blog/` and `/blog/{slug}/`. Helpers in `src/utils/blog.ts` (`getSortedPosts`, `postUrl`, `toIsoDate`).
- `works/{slug}.md` — frontmatter: `title`, `description`, optional `play` (URL of the browser build, e.g. `/works/{slug}/play/` from a TyranoScript git submodule; shows a "ブラウザで遊ぶ" button); requires `src/assets/works/{slug}/keyvisual.{webp|png|jpg|jpeg|gif}`, loaded with `loadKeyVisual(slug)` (`src/utils/keyVisual.ts`).

Code blocks are highlighted by Shiki (`github-light`, set in `astro.config.mjs`) only when the fence names a language (` ```c `).

Assets for content go in `src/assets/blog/{slug}/` or `src/assets/works/{slug}/`.

**Layouts**:

- `src/layouts/Layout.astro` — HTML shell and the whole `<head>`: title, description, canonical, robots (`noindex`), icons, manifest, Open Graph (incl. image size/alt, `article:published_time`), X card, JSON-LD (`jsonLd` prop), font preload. Imports Zen Maru Gothic (Fontsource, weight 500 only — bold is synthesized; don't add 700, it adds ~240KB of font requests) and `global.css`.
- `src/layouts/PageLayout.astro` — standard page: `Header` + `PageTitle` + `<main class="page-main">` (centered, `--content-width`) + `Footer`. Props: `selected` (nav tab), `heading` (`{en, ja, as}` or `false`; defaults to the nav tab), plus all `Layout` props. `title` defaults to `{tab.jaText} | SITE_TITLE`. Named slot `before-main` (full-width content above `<main>`; currently unused). The home page: hero (intro text + びしょげちゃん with a small "Philia 公式イメージキャラクター / びしょげちゃん" caption; no slider, no speech bubble) → ABOUT → WORKS → BLOG → CONTACT (X DM).

**Site constants**: `src/data/site.ts` (site title/description, theme color, X account, default OG image). `src/data/navigation.ts` (`NAV_TABS`, `NavSelection`) is shared by `Tabbar` (≥768px) and `HamburgerMenu` (<768px). The footer has no nav: logo + org name on the left, the X contact (the only contact channel) on the right, copyright below. JSON-LD helpers: `src/utils/structuredData.ts`. OG images (1200×630 JPEG): work/blog pages get one generated at build time by `src/utils/ogImage.ts` (satori + sharp) via endpoints `src/pages/og/{works,blog}/[slug].jpg.ts`, overridable by `src/assets/{works|blog}/{slug}/ogp.*`; every other page shares one committed screenshot of the home first view, `public/og/home.jpg` (`PAGE_OG_IMAGE` in `src/utils/pageOgImage.ts`, captured by `npm run ogp:pages`), used automatically by `Layout.astro` when `ogImage` is omitted; fallback `public/og-image.jpg` (`node scripts/generate-og-image.mjs`).

**Design / Styling** — "patchwork / jeans pocket", kept deliberately simple: cream base (`--color-base`), cocoa text and **exactly two pinks**: the border pink `--color-pink` (`#f6cadd`; `--color-theme/-light/-pale`, `--color-border`, `--color-stitch` are all aliases — lines, stitches, markers, hover fills) and the text pink `--color-pink-text` (`#b2527a`, = `--color-accent`, ≥4.5:1 on cream — English labels, dates, READ MORE, Markdown links). Never add a third pink. Don't fill large areas with pink (quotes, table heads, code): white background + pink lines instead; apricot appears only at the end of the header/footer gradient. No deep-pink text: emphasis (`Accent`) is cocoa text with a pink marker, links are cocoa with a pink underline, `LinkButton` has a single look (white, pink border) — no primary variant. The selected nav tab gets the same inside stitch as cards; detail pages (blog/work) wrap the article in a `Card`. `Card` is a sewn-on fabric patch (`--patch-bg/edge/thread`, one dashed stitch running all the way round inside the edge; no extra stitch lines); in-card dividers use `var(--patch-edge)`. Don't add more colours. rounded font (Zen Maru Gothic), CHI_SavannaG for English labels with `×××` (cross-stitch). Ornaments are limited to the card stitching; header/footer are plain straight-edged gradient bands. Don't add more ornaments (patterns, tilts, tags). Borders are a uniform 2px with no offset/3D shadows; hover feedback is a color change, not a lift:

- UI primitives in `src/components/ui/`: `PageTitle`, `Section` (`en` + `title`), `Card` (defaults use `:where()` so a passed `class` can override) — no corner marks or `×` heading prefixes (they read like close buttons), `LinkButton` (external links open in a new tab), `XIcon` (X logo, `currentColor`, 1em). `src/components/ContactCta.astro` is the one contact block (X DM) used on home/about/members — a stitched pill, no card. `.stitch-pill` (global.css) is the shared white pill with the inside stitch (also the footer X link), `Accent`. Prefer these over ad-hoc markup.
- Body text is **left-aligned**; center only headings, button rows, header/footer. Don't hard-wrap prose with `<br />`.
- `src/styles/global.css` — `@font-face` (CHI_SavannaG), CSS custom properties (`--color-*`, `--patch-*`, `--gradient-header/footer`, `--font-base/display/round`, `--stitch`, `--content-width`, `--radius-card`), `box-sizing`, `body` as a flex column so `Footer` (`margin-top: auto`) sits at the bottom, heading `text-wrap: balance` + `word-break: auto-phrase`, reduced-motion handling. Use the variables instead of hard-coded values.
- `src/styles/markdown.css` — styles for rendered Markdown under `.markdown` (scoped styles do not reach `<Content />` output). Used by blog posts and work pages.
- Component styles are scoped `<style>`; avoid `<style is:global>`. Mobile breakpoint: `max-width: 767.98px`.
- Whitespace: a component whose template is `<span>…</span>` followed by `<style>` emits a trailing space; put `<style>` first (see `Accent.astro`).
- Images: `image.layout: "constrained"` is set globally (srcset for Markdown images too). Give `<Image>` explicit `widths`/`sizes` (or `height`) — source images can be huge (key visual is 7179×10114).

**Deployment**: GitHub Actions builds a Docker image (multi-stage: Node builder → Nginx), pushes to GHCR, and deploys to a Sakura Internet VPS via Portainer on push to master. Nginx (`nginx/default.conf`) sits behind Traefik (TLS): `absolute_redirect off` keeps redirects on https, gzip is on, and `/_astro/` is cached as immutable.

## Prettier Config

Print width 120, 2-space indent, double quotes, trailing commas (ES5), LF line endings. The `prettier-plugin-astro` handles `.astro` files.

## UI checks

`agent-browser` is provided by the Nix dev shell (`nix develop`). Set `AGENT_BROWSER_EXECUTABLE_PATH` to a local Chrome if its bundled browser is missing, run `npm run build && npx astro preview`, then check pages at 1366px / 390px / 320px for horizontal overflow and layout breaks.
