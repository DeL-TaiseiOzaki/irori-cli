import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  exec,
  globalInstall
} from "./chunk-CRAYQOIU.mjs";

// node_modules/incur/dist/internal/update.js
import * as childProcess from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
var defaultInterval = 24 * 60 * 60 * 1e3;
var checkFlag = "--incur-update-check";
function check(name, options = {}) {
  if (notificationsDisabled())
    return void 0;
  const provider = resolveProvider(name, options);
  if (!provider?.check || !provider.current)
    return void 0;
  const file = cachePath(provider.key);
  const cached = readCache(file);
  const checkedAt = Date.now();
  const interval = Math.max(0, options.interval ?? defaultInterval);
  if (!cached || checkedAt - cached.checkedAt >= interval)
    scheduleRefresh(file, checkedAt, cached?.latest, options.binary);
  if (!cached?.latest || !isNewerVersion(cached.latest, provider.current))
    return void 0;
  return {
    current: provider.current,
    latest: cached.latest,
    name: provider.name
  };
}
async function refresh(name, options = {}) {
  const provider = resolveProvider(name, options);
  if (!provider?.check || !provider.current)
    return;
  const latest = await provider.check({
    current: provider.current,
    name,
    ...provider.package ? { package: provider.package } : void 0
  });
  if (!latest || !parseVersion(latest))
    return;
  writeCache(cachePath(provider.key), { checkedAt: Date.now(), latest });
}
async function install(name, options = {}) {
  const provider = resolveProvider(name, options);
  if (!provider?.install)
    throw new Error(`No update installer is configured for '${name}'.`);
  const cached = readCache(cachePath(provider.key));
  await provider.install({
    ...provider.current ? { current: provider.current } : void 0,
    ...cached?.latest ? { latest: cached.latest } : void 0,
    name,
    ...provider.package ? { package: provider.package } : void 0
  });
  return {
    ...provider.command ? { command: provider.command } : void 0,
    ...provider.deferred ? { deferred: true } : void 0,
    name: provider.name
  };
}
function isNewerVersion(candidate, current) {
  const candidateVersion = parseVersion(candidate);
  const currentVersion = parseVersion(current);
  if (!candidateVersion || !currentVersion)
    return false;
  for (const key of ["major", "minor", "patch"]) {
    if (candidateVersion[key] > currentVersion[key])
      return true;
    if (candidateVersion[key] < currentVersion[key])
      return false;
  }
  const candidatePrerelease = candidateVersion.prerelease;
  const currentPrerelease = currentVersion.prerelease;
  if (candidatePrerelease.length === 0)
    return currentPrerelease.length > 0;
  if (currentPrerelease.length === 0)
    return false;
  const length = Math.max(candidatePrerelease.length, currentPrerelease.length);
  for (let index = 0; index < length; index++) {
    const candidatePart = candidatePrerelease[index];
    const currentPart = currentPrerelease[index];
    if (candidatePart === void 0)
      return false;
    if (currentPart === void 0)
      return true;
    if (candidatePart === currentPart)
      continue;
    if (typeof candidatePart === "bigint" && typeof currentPart === "string")
      return false;
    if (typeof candidatePart === "string" && typeof currentPart === "bigint")
      return true;
    return candidatePart > currentPart;
  }
  return false;
}
function resolveProvider(name, options) {
  const executing = resolvePackage(name);
  const packageName = options.package ?? executing?.name;
  if (packageName && !isPackageName(packageName))
    return void 0;
  const current = options.version ?? executing?.version;
  const invocation = packageName ? globalInstall(packageName) : void 0;
  const check2 = options.check ?? (packageName ? () => {
    return fetchLatest(packageName);
  } : void 0);
  const install2 = options.install ?? (invocation ? () => {
    return exec(invocation.command, invocation.args).then(() => {
    });
  } : void 0);
  if (!check2 && !install2)
    return void 0;
  return {
    ...check2 ? { check: check2 } : void 0,
    ...invocation && !options.install ? { command: `${invocation.command} ${invocation.args.join(" ")}` } : void 0,
    ...current ? { current } : void 0,
    ...options.deferred ? { deferred: true } : void 0,
    ...install2 ? { install: install2 } : void 0,
    key: packageName ?? name,
    name: packageName ?? name,
    ...packageName ? { package: packageName } : void 0
  };
}
function resolvePackage(name) {
  const entry = (() => {
    if (!process.argv[1])
      return void 0;
    try {
      return fs.realpathSync(process.argv[1]);
    } catch {
      return void 0;
    }
  })();
  if (!entry)
    return void 0;
  let directory = path.dirname(entry);
  while (true) {
    try {
      const metadata = JSON.parse(fs.readFileSync(path.join(directory, "package.json"), "utf8"));
      if (typeof metadata.name === "string" && typeof metadata.version === "string" && providesCli(metadata, name))
        return { name: metadata.name, version: metadata.version };
    } catch {
    }
    const parent = path.dirname(directory);
    if (parent === directory)
      return void 0;
    directory = parent;
  }
}
function providesCli(metadata, name) {
  if (metadata.name === name)
    return true;
  if (typeof metadata.bin === "object" && metadata.bin !== null && name in metadata.bin)
    return true;
  if (typeof metadata.bin !== "string" || typeof metadata.name !== "string")
    return false;
  return metadata.name.split("/").pop() === name;
}
async function fetchLatest(packageName) {
  const registry = process.env.npm_config_registry || "https://registry.npmjs.org";
  const base = registry.endsWith("/") ? registry : `${registry}/`;
  const response = await fetch(new URL(encodeURIComponent(packageName), base), {
    headers: {
      accept: "application/vnd.npm.install-v1+json; q=1.0, application/json; q=0.8, */*"
    },
    signal: AbortSignal.timeout(1e4)
  });
  if (!response.ok)
    return void 0;
  const metadata = await response.json();
  const latest = metadata["dist-tags"]?.latest;
  return typeof latest === "string" ? latest : void 0;
}
function parseVersion(version) {
  const match = version.match(/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-([0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*))?(?:\+[0-9A-Za-z-]+(?:\.[0-9A-Za-z-]+)*)?$/);
  if (!match)
    return void 0;
  const prerelease = [];
  for (const identifier of match[4]?.split(".") ?? []) {
    if (!/^\d+$/.test(identifier)) {
      prerelease.push(identifier);
      continue;
    }
    if (identifier.length > 1 && identifier.startsWith("0"))
      return void 0;
    prerelease.push(BigInt(identifier));
  }
  return {
    major: BigInt(match[1]),
    minor: BigInt(match[2]),
    patch: BigInt(match[3]),
    prerelease
  };
}
function isPackageName(name) {
  return /^(?:@[A-Za-z0-9][A-Za-z0-9._~-]*\/)?[A-Za-z0-9][A-Za-z0-9._~-]*$/.test(name);
}
function cachePath(key) {
  const root = process.env.XDG_CACHE_HOME || path.join(os.homedir(), ".cache");
  return path.join(root, "incur", "updates", `${encodeURIComponent(key)}.json`);
}
function readCache(file) {
  try {
    const value = JSON.parse(fs.readFileSync(file, "utf8"));
    if (typeof value.checkedAt !== "number")
      return void 0;
    if (value.latest !== void 0 && typeof value.latest !== "string")
      return void 0;
    return value;
  } catch {
    return void 0;
  }
}
function writeCache(file, cache) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(cache) + "\n");
}
function scheduleRefresh(file, checkedAt, latest, binary) {
  const invocation = selfInvocation(binary);
  if (!invocation)
    return;
  try {
    writeCache(file, { checkedAt, ...latest ? { latest } : void 0 });
    const child = childProcess.spawn(invocation.command, invocation.args, {
      detached: true,
      stdio: "ignore"
    });
    child.once("error", () => {
    });
    child.unref();
  } catch {
  }
}
function selfInvocation(binary) {
  if (binary)
    return { args: [checkFlag], command: process.execPath };
  const entry = process.argv[1];
  if (!entry)
    return void 0;
  if (entry.startsWith("/$bunfs/"))
    return { args: [checkFlag], command: process.execPath };
  try {
    if (fs.realpathSync(entry) === fs.realpathSync(process.execPath))
      return { args: [checkFlag], command: process.execPath };
  } catch {
  }
  return {
    args: [...process.execArgv, entry, checkFlag],
    command: process.execPath
  };
}
function notificationsDisabled() {
  if (process.env.NO_UPDATE_NOTIFIER)
    return true;
  if (process.env.npm_config_update_notifier === "false")
    return true;
  return Boolean(process.env.CI && process.env.CI !== "false");
}

export {
  checkFlag,
  check,
  refresh,
  install,
  isNewerVersion
};
