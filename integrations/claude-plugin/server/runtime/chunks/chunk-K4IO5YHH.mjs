import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  detectRunner,
  exec
} from "./chunk-CRAYQOIU.mjs";
import {
  __export
} from "./chunk-MROLDOL3.mjs";

// node_modules/incur/dist/SyncMcp.js
var SyncMcp_exports = {};
__export(SyncMcp_exports, {
  detectPackageSpecifier: () => detectPackageSpecifier,
  isPackageName: () => isPackageName,
  register: () => register
});
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
var exactVersionPattern = /^\d+\.\d+\.\d+(?:-[0-9A-Za-z]+(?:[.-][0-9A-Za-z]+)*)?(?:\+[0-9A-Za-z]+(?:[.-][0-9A-Za-z]+)*)?$/;
var safePackageNamePattern = /^(?:@[a-z0-9][a-z0-9._-]*\/)?[a-z0-9][a-z0-9._-]*$/;
async function register(name, options = {}) {
  const runner = detectRunner();
  const command = options.command ?? defaultCommand(options.cli ?? name, runner, options.package, options.version);
  const targetAgents = options.agents ?? [];
  const ampOnly = targetAgents.length === 1 && targetAgents[0] === "amp";
  const amp = targetAgents.length === 0 || targetAgents.includes("amp");
  const ampPath = options.global === false ? join(process.cwd(), ".amp", "settings.json") : join(homedir(), ".config", "amp", "settings.json");
  if (amp)
    readAmpSettings(ampPath);
  const agents = [];
  if (!ampOnly) {
    const args = [command, "--name", name, "-y"];
    if (options.global !== false)
      args.push("-g");
    for (const agent of targetAgents.filter((a) => a !== "amp"))
      args.push("-a", agent);
    const [cmd, ...prefix] = runner.split(" ");
    const stdout = await exec(cmd, [...prefix, "add-mcp", ...args]);
    agents.push(...stdout.split("\n").filter((l) => l.includes("\u2713") || l.includes("\u2714")).map((l) => l.replace(/[│┃|]/g, "").replace(/.*[✓✔]\s*/, "").replace(/:.*/, "").trim()).filter(Boolean));
  }
  if (amp && registerAmp(ampPath, name, command))
    agents.push("Amp");
  return { command, agents };
}
function readAmpSettings(path) {
  if (!existsSync(path))
    return {};
  try {
    const config = JSON.parse(readFileSync(path, "utf-8"));
    if (isObject(config))
      return config;
  } catch {
  }
  throw new Error(`Invalid Amp settings at ${path}: expected a JSON object`);
}
function registerAmp(path, name, command) {
  const [cmd, ...args] = splitCommand(command);
  if (!cmd)
    return false;
  const config = readAmpSettings(path);
  const servers = isObject(config["amp.mcpServers"]) ? config["amp.mcpServers"] : {};
  const existing = servers[name];
  servers[name] = { ...isObject(existing) ? existing : void 0, command: cmd, args };
  config["amp.mcpServers"] = servers;
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(config, null, 2) + "\n");
  return true;
}
function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function defaultCommand(name, runner, pkg, version) {
  const specifier = pkg !== void 0 ? detectPackageSpecifier(name, pkg, version) : void 0;
  return shouldUseBareCommand(name, pkg) || pkg === void 0 && !isPackageName(name) ? `${name} --mcp` : `${runner} ${specifier ?? detectPackageSpecifier(name)} --mcp`;
}
function nodeModulesInfo() {
  const normalized = process.argv[1]?.replace(/\\/g, "/");
  const match = normalized?.match(/^(.+)\/node_modules\/(.+)$/);
  if (!match)
    return null;
  return { root: match[1], entry: match[2] };
}
function shouldUseBareCommand(name, pkg) {
  const bin = process.argv[1];
  if (!bin)
    return false;
  const info = nodeModulesInfo();
  if (info)
    return !info.entry.startsWith(".bin/") && !packageDependsOn(info.root, pkg ?? name);
  const file = bin.replace(/\\/g, "/").split("/").pop();
  return file === name || file === `${name}.cmd` || file === `${name}.ps1`;
}
function packageDependsOn(root, name) {
  try {
    const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf-8"));
    const dependencyFields = [
      pkg.dependencies,
      pkg.devDependencies,
      pkg.optionalDependencies,
      pkg.peerDependencies
    ];
    return dependencyFields.some((dependencies) => name in (dependencies ?? {}));
  } catch {
    return false;
  }
}
function isPackageName(name) {
  return safePackageNamePattern.test(name);
}
function detectPackageSpecifier(name, pkg, version) {
  if (pkg !== void 0) {
    if (!isPackageName(pkg))
      throw new Error(`Invalid npm package name: ${pkg}`);
    if (version !== void 0 && !exactVersionPattern.test(version))
      throw new Error(`Invalid exact package version: ${version}`);
    return version === void 0 ? pkg : `${pkg}@${version}`;
  }
  return name;
}
function splitCommand(input) {
  const tokens = [];
  let current = "";
  let quote = null;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quote) {
      if (ch === quote)
        quote = null;
      else
        current += ch;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === " ") {
      if (current)
        tokens.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  if (current)
    tokens.push(current);
  return tokens;
}

export {
  register,
  isPackageName,
  detectPackageSpecifier,
  SyncMcp_exports
};
