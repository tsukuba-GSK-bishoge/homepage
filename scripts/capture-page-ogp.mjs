import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { preview } from "astro";
import sharp from "sharp";
import { PAGE_OG_IMAGES, PAGE_OG_WIDTH as WIDTH, PAGE_OG_HEIGHT as HEIGHT } from "../src/utils/pageOgImage.ts";

const SCALE = 2;
const root = fileURLToPath(new URL("..", import.meta.url));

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

async function findChromeTarget(profileDir) {
  const portFile = path.join(profileDir, "DevToolsActivePort");
  for (let attempt = 0; attempt < 100; attempt++) {
    if (existsSync(portFile)) {
      const [port] = readFileSync(portFile, "utf8").split("\n");
      const response = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await response.json();
      const page = targets.find((target) => target.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    }
    await sleep(100);
  }
  throw new Error("Chrome の撮影用タブに接続できませんでした。");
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

const chromePath = findChrome();
const profileDir = mkdtempSync(path.join(tmpdir(), "capture-page-ogp-"));
let server;
let chrome;
let cdp;

try {
  server = await preview({ root, server: { host: "127.0.0.1", port: 0 }, logLevel: "error" });
  chrome = spawn(
    chromePath,
    [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      "--remote-debugging-port=0",
      `--user-data-dir=${profileDir}`,
      "about:blank",
    ],
    { stdio: "ignore" }
  );
  cdp = await connect(await findChromeTarget(profileDir));
  await cdp.send("Page.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: WIDTH,
    height: HEIGHT,
    deviceScaleFactor: SCALE,
    mobile: false,
  });
  // アニメーションによる撮影タイミングのぶれを防ぐ
  await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

  for (const [route, image] of Object.entries(PAGE_OG_IMAGES)) {
    const previewPath = route === "/404/" ? "/404.html" : route;
    const url = `http://127.0.0.1:${server.port}${previewPath}`;
    const { errorText } = await cdp.send("Page.navigate", { url });
    if (errorText) throw new Error(`${route}: ${errorText}`);

    const deadline = Date.now() + 10000;
    while (true) {
      const { result } = await cdp.send("Runtime.evaluate", {
        expression: `location.href === ${JSON.stringify(url)} && document.readyState === "complete"`,
        returnByValue: true,
      });
      if (result.value) break;
      if (Date.now() >= deadline) throw new Error(`${route} の読み込みが完了しませんでした。`);
      await sleep(100);
    }

    const { exceptionDetails } = await cdp.send("Runtime.evaluate", {
      expression: `Promise.all([document.fonts.ready, ...Array.from(document.images)
        .filter((image) => image.getBoundingClientRect().top < innerHeight)
        .map((image) => { image.loading = "eager"; return image.decode(); })])`,
      awaitPromise: true,
    });
    if (exceptionDetails) throw new Error(`${route} の画像を読み込めませんでした。`);

    const outputFile = path.join(root, "public", image);
    mkdirSync(path.dirname(outputFile), { recursive: true });
    const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
    await sharp(Buffer.from(data, "base64"))
      .resize(WIDTH, HEIGHT)
      .jpeg({ quality: 88, mozjpeg: true })
      .toFile(outputFile);
    console.log(`${route} → ${path.relative(root, outputFile)}`);
  }
} finally {
  cdp?.close();
  chrome?.kill();
  await server?.stop();
  await sleep(300);
  rmSync(profileDir, { recursive: true, force: true });
}
