import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { check, libraries, missing, promises, readBlocks } from "./docs-samples.mjs";

const NAMES = { js: "Node.js", python: "Python", php: "PHP" };
const blocks = readBlocks();
const isSignature = (block) => /^Signatures?$/.test(block.heading);
// The constant pages show each list under "Value". Those are compared with the library below.
const isValue = (block) => block.heading === "Value" && /\/constants\//.test(block.file);
const samples = blocks.filter((block) => !isSignature(block) && !isValue(block) && !/\bno-run\b/.test(block.meta));

// A missing library skips the tests locally. CI must always have all three.
const options = (language) => ({
  skip: !process.env.CI && missing.includes(language) && `${NAMES[language]} library checkout not found`,
});
const squash = (text) => text.replace(/\s+/g, "");

test("samples and promised values are found", () => {
  for (const language of Object.keys(NAMES)) {
    const own = samples.filter((block) => block.language === language);
    const values = own.flatMap(promises);
    assert.ok(own.length > 90, `${own.length} ${language} samples`);
    assert.ok(values.length > 90, `${values.length} ${language} values`);
  }
});

for (const language of Object.keys(NAMES)) {
  test(`${NAMES[language]}: every docs sample runs and gives what its comments say`, options(language), async () => {
    const queue = samples.filter((block) => block.language === language);
    const problems = [];
    const worker = async () => {
      for (let block = queue.shift(); block; block = queue.shift()) problems.push(...(await check(block)));
    };
    await Promise.all(Array.from({ length: Math.max(2, os.availableParallelism()) }, worker));
    assert.deepEqual(problems.sort(), []);
  });
}

const signatures = (language) =>
  blocks.filter(
    (block) => isSignature(block) && block.language === language && !block.file.endsWith("class/constructor.mdx"),
  );
const at = (block) => `${block.file}:${block.line}`;

test("Node.js: documented signatures match the library", options("js"), () => {
  const files = fs
    .readdirSync(path.join(libraries.js, "dist"), { recursive: true })
    .filter((file) => file.endsWith(".d.ts"));
  const normal = (text) =>
    squash(text.replace(/\/\*[\s\S]*?\*\//g, ""))
      .replace(/:this;/g, ":NepaliDate;")
      .replace(/[,;]([)}])/g, "$1");
  const types = normal(files.map((file) => fs.readFileSync(path.join(libraries.js, "dist", file), "utf-8")).join("\n"))
    .replaceAll("NepaliDateClass", "typeofNepaliDate")
    .replace(/const(\w+):\(([^()]*)\)=>(\w+)/g, "function$1($2):$3");
  const exists = (signature) =>
    types
      .split(normal(signature).replace(/;$/, ""))
      .some(
        (before, index, parts) =>
          index + 1 < parts.length && /(?:[;{}]|declare|export)$/.test(before) && /^[;}]/.test(parts[index + 1]),
      );
  const wrong = signatures("js").flatMap((block) =>
    block.code
      .split(/\n{2,}/)
      .filter((signature) => !exists(signature))
      .map((signature) => `${at(block)} ${signature.trim()}`),
  );
  assert.ok(signatures("js").length > 50);
  assert.deepEqual(wrong, []);
});

/** Runs a helper script that prints JSON. */
function ask(language, code, input) {
  const [command, args] = language === "python" ? ["python3", ["-c", code]] : ["php", ["-r", code]];
  const env = {
    ...process.env,
    PYTHONPATH: libraries.python,
    PYTHONIOENCODING: "utf-8",
    PHP_LIBRARY: path.join(libraries.php, "vendor", "autoload.php"),
  };
  const result = spawnSync(command, args, { encoding: "utf-8", env, input: JSON.stringify(input) });
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

test("Python: documented signatures match the library", options("python"), () => {
  const wrong = ask(
    "python",
    `
import ast, inspect, json, sys
import nepali_date_library as library

def shape(node):
    a = node.args
    names = [x.arg for x in a.posonlyargs + a.args]
    plain = lambda x: None if x is None else ast.unparse(x).replace("'", "").replace('"', "")
    kind = [d.id for d in node.decorator_list if isinstance(d, ast.Name)]
    return [node.name, names, [plain(d) for d in a.defaults], [plain(x.annotation) for x in a.posonlyargs + a.args], plain(node.returns), kind]

wrong = []
for where, code in json.load(sys.stdin):
    documented = shape(ast.parse(code.rstrip().rstrip(":") + ": ...").body[0])
    name = documented[0]
    owner = library.NepaliDate if documented[1][:1] in (["self"], ["cls"]) else library
    real = getattr(owner, name, None)
    if real is None:
        wrong.append(f"{where} {name} does not exist")
        continue
    actual = shape(ast.parse(inspect.cleandoc("\\n" + inspect.getsource(real))).body[0])
    if documented != actual:
        wrong.append(f"{where} {documented} but the library has {actual}")
print(json.dumps(wrong))
`,
    signatures("python").map((block) => [at(block), block.code]),
  );
  assert.ok(signatures("python").length > 50);
  assert.deepEqual(wrong, []);
});

test("PHP: documented signatures match the library", options("php"), () => {
  const actual = ask(
    "php",
    `
require getenv("PHP_LIBRARY");
function shape($f) {
    $type = function ($t) { return $t ? str_replace(["NepaliDateLibrary\\\\", "self"], ["", "NepaliDate"], ($t->allowsNull() ? "?" : "") . $t->getName()) : ""; };
    $parameters = [];
    foreach ($f->getParameters() as $p) {
        $default = "";
        if ($p->isDefaultValueAvailable()) $default = "=" . ($p->isDefaultValueConstant() ? $p->getDefaultValueConstantName() : strtolower(var_export($p->getDefaultValue(), true)));
        $parameters[] = $type($p->getType()) . '$' . $p->getName() . $default;
    }
    $method = $f instanceof ReflectionMethod;
    return ($method ? "public" . ($f->isStatic() ? "static" : "") : "") . "function" . $f->getShortName() . "(" . implode(",", $parameters) . "):" . $type($f->getReturnType()) . ";";
}
$found = [];
foreach ((new ReflectionClass("NepaliDateLibrary\\\\NepaliDate"))->getMethods(ReflectionMethod::IS_PUBLIC) as $m) $found[] = shape($m);
foreach (["ADtoBS", "BStoAD"] as $name) $found[] = shape(new ReflectionFunction("NepaliDateLibrary\\\\" . $name));
echo json_encode($found);
`,
  );
  const normal = (text) =>
    squash(text)
      .replace(/self;$/, "NepaliDate;")
      .replace("=NepaliDate::class", "='nepalidatelibrary\\\\nepalidate'");
  const wrong = signatures("php").filter((block) => !actual.includes(normal(block.code)));
  assert.ok(signatures("php").length > 50);
  assert.deepEqual(
    wrong.map((block) => `${at(block)} ${squash(block.code)}`),
    [],
  );
});

test(
  "constant pages list the real values",
  { skip: options("js").skip || options("python").skip || options("php").skip },
  async () => {
    const { pathToFileURL } = await import("node:url");
    const library = await import(pathToFileURL(path.join(libraries.js, "dist", "index.node.mjs")));
    const keys = {
      "month-en": "monthEn",
      "month-np": "monthNp",
      "month-short-en": "monthShortEn",
      "month-short-np": "monthShortNp",
      "number-np": "numberNp",
      "week-en": "weekEn",
      "week-np": "weekNp",
      "week-short-en": "weekShortEn",
      "week-short-np": "weekShortNp",
    };
    const names = Object.values(keys);
    const real = {
      nodejs: library.BUNDLED_CONSTANTS,
      python: ask(
        "python",
        `import json, sys\nfrom nepali_date_library import BUNDLED_CONSTANTS as c\nprint(json.dumps({k: list(c[k]) for k in json.load(sys.stdin)}))`,
        names,
      ),
      php: ask(
        "php",
        `require getenv("PHP_LIBRARY"); $c = NepaliDateLibrary\\NepaliDate::getConstants(); $o = []; foreach (json_decode(stream_get_contents(STDIN)) as $k) $o[$k] = $c->$k; echo json_encode($o);`,
        names,
      ),
    };
    let checked = 0;
    for (const folder of Object.keys(real)) {
      for (const [page, key] of Object.entries(keys)) {
        const block = blocks.find(
          (item) => item.file === path.join(folder, "constants", `${page}.mdx`) && isValue(item),
        );
        assert.ok(block, `${folder}/${page} has a value`);
        assert.deepEqual(
          [...block.code.matchAll(/["']([^"']+)["']/g)].map((match) => match[1]),
          [...real[folder][key]],
          `${folder}/${page}`,
        );
        checked++;
      }
    }
    assert.equal(checked, 27);
  },
);
