import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { TOUR_SAMPLES, conversionSamples } from "../lib/code-samples.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const python = path.join(root, "..", "Python", "src");
const php = path.join(root, "..", "PHP", "vendor", "autoload.php");
const has = (command) => spawnSync(command, ["--version"]).status === 0;

// Python and PHP need the sibling library checkouts. Without them a local run skips those tests; CI fails.
const missing = (reason) => !process.env.CI && reason;
const runners = {
  ts: {
    skip: false,
    run: (code) =>
      spawnSync(process.execPath, ["--import", "./tests/resolve-library.mjs", "--input-type=module", "-e", code], { cwd: root, encoding: "utf-8" }),
  },
  python: {
    skip: !(fs.existsSync(python) && has("python3")) && missing("Python library checkout not found"),
    run: (code) => spawnSync("python3", ["-c", code], { encoding: "utf-8", env: { ...process.env, PYTHONPATH: python } }),
  },
  php: {
    skip: !(fs.existsSync(php) && has("php")) && missing("PHP library checkout not found"),
    run: (code) => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "sample-"));
      try {
        const file = path.join(dir, "sample.php");
        fs.writeFileSync(file, code);
        return spawnSync("php", ["-d", "display_errors=stderr", "-d", `auto_prepend_file=${php}`, file], { encoding: "utf-8" });
      } finally {
        fs.rmSync(dir, { recursive: true });
      }
    },
  },
};

for (const [language, { skip, run }] of Object.entries(runners)) {
  test(`${language}: home page tour prints what its comments say`, { skip }, () => {
    const result = run(TOUR_SAMPLES[language]);
    assert.equal(result.stderr, "");
    const [today, ...rest] = result.stdout.trim().split("\n");
    assert.match(today, /^20\d\d-\d\d-\d\d$/);
    assert.deepEqual(rest, ["2081-06-29", "2081-07-29", "1"]);
    const promised = [...TOUR_SAMPLES[language].matchAll(/(?:\/\/|#) (2081-\d\d-\d\d|1)$/gm)].map((m) => m[1]);
    assert.deepEqual(promised, rest);
  });

  test(`${language}: conversion sample is correct`, { skip }, () => {
    const result = run(conversionSamples("2083-09-17", "2027-01-01")[language]);
    assert.equal(result.stderr, "");
    assert.equal(result.stdout.trim(), "2027-01-01");
  });
}
