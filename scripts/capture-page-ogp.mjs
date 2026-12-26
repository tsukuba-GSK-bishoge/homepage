import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rename, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { preview } from "astro";
import sharp from "sharp";
import { OG_IMAGE_WIDTH as WIDTH, OG_IMAGE_HEIGHT as HEIGHT } from "../src/data/site.ts";
import { PAGE_OG_IMAGES } from "../src/utils/pageOgImage.ts";

const SCALE = 2;
const TIMEOUT_MS = 10_000;
const root = fileURLToPath(new URL("..", import.meta.url));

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
    (candidate) => spawnSync(candidate, ["--version"], { stdio: "ignore", timeout: 3000 }).status === 0
  );
  if (!found) throw new Error("Chrome が見つかりません。環境変数 CHROME_PATH で実行ファイルを指定してください。");
  return found;
}

async function waitFor(probe, message) {
  const deadline = Date.now() + TIMEOUT_MS;
  do {
    const value = await probe();
    if (value) return value;
    await sleep(100);
  } while (Date.now() < deadline);
  throw new Error(message);
}

function findChromeTarget(profileDir) {
  const portFile = path.join(profileDir, "DevToolsActivePort");
  return waitFor(async () => {
    try {
      const [port] = (await readFile(portFile, "utf8")).split("\n");
      const response = await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(750) });
      if (!response.ok) return;
      const targets = await response.json();
      return targets.find((target) => target.type === "page")?.webSocketDebuggerUrl;
    } catch {
      // ポートのファイルが作られてから Chrome が接続を受け付けるまで、少し時間がかかることがある
      return undefined;
    }
  }, "Chrome の撮影用タブに接続できませんでした。");
}

async function connect(url) {
  const socket = new WebSocket(url);
  try {
    await once(socket, "open", { signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (error) {
    socket.close();
    throw new Error("Chrome との接続を開始できませんでした。", { cause: error });
  }

  let id = 0;
  const pending = new Map();

  socket.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    // 応答待ちの id と一致するものだけを処理する (イベントの通知などには id がない)
    const finish = pending.get(message.id);
    if (typeof finish === "function") finish(message);
  });
  socket.addEventListener("close", () => {
    for (const finish of pending.values()) {
      finish({ error: { message: "Chrome との接続が切れました。" } });
    }
  });

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      if (socket.readyState !== WebSocket.OPEN) {
        reject(new Error("Chrome との接続が切れました。"));
        return;
      }

      const messageId = ++id;
      const timer = setTimeout(() => {
        pending.delete(messageId);
        reject(new Error(`${method} がタイムアウトしました。`));
      }, TIMEOUT_MS);

      pending.set(messageId, (message) => {
        clearTimeout(timer);
        pending.delete(messageId);
        if (message.error) reject(new Error(message.error.message));
        else resolve(message.result);
      });
      socket.send(JSON.stringify({ id: messageId, method, params }));
    });

  return { send, close: () => socket.close() };
}

async function capturePage(cdp, url, output) {
  const { errorText } = await cdp.send("Page.navigate", { url });
  if (errorText) throw new Error(`${url}: ${errorText}`);

  await waitFor(async () => {
    const { result } = await cdp.send("Runtime.evaluate", {
      expression: `location.href === ${JSON.stringify(url)} && document.readyState === "complete"`,
      returnByValue: true,
    });
    return result.value;
  }, `${url} の読み込みが完了しませんでした。`);

  const { exceptionDetails } = await cdp.send("Runtime.evaluate", {
    expression: `Promise.all([document.fonts.ready, ...Array.from(document.images)
      .filter((image) => image.getBoundingClientRect().top < innerHeight)
      .map((image) => { image.loading = "eager"; return image.decode(); })])`,
    awaitPromise: true,
  });
  if (exceptionDetails) throw new Error(`${url} の画像を読み込めませんでした。`);

  const { data } = await cdp.send("Page.captureScreenshot", { format: "png" });
  await sharp(Buffer.from(data, "base64")).resize(WIDTH, HEIGHT).jpeg({ quality: 88, mozjpeg: true }).toFile(output);
}

if (!existsSync(path.join(root, "dist", "index.html"))) {
  throw new Error("dist がありません。先に npm run build を実行してください。");
}

const chromePath = findChrome();
const profileDir = await mkdtemp(path.join(tmpdir(), "capture-page-ogp-"));
let stagingDir;
let server;
let chrome;
let cdp;

try {
  stagingDir = await mkdtemp(path.join(root, ".page-ogp-"));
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
  await once(chrome, "spawn");

  cdp = await connect(await findChromeTarget(profileDir));
  await cdp.send("Page.enable");
  await cdp.send("Emulation.setDeviceMetricsOverride", {
    width: WIDTH,
    height: HEIGHT,
    deviceScaleFactor: SCALE,
    mobile: false,
  });
  await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });

  for (const [route, image] of Object.entries(PAGE_OG_IMAGES)) {
    const stagedFile = path.join(stagingDir, image);
    await mkdir(path.dirname(stagedFile), { recursive: true });
    await capturePage(cdp, `http://127.0.0.1:${server.port}${route}`, stagedFile);
  }

  // 1 ページでも撮影に失敗したら、以前の画像を残す (全ページ撮れてから差し替える)
  for (const [route, image] of Object.entries(PAGE_OG_IMAGES)) {
    const outputFile = path.join(root, "public", image);
    await mkdir(path.dirname(outputFile), { recursive: true });
    await rename(path.join(stagingDir, image), outputFile);
    console.log(`${route} → ${path.relative(root, outputFile)}`);
  }
} finally {
  cdp?.close();
  try {
    if (chrome?.pid && chrome.exitCode === null && chrome.signalCode === null) {
      const exited = once(chrome, "exit", { signal: AbortSignal.timeout(3000) }).catch(() => chrome.kill("SIGKILL"));
      chrome.kill();
      await exited;
    }
    await server?.stop();
  } finally {
    const cleanup = { recursive: true, force: true, maxRetries: 3, retryDelay: 100 };
    await Promise.all([rm(profileDir, cleanup), stagingDir && rm(stagingDir, cleanup)]);
  }
}
