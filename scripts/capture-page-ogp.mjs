// 作品ページ・ブログ記事以外のページ (トップ・ABOUT など) の OGP 画像として、
// ファーストビュー (1200x630) のスクリーンショットを撮って public/og/pages/ に保存するスクリプト。
//
// 使い方:
//   npm run build        # 最新の状態をビルドしておく
//   npm run ogp:pages    # dist をプレビューサーバーで配信し、各ページを撮影する
//
// Chrome (または Chromium) が必要です。見つからない場合は環境変数 CHROME_PATH で実行ファイルを指定してください。
// デザインやページの内容を変えたら撮り直し、public/og/pages/ をコミットしてください。
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { NAV_TABS } from "../src/data/navigation.ts";
import { PAGE_OG_DIR, pageOgKey } from "../src/utils/pageOgKey.ts";

const WIDTH = 1200;
const HEIGHT = 630;
/** 高解像度で撮ってから縮小し、文字をくっきりさせる */
const SCALE = 2;
const PORT = 4399;

const root = fileURLToPath(new URL("..", import.meta.url));
const outputDir = path.join(root, "public", PAGE_OG_DIR);
// ナビゲーションにあるページ (作品・ブログの個別ページは src/utils/ogImage.ts で生成するので対象外)
const pages = NAV_TABS.map((tab) => tab.url);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    "google-chrome",
    "google-chrome-stable",
    "chromium",
    "chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  ].filter(Boolean);
  const found = candidates.find(
    (candidate) => existsSync(candidate) || spawnSync(candidate, ["--version"], { stdio: "ignore" }).status === 0
  );
  if (!found) throw new Error("Chrome が見つかりません。環境変数 CHROME_PATH で実行ファイルを指定してください。");
  return found;
}

async function waitFor(url, label) {
  for (let i = 0; i < 100; i++) {
    try {
      return await (await fetch(url)).json().catch(() => true);
    } catch {
      await sleep(200);
    }
  }
  throw new Error(`${label} に接続できませんでした: ${url}`);
}

/** Chrome DevTools Protocol の最小限のクライアント */
async function connect(webSocketDebuggerUrl) {
  const ws = new WebSocket(webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  let id = 0;
  const pending = new Map();
  ws.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message);
      pending.delete(message.id);
    }
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const messageId = ++id;
      pending.set(messageId, (message) =>
        message.error ? reject(new Error(message.error.message)) : resolve(message.result)
      );
      ws.send(JSON.stringify({ id: messageId, method, params }));
    });
  return { send, close: () => ws.close() };
}

if (!existsSync(path.join(root, "dist", "index.html"))) {
  console.error("dist がありません。先に npm run build を実行してください。");
  process.exit(1);
}

const preview = spawn(path.join(root, "node_modules", ".bin", "astro"), ["preview", "--port", String(PORT)], {
  cwd: root,
  stdio: "ignore",
});
const profileDir = mkdtempSync(path.join(tmpdir(), "capture-page-ogp-"));
const chrome = spawn(
  findChrome(),
  [
    "--headless=new",
    "--disable-gpu",
    "--hide-scrollbars",
    "--remote-debugging-port=9339",
    `--user-data-dir=${profileDir}`,
    "about:blank",
  ],
  { stdio: "ignore" }
);

try {
  await waitFor(`http://localhost:${PORT}/`, "プレビューサーバー");
  const targets = await waitFor("http://127.0.0.1:9339/json/list", "Chrome");
  const cdp = await connect(targets.find((target) => target.type === "page").webSocketDebuggerUrl);
  await cdp.send("Page.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: WIDTH,
    height: HEIGHT,
    deviceScaleFactor: SCALE,
    mobile: false,
  });
  // アニメーションによる撮影タイミングのぶれを防ぐ (スライダーの自動再生なども止まる)
  await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

  mkdirSync(outputDir, { recursive: true });
  for (const page of pages) {
    await cdp.send("Page.navigate", { url: `http://localhost:${PORT}${page}` });
    await sleep(1500);
    await cdp.send("Runtime.evaluate", { expression: "document.fonts.ready", awaitPromise: true });
    await sleep(500);
    const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
    const file = path.join(outputDir, `${pageOgKey(page)}.jpg`);
    await sharp(Buffer.from(data, "base64")).resize(WIDTH, HEIGHT).jpeg({ quality: 88, mozjpeg: true }).toFile(file);
    console.log(`${page} → ${path.relative(root, file)}`);
  }
  cdp.close();
} finally {
  chrome.kill();
  preview.kill();
  await sleep(300);
  rmSync(profileDir, { recursive: true, force: true });
}
