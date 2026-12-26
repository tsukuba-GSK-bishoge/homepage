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
npm run ogp:pages    # Capture the registered first-view OG images into public/og/ (run after build; needs Chrome)
npm run test:smoke   # Check every sitemap page and its assets on the nginx container (default http://localhost:8080)
```

CI (job `check`, run inside `nix develop`) runs gitleaks over the full history, `check`, `eslint:check`, `format:check`, `build` and `test:smoke` (against the `release/Dockerfile` image) on every PR to master (without the submodules; the build still works). lefthook (`lefthook.yml`, installed by `npm install` via `prepare`) runs the type check, ESLint, Prettier on staged files, the build and gitleaks before each commit. ESLint covers `.astro`, `.ts` and `.mjs` (`@eslint/js` + `typescript-eslint` + `eslint-plugin-astro` recommended).

## Architecture

**Framework**: Astro 7 (static site generator) with TypeScript strict mode.

**Routing**: File-based. `src/pages/[name].astro` maps to `/{name}/`. All pages are pre-built to static HTML. `trailingSlash: "always"` — write internal links with a trailing slash (`/about/`). Old URLs redirect (`redirects` in `astro.config.mjs`): `/news/` → `/blog/`, `/contact/` → `/members/`, `/character/` → `/`. Contact is X DM only (no email anywhere); there is no character page (びしょげちゃん appears in the home hero and in the ABOUT `#character` section).

**Content Collections** (`src/contents/`): Markdown files loaded via Astro's glob loader with Zod schema validation.

- `blog/{slug}.md` — frontmatter: `title`, `description` (used for list excerpt + meta/OGP), `date` (`YYYY/MM/DD`, zero-padded, regex-validated). Pages: `/blog/` and `/blog/{slug}/`. Helpers in `src/utils/blog.ts` (`getSortedPosts`, `postUrl`, `toIsoDate` for `<time datetime>`, `toIsoDateTime` with `+09:00` for meta/JSON-LD).
- `works/{slug}.md` — frontmatter: `title`, `description`, `workNumber` (release order, 1 = oldest; give a new work the current max + 1; must be exactly 1..N with no duplicates or gaps — the schema enforces a positive integer, `getSortedWorks` fails the build otherwise), optional `play` (URL of the browser build, e.g. `/works/{slug}/play/` from a TyranoScript git submodule; shows a "ブラウザで遊ぶ" button); requires `src/assets/works/{slug}/keyvisual.{webp|png|jpg|jpeg|gif}`, loaded with `loadKeyVisual(slug)` (`src/utils/keyVisual.ts`). Helpers in `src/utils/works.ts` (`getSortedWorks` — newest `workNumber` first, same order on home and `/works/` — and `workUrl`).

Code blocks are highlighted by Shiki (`github-light`, set in `astro.config.mjs`) only when the fence names a language (` ```c `).

Assets for content go in `src/assets/blog/{slug}/` or `src/assets/works/{slug}/`.

**Layouts**:

- `src/layouts/Layout.astro` — HTML shell and the whole `<head>`: title, description, canonical (or `robots: noindex` instead, e.g. 404), icons, manifest, Open Graph (incl. image size/alt, `article:published_time`), X card (`twitter:card/site/image:alt` only; X falls back to the `og:` tags), JSON-LD (`jsonLd` prop), font preload. Imports Zen Maru Gothic (Fontsource, weight 500 only, with synthesized bold) and `global.css`.
- `src/layouts/PageLayout.astro` — standard page: `Header` + `PageTitle` + `<main class="page-main">` (centered, `--content-width`) + `Footer`. Props: `selected` (nav tab), `heading` (`{en, ja, as}` or `false`; defaults to the nav tab), plus all `Layout` props. `title` defaults to `{tab.jaText} | SITE_TITLE`. The home page: hero (intro text + びしょげちゃん with a small "Philia 公式イメージキャラクター / びしょげちゃん" caption; no slider, no speech bubble) → ABOUT → WORKS → BLOG → CONTACT (X DM).

The ABOUT page embeds `PlanningGuide` at `/about/#planning`. The vertical timeline groups work by phase and shows the summer and winter dates at the relevant milestones.

**Site constants**: `src/data/site.ts` (site title/description, `BRAND_COLORS` mirroring the CSS colors for places without CSS — OG images, `theme-color` — `OG_IMAGE_WIDTH/HEIGHT`, X account, default OG image). It has no imports so `scripts/*.mjs` can import it directly. `src/data/navigation.ts` (`NAV_TABS`, `NavSelection`) supplies the links for `SiteNavigation`. The footer uses the same logo and subtitle as the header, followed by copyright. Article pages share `ContentArticle` for the title, Markdown content, and return link. JSON-LD helpers: `src/utils/structuredData.ts`. OG images (1200×630 JPEG): work/blog pages get one generated at build time by `src/utils/ogImage.ts` (satori + sharp) via endpoints `src/pages/og/{works,blog}/[slug].jpg.ts` (fonts: CHI_SavannaG from the private-fonts submodule + `src/assets/fonts/JKG-L_3.ttf`, build-only so not in `public/`), overridable by `src/assets/{works|blog}/{slug}/ogp.*`; each registered standalone page uses its own first-view screenshot (`PAGE_OG_IMAGES` in `src/utils/pageOgImage.ts`, captured by `npm run ogp:pages`), used automatically by `Layout.astro` when `ogImage` is omitted; fallback `public/og-image.jpg` (`node scripts/generate-og-image.mjs`, from `src/assets/og-image-logo.webp`).

**Design / Styling** — "patchwork / jeans pocket", kept deliberately simple: cream base (`--color-base`), cocoa text and **two base pinks**: the border pink `--color-pink` (`#f6cadd`, for lines, stitches, and markers) and the text pink `--color-accent` (`#b2527a`, ≥4.5:1 on cream — English labels, dates, READ MORE, links). Buttons and clickable cards use the pale pink `--color-action-hover` for hover feedback. Don't fill large areas with pink (quotes, table heads, code): white background + pink lines instead; apricot appears only at the end of the shared header and footer gradient. No deep-pink text: emphasis (`Accent`) is cocoa text with a pink marker, body links (`main a:not([class])`, one rule in `global.css`, Markdown included) are text pink with a 2px border-pink underline, `LinkButton` and clickable cards share a white background that fades to pale pink on hover. The inside stitch is the global `.stitched` class (`--stitch-radius`, `--stitch-inset`), used by `Card`, the selected nav tab and the X account button; detail pages (blog/work) wrap the article in a `Card`. `Card` is a sewn-on fabric patch (`--patch-bg/edge`, one dashed stitch running all the way round inside the edge; no extra stitch lines); in-card dividers use `var(--patch-edge)`. Zen Maru Gothic for body text and CHI_SavannaG for English labels with `×××` (cross-stitch). Ornaments are limited to the card stitching; the header and footer share a gradient. Don't add more ornaments (patterns, tilts, tags). Borders are a uniform 2px with no offset/3D shadows; hover feedback is a color change, not a lift:

- UI primitives in `src/components/ui/`: `PageTitle`, `Section` (`en` + `title`), `Card` (defaults use `:where()` so a passed `class` can override) — no corner marks or `×` heading prefixes (they read like close buttons), `LinkButton` (external links open in a new tab), `XIcon` (X logo, `currentColor`, 1em), `PostDate` (blog date: shows `YYYY/MM/DD`, puts the ISO date in `datetime`; used on home, `/blog/` and articles). `src/components/ContactCta.astro` is the one contact block (X DM) used on home/about/members. Use `Accent` for inline emphasis. Prefer these over ad-hoc markup.
- Body text is **left-aligned**; center only headings, button rows, header/footer. Don't hard-wrap prose with `<br />`.
- `src/styles/global.css` — `@font-face` (CHI_SavannaG), CSS custom properties (`--color-*` incl. `--color-gradient-end` (apricot, gradient only), `--patch-*`, `--site-gradient`, `--font-base/display`, `--stitch`, `--content-width`, `--radius-card`), the shared `main a:not([class])`, `.stitched` and `.action-surface` (white → pale pink on hover) rules, `box-sizing`, `body` as a flex column so `Footer` (`margin-top: auto`) sits at the bottom, heading `text-wrap: balance` + `word-break: auto-phrase`, reduced-motion handling. Use the variables instead of hard-coded values.
- `src/styles/markdown.css` — styles for rendered Markdown under `.markdown` (scoped styles do not reach `<Content />` output). Used by blog posts and work pages.
- Component styles are scoped `<style>`; avoid `<style is:global>`. Breakpoint: write `@media (max-width: 767.98px)` for mobile and `(min-width: 768px)` for desktop (no `screen and`, no range syntax).
- Whitespace: a component whose template is `<span>…</span>` followed by `<style>` emits a trailing space; put `<style>` first (see `Accent.astro`).
- Images: `image.layout: "constrained"` is set globally (srcset for Markdown images too). Give `<Image>` explicit `widths`/`sizes` (or `height`) — source images can be huge (key visual is 7179×10114).

**Dependency updates** (details in `.github/WORKFLOW.md`; keep it in sync): Renovate (`renovate.json`) auto-merges npm and GitHub Actions updates on Saturdays, 7 days after release, once CI passes; `.github/workflows/flake-update.yml` updates `flake.lock` weekly through a PR it merges itself after the `check` job passes. npm versions are pinned exactly and actions are pinned to commit SHAs with a version comment. TypeScript stays on 6 (`astro check` does not support 7).

**Deployment**: GitHub Actions builds a Docker image (`release/Dockerfile`, multi-stage: `node:24-slim` builder → `nginx:stable-alpine`; Node major is pinned to 24 in `.node-version`, CI, the Dockerfile, `flake.nix` and `engines`, so bump them together), pushes to GHCR, and deploys to a Sakura Internet VPS via Portainer on push to master. Nginx (`nginx/default.conf`) sits behind Traefik (TLS): `absolute_redirect off` keeps redirects on https, gzip is on, `/_astro/` is cached as immutable, and dotfiles return 404. `public/` is copied to `dist/` as-is, so the `pruneDist` integration (`src/integrations/pruneDist.ts`) deletes submodule junk (`.git`, `.github`, `.DS_Store`) and everything in `private-fonts/` except the font the site uses (it is a paid font — never publish the rest). `.dockerignore` keeps `node_modules`/`dist`/`.git` out of the build context.

## Prettier Config

Print width 120, 2-space indent, double quotes, trailing commas (ES5), LF line endings. The `prettier-plugin-astro` handles `.astro` files.

## UI checks

`agent-browser` is provided by the Nix dev shell (`nix develop`). Set `AGENT_BROWSER_EXECUTABLE_PATH` to a local Chrome if its bundled browser is missing, run `npm run build && npx astro preview`, then check pages at 1366px / 390px / 320px for horizontal overflow and layout breaks.
