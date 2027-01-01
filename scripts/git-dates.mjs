import { execFileSync } from "node:child_process";

/**
 * Returns a function giving the last commit date ("YYYY-MM-DD") that touched any of the given
 * files or folders, or "" when unknown. File modification times are useless here: a fresh
 * checkout sets them all to the build time, and Google ignores lastmod values it cannot trust.
 */
export function getLastCommitDate(rootDir) {
  const dates = new Map();
  try {
    // A shallow clone knows one commit only, so every file would get the same wrong date.
    const shallow = execFileSync("git", ["rev-parse", "--is-shallow-repository"], { cwd: rootDir, encoding: "utf-8" });
    if (shallow.trim() === "true") return () => "";

    const log = execFileSync("git", ["-c", "core.quotePath=false", "log", "--format=@%cs", "--name-only", "--relative"], {
      cwd: rootDir,
      encoding: "utf-8",
      maxBuffer: 256 * 1024 * 1024,
    });
    let date = "";
    for (const line of log.split("\n")) {
      if (line.startsWith("@")) date = line.slice(1);
      else if (line && !dates.has(line)) dates.set(line, date);
    }
  } catch {
    return () => "";
  }

  return (paths) => {
    let latest = "";
    for (const [file, date] of dates) {
      if (date > latest && paths.some((p) => file === p || file.startsWith(`${p}/`))) latest = date;
    }
    return latest;
  };
}
