/** Checks the built site over HTTP. Run `pnpm build` first. */
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import net from "node:net";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const SITE = "https://nepali-pkg.date";
let server;
let base;

const get = (path, options) => fetch(base + path, { redirect: "manual", ...options });
const text = async (path, options) => (await get(path, options)).text();
const attr = (html, pattern) => html.match(pattern)?.[1]?.replaceAll("&amp;", "&");
const nepalDate = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kathmandu" });

before(async () => {
  assert.ok(fs.existsSync(`${root}/.next/BUILD_ID`), "No production build found: run pnpm build first");
  const port = await new Promise((resolve) => {
    const probe = net.createServer().listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
  base = `http://127.0.0.1:${port}`;
  // A server far west of Nepal catches code that uses the server's own date.
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], {
    cwd: root,
    env: { ...process.env, TZ: "America/Los_Angeles" },
    stdio: "ignore",
  });
  for (let i = 0; i < 100; i++) {
    try {
      await get("/robots.txt");
      return;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
  throw new Error("The server did not start");
});

after(() => server?.kill());

for (const path of ["/", "/converter", "/calendar"]) {
  test(`${path} is rendered with today's date in Nepal`, async () => {
    // Read the date before and after, in case midnight passes in between.
    const days = [nepalDate()];
    const html = await text(path);
    days.push(nepalDate());
    assert.ok(days.some((day) => html.replace(/<script.*?<\/script>/gs, "").includes(day)), `no ${days[0]} in the HTML`);
  });

  test(`${path} shows its questions and answers`, async () => {
    const html = await text(path);
    const faq = JSON.parse(attr(html, /<script id="[^"]*faq-schema"[^>]*>(.*?)<\/script>/s));
    assert.equal(html.match(/<details/g).length, faq.mainEntity.length);
  });
}

for (const path of ["/", "/converter", "/calendar", "/docs/installation", "/docs/nodejs/date-converter/ad-to-bs"]) {
  test(`${path} has clean metadata and a real social image`, async () => {
    const html = await text(path);
    assert.equal(attr(html, /<link rel="canonical" href="([^"]+)"/).replace(/\/$/, ""), (SITE + path).replace(/\/$/, ""));
    assert.ok(attr(html, /<title>([^<]+)<\/title>/).length <= 65, "title is too long");
    assert.ok(attr(html, /<meta name="description" content="([^"]+)"/).length <= 160 || !path.startsWith("/docs"));
    assert.doesNotMatch(html, /name="(keywords|revisit-after|rating|applicable-device)"/);
    assert.doesNotMatch(html, /SearchAction/);

    const image = attr(html, /<meta property="og:image" content="([^"]+)"/);
    assert.ok(image.startsWith(`${SITE}/og/`), image);
    const res = await get(new URL(image).pathname);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("content-type"), "image/png");
    const png = Buffer.from(await res.arrayBuffer());
    assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [1200, 630]);
    assert.ok(png.length < 200_000, `image is ${png.length} bytes`);
  });
}

test("unknown social images are 404", async () => {
  for (const path of ["/og/nope.png", "/og/docs/nope.png", "/og/home", "/og/constructor.png"]) {
    assert.equal((await get(path)).status, 404, path);
  }
});

test("no page or AI file advertises methods that do not exist", async () => {
  const wrong = /fromBS\(|fromAD\(|from_ad\(|(?<!BS)toAD\(|to_ad\(|getFiscalYear\(|get_fiscal_year\(|to_english_date\(|toEnglishDate\(|sandip\/nepali-date-library/;
  const markdown = { headers: { accept: "text/markdown" } };
  for (const [path, options] of [["/"], ["/llms.txt"], ["/llms-full.txt"], ["/docs/examples"], ["/converter", markdown]]) {
    const res = await get(path, options);
    assert.equal(res.status, 200, path);
    assert.doesNotMatch((await res.text()).replace(/<[^>]+>/g, ""), wrong, path);
  }
});

test("/docs redirects permanently, and breadcrumbs skip the redirect", async () => {
  const res = await get("/docs");
  assert.equal(res.status, 308);
  assert.equal(res.headers.get("location"), "/docs/origination");
  const crumbs = JSON.parse(attr(await text("/docs/installation"), /<script id="docs-breadcrumb-schema"[^>]*>(.*?)<\/script>/s));
  for (const { item } of crumbs.itemListElement) assert.equal((await get(new URL(item).pathname)).status, 200, item);
});

test("each page loads one small background image per theme", async () => {
  const html = await text("/");
  assert.doesNotMatch(html, /<image[^>]+woven-bg/);
  for (const name of ["light", "dark"]) {
    const res = await get(`/images/woven-bg-${name}.webp`);
    assert.equal(res.status, 200);
    assert.ok((await res.arrayBuffer()).byteLength < 60_000);
  }
});

test("robots.txt and every sitemap URL work", async () => {
  assert.match(await text("/robots.txt"), new RegExp(`Sitemap: ${SITE}/sitemap.xml`));
  const xml = await text("/sitemap.xml");
  assert.doesNotMatch(xml, /changefreq|priority/);
  for (const [, date] of xml.matchAll(/<lastmod>(.*?)<\/lastmod>/g)) assert.match(date, /^\d{4}-\d\d-\d\d$/);

  const paths = [...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
  assert.ok(paths.length > 200 && new Set(paths).size === paths.length);
  for (let i = 0; i < paths.length; i += 10) {
    await Promise.all(paths.slice(i, i + 10).map(async (path) => assert.equal((await get(path)).status, 200, path)));
  }
});

test("plain HTTP visitors are sent to HTTPS, without a loop behind Cloudflare", async () => {
  const visit = (scheme) => get("/converter?a=1", { headers: { "cf-visitor": JSON.stringify({ scheme }), "x-forwarded-proto": "http" } });
  const res = await visit("http");
  assert.equal(res.status, 308);
  assert.equal(res.headers.get("location"), `${SITE}/converter?a=1`);
  assert.equal((await visit("https")).status, 200);
});

test("agent files only point to things that exist", async () => {
  const files = fs.readdirSync(`${root}/public/.well-known`, { recursive: true, withFileTypes: true }).filter((f) => f.isFile());
  const names = files.map((f) => `${f.parentPath}/${f.name}`.split("/public")[1]);
  assert.deepEqual(names.sort(), ["/.well-known/api-catalog", "/.well-known/auth.md", "/.well-known/llms.txt"]);

  const links = new Set();
  for (const name of [...names, "/auth.md", "/llms.txt"]) {
    const res = await get(name);
    assert.equal(res.status, 200, name);
    for (const [url] of (await res.text()).matchAll(/https:\/\/nepali-pkg\.date[^\s"'`)\\]*/g)) links.add(url);
  }
  for (const [, value] of (await get("/")).headers.get("link").matchAll(/<([^>]+)>/g)) links.add(SITE + value);
  assert.ok(links.size > 200);
  for (const url of links) {
    const { pathname, search } = new URL(url);
    assert.equal((await get(pathname + search)).status, 200, url);
  }
});

for (const path of ["/", "/converter", "/calendar", "/docs/installation"]) {
  test(`${path} has one main landmark and no skipped heading levels`, async () => {
    const html = (await text(path)).replace(/<script.*?<\/script>/gs, "");
    assert.equal(html.match(/<main[\s>]|role="main"/g).length, 1);
    const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
    assert.equal(levels.filter((level) => level === 1).length, 1);
    levels.forEach((level, i) => assert.ok(level <= (levels[i - 1] ?? 0) + 1, `h${level} after h${levels[i - 1]}`));
  });
}
