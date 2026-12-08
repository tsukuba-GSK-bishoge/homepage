// 作品ページ・ブログ記事の OGP 画像 (1200x630) をビルド時に生成する。
//
// - `src/assets/{works|blog}/{slug}/ogp.{png|jpg|jpeg|webp}` があれば、それを 1200x630 に切り抜いて使う
// - なければ、サイトのデザイン (ヘッダーのグラデーション・CHI_SavannaG・JK Gothic) でタイトル入りの画像を自動生成する
//
// 画像は src/pages/og/ 以下のエンドポイントから /og/{works|blog}/{slug}.jpg として出力される。
import fs from "node:fs";
import path from "node:path";
import satori from "satori";
import sharp, { type Sharp } from "sharp";
import {
  BRAND_COLORS as COLORS,
  BRAND_NAME,
  OG_IMAGE_HEIGHT as OG_HEIGHT,
  OG_IMAGE_WIDTH as OG_WIDTH,
  SITE_SHORT_NAME,
  SITE_TITLE,
  type OgImage,
} from "../data/site";
import { keyVisualPath } from "./keyVisual";

type OgCollection = "works" | "blog";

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

function loadFonts() {
  const fonts: { name: string; data: Buffer; weight: 400; style: "normal" }[] = [];
  const add = (name: string, file: string) => {
    const fullPath = path.join(ROOT, file);
    // CHI_SavannaG は非公開のサブモジュールにあるため、取得できない環境では JK Gothic だけで描画する
    if (fs.existsSync(fullPath)) fonts.push({ name, data: fs.readFileSync(fullPath), weight: 400, style: "normal" });
  };
  add("CHI_SavannaG", "public/private-fonts/fonts/CHI_SavannaG-R.otf");
  add("JK Gothic", "src/assets/fonts/JKG-L_3.ttf");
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
      h("span", { color: COLORS.pink, fontSize: 26 }, "×××"),
      h("span", { color: COLORS.text }, text),
      h("span", { color: COLORS.pink, fontSize: 26 }, "×××"),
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
      borderTop: `2px dashed ${COLORS.pink}`,
      fontFamily: "JK Gothic",
      fontSize: 22,
      color: COLORS.muted,
    },
    [
      h("span", { whiteSpace: "nowrap" }, compact ? SITE_SHORT_NAME : SITE_TITLE),
      h(
        "span",
        { fontFamily: DISPLAY_FONT, fontSize: 28, color: COLORS.text, letterSpacing: 3, whiteSpace: "nowrap" },
        `-${BRAND_NAME}-`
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
      backgroundImage: `linear-gradient(to right, ${COLORS.pink}, ${COLORS.gradientEnd})`,
    },
    children
  );
}

const card = (children: unknown) =>
  h(
    "div",
    {
      display: "flex",
      // satori では flexGrow だけだと子要素の幅で枠からはみ出すことがあるため、サイズを明示する
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      backgroundColor: COLORS.card,
      borderRadius: 32,
      border: `${CARD_BORDER}px solid ${COLORS.pink}`,
      overflow: "hidden",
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

const toJpeg = (image: Sharp) => image.jpeg({ quality: 90, mozjpeg: true }).toBuffer();

async function render(node: Node): Promise<Buffer> {
  fontsCache ??= loadFonts();
  const svg = await satori(node as Parameters<typeof satori>[0], {
    width: OG_WIDTH,
    height: OG_HEIGHT,
    fonts: fontsCache,
  });
  return toJpeg(sharp(Buffer.from(svg)));
}

async function fromCustom(file: string): Promise<Buffer> {
  return toJpeg(sharp(file).resize(OG_WIDTH, OG_HEIGHT, { fit: "cover" }));
}

/** 作品ページの OGP 画像: 左にキービジュアル、右にタイトル */
export async function renderWorkOgImage(slug: string, title: string): Promise<Buffer> {
  const custom = findCustomOgImage("works", slug);
  if (custom) return fromCustom(custom);

  const IMAGE_WIDTH = 360;
  const IMAGE_HEIGHT = CARD_HEIGHT - CARD_BORDER * 2;
  const image = await sharp(path.join(ROOT, keyVisualPath(slug)))
    // 縦長・横長どちらのキービジュアルでも、人物など目立つ部分が残るように切り抜く
    .resize(IMAGE_WIDTH, IMAGE_HEIGHT, { fit: "cover", position: sharp.strategy.attention })
    .jpeg({ quality: 85 })
    .toBuffer();

  return render(
    frame(
      card([
        h("img", { width: IMAGE_WIDTH, height: IMAGE_HEIGHT, objectFit: "cover" }, undefined, {
          src: `data:image/jpeg;base64,${image.toString("base64")}`,
          width: IMAGE_WIDTH,
          height: IMAGE_HEIGHT,
        }),
        // 画像の横で幅が狭いため、フッターは短いサイト名にする
        textColumn({ label: "WORKS", title, compact: true }),
      ])
    )
  );
}

/** ブログ記事の OGP 画像: 日付とタイトル */
export async function renderBlogOgImage(slug: string, title: string, date: string): Promise<Buffer> {
  const custom = findCustomOgImage("blog", slug);
  if (custom) return fromCustom(custom);

  return render(frame(card(textColumn({ label: "BLOG", title, sub: date }))));
}
