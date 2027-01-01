import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { getLastCommitDate } from "../scripts/git-dates.mjs";

test("lastmod comes from commits, not file times", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "git-dates-"));
  try {
    const git = (date, ...args) =>
      execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "commit.gpgsign=false", ...args], {
        cwd: dir,
        stdio: "ignore",
        env: { ...process.env, GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date },
      });
    const commit = (file, date) => {
      fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
      fs.writeFileSync(path.join(dir, file), date);
      git(date, "add", ".");
      git(date, "commit", "-m", file);
    };
    git("2024-01-01T12:00:00Z", "init");
    commit("docs/a.mdx", "2024-01-01T12:00:00Z");
    commit("docs/b.mdx", "2025-02-02T12:00:00Z");
    fs.writeFileSync(path.join(dir, "new.mdx"), "");

    const lastCommitDate = getLastCommitDate(dir);
    assert.equal(lastCommitDate(["docs/a.mdx"]), "2024-01-01");
    assert.equal(lastCommitDate(["docs"]), "2025-02-02");
    assert.equal(lastCommitDate(["new.mdx"]), "");
  } finally {
    fs.rmSync(dir, { recursive: true });
  }
});
