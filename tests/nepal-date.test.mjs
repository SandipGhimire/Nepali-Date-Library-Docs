import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));

/** Runs code in a fresh process, because the time zone is fixed when Node starts. */
function runIn(timeZone, body) {
  const code = `import * as d from "./lib/nepal-date.ts"; import { NepaliDate } from "nepali-date-library"; console.log(JSON.stringify(${body}));`;
  const args = ["--import", "./tests/resolve-library.mjs", "--input-type=module", "-e", code];
  const env = { ...process.env, TZ: timeZone, NODE_NO_WARNINGS: "1" };
  return JSON.parse(execFileSync(process.execPath, args, { cwd: root, encoding: "utf-8", env }));
}

for (const tz of ["UTC", "Asia/Kathmandu", "America/Los_Angeles", "Pacific/Auckland"]) {
  test(`dates do not depend on the time zone (${tz})`, () => {
    // 18:14:59Z is 23:59:59 in Nepal; one second later it is the next day.
    assert.deepEqual(runIn(tz, `d.getNepalToday(new Date("2026-12-31T18:14:59Z"))`), {
      bs: { year: 2083, month: 8, day: 16 },
      ad: { year: 2026, month: 11, day: 31 },
    });
    assert.deepEqual(runIn(tz, `d.getNepalToday(new Date("2026-12-31T18:15:00Z"))`), {
      bs: { year: 2083, month: 8, day: 17 },
      ad: { year: 2027, month: 0, day: 1 },
    });
    assert.equal(runIn(tz, `d.fromADParts(2027, 0, 1).format("YYYY-MM-DD")`), "2083-09-17");
    assert.deepEqual(
      runIn(tz, `[d.adISO, d.adParts, (x) => d.formatAD(x, { dateStyle: "medium" })].map((f) => f(new NepaliDate(2083, 8, 17).getEnglishDate()))`),
      ["2027-01-01", { year: 2027, month: 0, day: 1 }, "Jan 1, 2027"],
    );
  });
}
