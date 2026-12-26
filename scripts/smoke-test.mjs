// 本番と同じ nginx のコンテナに対して、各 URL の応答を確認する (起動の仕方は README.md)。
// 別の場所で動いているサイトを試すときは、引数に URL を渡す。
import { setTimeout as sleep } from "node:timers/promises";

const ORIGIN = process.argv[2] ?? "http://localhost:8080";
const START_TIMEOUT_MS = 30_000;
const REQUEST_TIMEOUT_MS = 10_000;

const request = (path) =>
  fetch(new URL(path, ORIGIN), { redirect: "manual", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });

async function waitForServer() {
  const deadline = Date.now() + START_TIMEOUT_MS;
  while (Date.now() < deadline) {
    try {
      await request("/");
      return;
    } catch {
      await sleep(500);
    }
  }
  throw new Error(`${ORIGIN} に接続できません`);
}

let failures = 0;

/** 応答を確認し、本文を返す */
async function check(path, { status = 200, type = "", text = "", headers = {} } = {}) {
  const response = await request(path);
  const body = await response.text();
  const contentType = response.headers.get("content-type") ?? "";
  const problems = [
    response.status !== status && `ステータスが ${status} ではない`,
    !contentType.includes(type) && `Content-Type が ${type} ではない`,
    !body.includes(text) && `「${text}」が含まれない`,
    body.length === 0 && "本文が空",
    ...Object.entries(headers).map(
      ([name, value]) =>
        !response.headers.get(name)?.includes(value) && `${name} が ${value} ではない (${response.headers.get(name)})`
    ),
  ].filter(Boolean);
  if (problems.length > 0) failures++;
  console.log(`${problems.length > 0 ? "FAIL" : "OK  "} ${path} -> ${response.status} ${problems.join("、")}`);
  return body;
}

await waitForServer();

// サイトマップに載っているすべてのページ
await check("/sitemap-index.xml", { type: "xml", text: "<sitemapindex" });
const sitemap = await check("/sitemap-0.xml", { type: "xml", text: "<urlset" });
const pages = Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g), ([, url]) => new URL(url).pathname);
if (!["/", "/about/", "/works/", "/blog/", "/members/"].every((page) => pages.includes(page))) {
  failures++;
  console.log("FAIL サイトマップに主要なページが載っていない");
}
const assets = new Set();
for (const page of pages) {
  const html = await check(page, { type: "text/html", text: "</html>" });
  // ページが読み込む CSS・JavaScript・画像
  for (const [asset] of html.matchAll(/\/_astro\/[^"'\s,)&]+/g)) assets.add(asset);
}
if (assets.size === 0) {
  failures++;
  console.log("FAIL ページから /_astro/ のファイルが読み込まれていない");
}
for (const asset of assets) await check(asset, { headers: { "cache-control": "immutable" } });

// 固定の URL で参照されるファイル
await check("/robots.txt", { type: "text/plain", text: "Sitemap:" });
await check("/manifest.json", { type: "application/json" });
await check("/og-image.jpg", { type: "image/jpeg" });

// 旧 URL の転送と、nginx の設定 (nginx/default.conf)
await check("/news/", { type: "text/html", text: "/blog/" });
await check("/about", { status: 301, headers: { location: "/about/" } });
await check("/smoke-test-not-found/", { status: 404, type: "text/html", text: "</html>" });
await check("/.git/config", { status: 404 });

console.log(failures > 0 ? `${failures} 件失敗しました` : "すべて成功しました");
process.exitCode = failures > 0 ? 1 : 0;
