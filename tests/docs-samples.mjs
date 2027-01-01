/**
 * Reads and runs the code samples in content/docs.
 *
 * Every TypeScript, JavaScript, Python and PHP sample is run on its own, so it has to be complete.
 * A comment after an output or an assignment is checked against the real value:
 *
 *   console.log(date.getYear()); // 2081            the exact output
 *   console.log(date.getMonth()); // 6 (Kartik)     the output, then a note in brackets
 *   console.log(today.toString()); // e.g. 2081/7/15   changes over time, so it only has to run
 *
 * The comment can also be on the line below an output.
 *
 * Mark a block that cannot run on its own with `no-run`, for example: ```typescript no-run
 * Blocks under a "Signature" heading are compared with the library instead.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const root = fileURLToPath(new URL("..", import.meta.url));
export const libraries = {
  js: path.join(root, "..", "NodeJS"),
  python: path.join(root, "..", "Python", "src"),
  php: path.join(root, "..", "PHP"),
};
const LANGUAGES = { typescript: "js", ts: "js", javascript: "js", js: "js", python: "python", php: "php" };
const needed = { js: "dist/index.node.mjs", python: "nepali_date_library/__init__.py", php: "vendor/autoload.php" };
const commands = { js: process.execPath, python: "python3", php: "php" };

export const missing = Object.keys(libraries).filter(
  (language) =>
    !fs.existsSync(path.join(libraries[language], needed[language])) ||
    spawnSync(commands[language], ["--version"]).status !== 0,
);

/** @returns {{ file: string, line: number, language: string, meta: string, heading: string, code: string }[]} */
export function readBlocks() {
  const docs = path.join(root, "content", "docs");
  return fs
    .readdirSync(docs, { recursive: true })
    .filter((file) => file.endsWith(".mdx"))
    .sort()
    .flatMap((file) => {
      const blocks = [];
      let heading = "";
      let block;
      fs.readFileSync(path.join(docs, file), "utf-8")
        .split("\n")
        .forEach((text, index) => {
          const fence = text.match(/^\s*```(\w*)\s*(.*)$/);
          if (block && /^\s*```\s*$/.test(text)) {
            if (block.language) blocks.push({ ...block, code: block.lines.join("\n") });
            block = undefined;
          } else if (block) {
            block.lines.push(text);
          } else if (fence) {
            block = { file, line: index + 2, language: LANGUAGES[fence[1]], meta: fence[2], heading, lines: [] };
          } else if (/^#+ /.test(text)) {
            heading = text.replace(/^#+ /, "");
          }
        });
      return blocks;
    });
}

const LITERAL = /^(?:"[^"]*"|'[^']*'|-?\d+(?:\.\d+)?|true|false|null|True|False|None|\[.*\]|\{.*\})(?: \(.*\))?$/;
const OUTPUT = { js: /^\s*console\.log\(/, python: /^\s*print\(/, php: /^\s*(?:echo|var_dump|print_r)\b/ };
const ASSIGNMENT = {
  js: /^(?:const|let) (\w+) = .*;\s*\/\/\s*(.+)$/,
  python: /^(\w+) = .*?\s#\s*(.+)$/,
  php: /^(\$\w+) = .*;\s*\/\/\s*(.+)$/,
};

/** The values a sample promises in its comments, by line. */
export function promises({ language, code }) {
  const found = [];
  code.split("\n").forEach((text, index) => {
    const comment = text.match(language === "python" ? /\)\s*#\s*(.+)$/ : /;\s*\/\/\s*(.+)$/)?.[1].trim();
    const assignment = text.match(ASSIGNMENT[language]);
    const below = code
      .split("\n")
      [index + 1]?.match(/^\s*(?:\/\/|#)\s*(.+)$/)?.[1]
      .trim();
    if (OUTPUT[language].test(text) && comment) found.push({ line: index, expected: comment });
    else if (OUTPUT[language].test(text) && below && (LITERAL.test(below) || /^e\.g\. /.test(below)))
      found.push({ line: index, expected: below });
    else if (assignment && LITERAL.test(assignment[2].trim()))
      found.push({ line: index, expected: assignment[2].trim(), name: assignment[1] });
  });
  return found;
}

// Each prelude tags output with its line, so that it can be matched with the comment beside it.
const MARK = "\u0001";
const JS_PRELUDE = `
import { format } from "node:util";
console.log = (...values) => {
  const line = new Error().stack.split("\\n").find((text) => /sample\\.c?ts:/.test(text))?.match(/sample\\.c?ts:(\\d+)/)?.[1];
  process.stdout.write("${MARK}" + (line - 1) + ":" + format(...values) + "\\n");
};`;
const PYTHON_PRELUDE = `
import builtins, sys
_print = builtins.print
def _tagged(*values, **options):
    sys.stdout.write("${MARK}%d:" % (sys._getframe(1).f_lineno - 1))
    _print(*values, **options)
builtins.print = _tagged
sys.argv = ["sample.py"]
exec(compile(open("sample.py", encoding="utf-8").read(), "sample.py", "exec"), {"__name__": "__main__"})
`;

function instrument({ language, code }) {
  const lines = code.split("\n");
  for (const { line, name } of promises({ language, code })) {
    if (!name) continue;
    const show = {
      js: `console.log(${name});`,
      python: `; print(${name})`,
      php: `\\sample_line(${line}); echo is_string(${name}) ? ${name} : json_encode(${name});`,
    }[language];
    lines[line] = lines[line].replace(language === "python" ? /\s#\s.*$/ : /\/\/.*$/, show);
  }
  if (language !== "php") return lines.join("\n");
  const body = lines.map((text, line) => (OUTPUT.php.test(text) ? `\\sample_line(${line}); ${text}` : text)).join("\n");
  return body.trimStart().startsWith("<?php") ? body : `<?php\n${body}`;
}

/** Runs one sample in its own folder and process. */
export async function run(block) {
  const { language } = block;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "docs-sample-"));
  const write = (name, text) => {
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.writeFileSync(path.join(dir, name), text);
  };
  let args;
  if (language === "js") {
    write("package.json", '{ "type": "module" }');
    write("prelude.mjs", JS_PRELUDE);
    const file = /\brequire\(/.test(block.code) ? "sample.cts" : "sample.ts";
    write(file, instrument(block));
    fs.mkdirSync(path.join(dir, "node_modules"));
    fs.symlinkSync(libraries.js, path.join(dir, "node_modules", "nepali-date-library"), "junction");
    args = ["--no-warnings", "--import", "./prelude.mjs", file];
  } else if (language === "python") {
    write("prelude.py", PYTHON_PRELUDE);
    write("sample.py", instrument(block));
    args = ["-B", "prelude.py"];
  } else {
    const autoload = JSON.stringify(path.join(libraries.php, "vendor", "autoload.php"));
    write("vendor/autoload.php", `<?php require_once ${autoload};`);
    write(
      "prelude.php",
      `<?php require_once ${autoload}; function sample_line(int $line) { echo "\\n${MARK}", $line, ":"; }`,
    );
    write("sample.php", instrument(block));
    args = [
      "-d",
      "display_errors=stderr",
      "-d",
      "error_reporting=-1",
      "-d",
      "auto_prepend_file=prelude.php",
      "sample.php",
    ];
  }

  try {
    return await new Promise((resolve, reject) => {
      const env = {
        ...process.env,
        PYTHONPATH: libraries.python,
        PYTHONIOENCODING: "utf-8",
        NODE_OPTIONS: "",
        XDEBUG_MODE: "off",
      };
      const child = spawn(commands[language], args, { cwd: dir, env, timeout: 30_000 });
      let stdout = "";
      let stderr = "";
      child.stdout.setEncoding("utf-8").on("data", (text) => (stdout += text));
      child.stderr.setEncoding("utf-8").on("data", (text) => (stderr += text));
      child.on("error", reject);
      child.on("close", (status) => {
        const output = new Map();
        for (const part of stdout.split(MARK).slice(1)) {
          const line = Number(part.slice(0, part.indexOf(":")));
          output.set(line, [...(output.get(line) ?? []), part.slice(part.indexOf(":") + 1).trim()]);
        }
        resolve({ status, stderr: stderr.trim(), output });
      });
    });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const tidy = (text) =>
  text
    .replace(/\s+/g, " ")
    .replace(/([[{]) | ([\]}])/g, "$1$2")
    .trim();
const plain = (text) => text.replace(/^bool\((true|false)\)$/, "$1"); // PHP var_dump
const unquote = (text) => text.replace(/^(["'])(.*)\1$/, "$2");

/** True when the output is what the comment says, with an optional "Label: " before it. */
export function matches(expected, outputs) {
  if (!outputs) return false;
  if (/^e\.g\. /.test(expected)) return true;
  const actual = plain(tidy(outputs.join(" ")));
  const withoutNote = expected.match(/^(".*?"|'.*?'|.*?) \(.*\)$/)?.[1];
  return [expected, withoutNote]
    .filter((text) => text !== undefined)
    .map((text) => tidy(unquote(text)))
    .some(
      (text) =>
        actual === text ||
        unquote(actual) === text ||
        (actual.endsWith(text) && /^[^:]+: *$/.test(actual.slice(0, -text.length))),
    );
}

/** @returns {Promise<string[]>} what is wrong with the sample */
export async function check(block) {
  const at = (line) => `${block.file}:${block.line + line}`;
  const { status, stderr, output } = await run(block);
  const problems = [];
  if (status !== 0 || stderr)
    problems.push(
      `${at(0)} does not run: ${
        stderr
          .split("\n")
          .filter((l) => /Error|Warning|Exception/.test(l))
          .join(" ")
          .slice(0, 300) || stderr.slice(-300)
      }`,
    );
  else
    for (const { line, expected } of promises(block)) {
      if (!matches(expected, output.get(line)))
        problems.push(`${at(line)} says ${expected} but gives ${output.get(line)?.join(" ") ?? "no output"}`);
    }
  return problems;
}
