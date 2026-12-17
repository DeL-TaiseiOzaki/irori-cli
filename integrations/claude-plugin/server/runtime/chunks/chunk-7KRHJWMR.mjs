import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  toCommands,
  toLazy,
  toPending
} from "./chunk-JTMPXX5F.mjs";

// node_modules/incur/dist/internal/utils.js
import fs from "node:fs/promises";
import path from "node:path";
import url from "node:url";
async function importCli(input) {
  const resolved = path.resolve(input);
  const stat = await fs.stat(resolved);
  const file = stat.isDirectory() ? await resolveEntry(resolved) : resolved;
  const href = url.pathToFileURL(file).href;
  const savedArgv = process.argv;
  const savedExit = process.exit;
  const savedWrite = process.stdout.write;
  process.argv = [savedArgv[0], file];
  process.exit = (() => {
  });
  process.stdout.write = (() => true);
  try {
    const mod = await import(href);
    const cli = mod.default;
    if (!cli || !toCommands.has(cli))
      throw new Error(`Expected default export to be a \`Cli\` instance: ${input}`);
    const pending = toPending.get(cli);
    if (pending?.length)
      await Promise.all(pending);
    const lazy = toLazy.get(cli);
    if (lazy?.size)
      await Promise.all([...lazy.values()].map((load) => load()));
    return cli;
  } finally {
    process.argv = savedArgv;
    process.exit = savedExit;
    process.stdout.write = savedWrite;
  }
}
async function resolveEntry(dir) {
  try {
    const pkg = JSON.parse(await fs.readFile(path.join(dir, "package.json"), "utf8"));
    if (pkg.bin) {
      const entries = typeof pkg.bin === "string" ? [pkg.bin] : Object.values(pkg.bin);
      const src = entries.find((e) => e.endsWith(".ts"));
      const entry = src ?? entries[0];
      if (entry)
        return path.join(dir, entry);
    }
    if (pkg.main)
      return path.join(dir, pkg.main);
  } catch {
  }
  return path.join(dir, "cli.ts");
}

export {
  importCli
};
