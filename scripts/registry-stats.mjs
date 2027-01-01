/**
 * Appends today's download counts and search positions to seo-metrics/registry.csv.
 * Run it monthly: pnpm stats
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const NPM = "nepali-date-library";
const PYPI = "nepali-date-library";
const PACKAGIST = "sghimire/nepali-date-library";
const QUERIES = ["nepali date", "nepali date converter", "bikram sambat", "nepali calendar", "nepali datepicker"];
const TOP = 50;

async function getJson(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
  return res.json();
}

/** 1-based position, or "" when the package is not in the results. */
const position = (names, name) => names.indexOf(name) + 1 || "";

const metrics = [
  ["npm", "downloads last week", async () => (await getJson(`https://api.npmjs.org/downloads/point/last-week/${NPM}`)).downloads],
  ["pypi", "downloads last month", async () => (await getJson(`https://pypistats.org/api/packages/${PYPI}/recent`)).data.last_month],
  ["packagist", "downloads total", async () => (await getJson(`https://packagist.org/packages/${PACKAGIST}.json`)).package.downloads.total],
  ...QUERIES.flatMap((query) => [
    [
      "npm",
      `position: ${query}`,
      async () => {
        const url = `https://registry.npmjs.org/-/v1/search?size=${TOP}&text=${encodeURIComponent(query)}`;
        return position((await getJson(url)).objects.map((o) => o.package.name), NPM);
      },
    ],
    [
      "packagist",
      `position: ${query}`,
      async () => {
        const url = `https://packagist.org/search.json?per_page=${TOP}&q=${encodeURIComponent(query)}`;
        return position((await getJson(url)).results.map((r) => r.name), PACKAGIST);
      },
    ],
  ]),
];

const date = new Date().toISOString().split("T")[0];
const rows = [];
for (const [registry, metric, read] of metrics) {
  try {
    const value = await read();
    rows.push([date, registry, metric, value]);
    console.log(`${registry.padEnd(10)} ${metric.padEnd(34)} ${value === "" ? `not in top ${TOP}` : value}`);
  } catch (err) {
    // A missing row is honest; a zero would look like a real measurement.
    console.warn(`${registry.padEnd(10)} ${metric.padEnd(34)} skipped: ${err.message}`);
    process.exitCode = 1;
  }
}

const file = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "seo-metrics", "registry.csv");
fs.mkdirSync(path.dirname(file), { recursive: true });
if (!fs.existsSync(file)) fs.writeFileSync(file, "date,registry,metric,value\n");
fs.appendFileSync(file, rows.map((row) => `${row.join(",")}\n`).join(""));
