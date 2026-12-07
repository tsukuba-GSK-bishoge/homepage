// 作品ページ・ブログ記事の OGP 画像 (1200x630) をビルド時に生成する。
//
// - `src/assets/{works|blog}/{slug}/ogp.{png|jpg|jpeg|webp}` があれば、それを 1200x630 に切り抜いて使う
// - なければ、サイトのデザイン (ヘッダーのグラデーション・CHI_SavannaG・JK Gothic) でタイトル入りの画像を自動生成する
//
// 画像は src/pages/og/ 以下のエンドポイントから /og/{works|blog}/{slug}.jpg として出力される。
import fs from "node:fs";
import path from "node:path";
import satori from "satori";
import sharp from "sharp";
import type { OgImage } from "../layouts/Layout.astro";
import { SITE_SHORT_NAME, SITE_TITLE } from "../data/site";

export const OG_WIDTH = 1200;
export const OG_HEIGHT = 630;

export type OgCollection = "works" | "blog";

const ROOT = process.cwd();
const CUSTOM_EXTENSIONS = ["png", "jpg", "jpeg", "webp"];

/** <head> に渡す OGP 画像の情報 */
export function ogImageFor(collection: OgCollection, slug: string, alt: string): OgImage {
  return { src: `/og/${collection}/${slug}.jpg`, width: OG_WIDTH, height: OG_HEIGHT, type: "image/jpeg", alt };
}

/** 手動で用意された OGP 画像 (src/assets/{collection}/{slug}/ogp.*) のパス */
function findCustomOgImage(collection: OgCollection, slug: string): string | undefined {
  return CUSTOM_EXTENSIONS.map((ext) => path.join(ROOT, "src/assets", collection, slug, `ogp.${ext}`)).find((file) =>
    fs.existsSync(file)
  );
}

function findKeyVisual(slug: string): string | undefined {
  const dir = path.join(ROOT, "src/assets/works", slug);
  if (!fs.existsSync(dir)) return undefined;
  const file = fs.readdirSync(dir).find((name) => /^keyvisual\.(jpe?g|png|gif|webp)$/.test(name));
  return file && path.join(dir, file);
}

function loadFonts() {
  const fonts: { name: string; data: Buffer; weight: 400; style: "normal" }[] = [];
  const add = (name: string, file: string) => {
    const fullPath = path.join(ROOT, file);
    // CHI_SavannaG は非公開のサブモジュールにあるため、取得できない環境では JK Gothic だけで描画する
    if (fs.existsSync(fullPath)) fonts.push({ name, data: fs.readFileSync(fullPath), weight: 400, style: "normal" });
  };
  add("CHI_SavannaG", "public/private-fonts/fonts/CHI_SavannaG-R.otf");
  add("JK Gothic", "public/fonts/JKG-L_3.ttf");
  return fonts;
}

let fontsCache: ReturnType<typeof loadFonts> | undefined;

// satori は React 要素と同じ形のオブジェクトを受け取る。JSX を使わずに書くための小さなヘルパー
type Node = { type: string; props: Record<string, unknown> };
const h = (
  type: string,
  style: Record<string, unknown>,
  children?: unknown,
  extra: Record<string, unknown> = {}
): Node => ({
  type,
  props: { style, children, ...extra },
});

const FRAME_PADDING = 40;
const CARD_BORDER = 2;
const CARD_WIDTH = OG_WIDTH - FRAME_PADDING * 2;
const CARD_HEIGHT = OG_HEIGHT - FRAME_PADDING * 2;

const COLORS = { text: "#4a3433", muted: "#85696a", accent: "#85696a", theme: "#f6cadd", stitch: "#f6cadd" };
const DISPLAY_FONT = "CHI_SavannaG, JK Gothic";

/** タイトルの長さに応じて文字サイズを決める */
function titleSize(title: string): number {
  if (title.length <= 12) return 68;
  if (title.length <= 24) return 56;
  if (title.length <= 40) return 46;
  return 38;
}

function label(text: string): Node {
  return h(
    "div",
    { display: "flex", alignItems: "center", gap: 18, fontFamily: DISPLAY_FONT, fontSize: 34, letterSpacing: 6 },
    [
      h("span", { color: COLORS.theme, fontSize: 26 }, "×××"),
      h("span", { color: COLORS.text }, text),
      h("span", { color: COLORS.theme, fontSize: 26 }, "×××"),
    ]
  );
}

/** compact: 画像の横に置くなど幅が狭いときは短いサイト名にする */
function footer(compact = false): Node {
  return h(
    "div",
    {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      paddingTop: 22,
      borderTop: `2px dashed ${COLORS.stitch}`,
      fontFamily: "JK Gothic",
      fontSize: 22,
      color: COLORS.muted,
    },
    [
      h("span", { whiteSpace: "nowrap" }, compact ? SITE_SHORT_NAME : SITE_TITLE),
      h(
        "span",
        { fontFamily: DISPLAY_FONT, fontSize: 28, color: COLORS.text, letterSpacing: 3, whiteSpace: "nowrap" },
        "-Philia-"
      ),
    ]
  );
}

function frame(children: Node): Node {
  return h(
    "div",
    {
      display: "flex",
      width: OG_WIDTH,
      height: OG_HEIGHT,
      padding: FRAME_PADDING,
      backgroundImage: "linear-gradient(to right, #f6cadd, #ffdcca)",
    },
    children
  );
}

const card = (style: Record<string, unknown>, children: unknown) =>
  h(
    "div",
    {
      display: "flex",
      // satori では flexGrow だけだと子要素の幅で枠からはみ出すことがあるため、サイズを明示する
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      backgroundColor: "#ffffff",
      borderRadius: 32,
      border: `${CARD_BORDER}px solid #f6cadd`,
      overflow: "hidden",
      ...style,
    },
    children
  );

function textColumn(params: { label: string; title: string; sub?: string; compact?: boolean }): Node {
  return h(
    "div",
    { display: "flex", flexDirection: "column", flexGrow: 1, flexBasis: 0, minWidth: 0, padding: "48px 56px 40px" },
    [
      label(params.label),
      h(
        "div",
        { display: "flex", flexDirection: "column", justifyContent: "center", flexGrow: 1, gap: 18 },
        [
          params.sub
            ? h(
                "div",
                { display: "flex", fontFamily: DISPLAY_FONT, fontSize: 30, letterSpacing: 3, color: COLORS.accent },
                params.sub
              )
            : null,
          h(
            "div",
            {
              display: "flex",
              fontFamily: "JK Gothic",
              fontSize: titleSize(params.title),
              lineHeight: 1.35,
              color: COLORS.text,
            },
            params.title
          ),
        ].filter(Boolean)
      ),
      footer(params.compact),
    ]
  );
}

async function render(node: Node): Promise<Buffer> {
  fontsCache ??= loadFonts();
  const svg = await satori(node as Parameters<typeof satori>[0], {
    width: OG_WIDTH,
    height: OG_HEIGHT,
    fonts: fontsCache,
  });
  return sharp(Buffer.from(svg)).jpeg({ quality: 90, mozjpeg: true }).toBuffer();
}

async function fromCustom(file: string): Promise<Buffer> {
  return sharp(file).resize(OG_WIDTH, OG_HEIGHT, { fit: "cover" }).jpeg({ quality: 90, mozjpeg: true }).toBuffer();
}

/** 作品ページの OGP 画像: 左にキービジュアル、右にタイトル */
export async function renderWorkOgImage(slug: string, title: string): Promise<Buffer> {
  const custom = findCustomOgImage("works", slug);
  if (custom) return fromCustom(custom);

  const IMAGE_WIDTH = 360;
  const IMAGE_HEIGHT = CARD_HEIGHT - CARD_BORDER * 2;
  const keyVisual = findKeyVisual(slug);
  const image = keyVisual
    ? await sharp(keyVisual)
        // 縦長・横長どちらのキービジュアルでも、人物など目立つ部分が残るように切り抜く
        .resize(IMAGE_WIDTH, IMAGE_HEIGHT, { fit: "cover", position: sharp.strategy.attention })
        .jpeg({ quality: 85 })
        .toBuffer()
    : undefined;

  return render(
    frame(
      card(
        {},
        [
          image
            ? h("img", { width: IMAGE_WIDTH, height: IMAGE_HEIGHT, objectFit: "cover" }, undefined, {
                src: `data:image/jpeg;base64,${image.toString("base64")}`,
                width: IMAGE_WIDTH,
                height: IMAGE_HEIGHT,
              })
            : null,
          textColumn({ label: "WORKS", title, compact: Boolean(image) }),
        ].filter(Boolean)
      )
    )
  );
}

/** ブログ記事の OGP 画像: 日付とタイトル */
export async function renderBlogOgImage(slug: string, title: string, date: string): Promise<Buffer> {
  const custom = findCustomOgImage("blog", slug);
  if (custom) return fromCustom(custom);

  return render(frame(card({}, textColumn({ label: "BLOG", title, sub: date }))));
}
