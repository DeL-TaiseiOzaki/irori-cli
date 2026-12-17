import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  isNewerVersion
} from "./chunk-BT6PMI3V.mjs";
import {
  __export
} from "./chunk-MROLDOL3.mjs";

// node_modules/incur/dist/Binary.js
var Binary_exports = {};
__export(Binary_exports, {
  applyFlag: () => applyFlag,
  github: () => github,
  handleArgv: () => handleArgv,
  name: () => name,
  target: () => target,
  version: () => version
});
import * as childProcess from "node:child_process";
import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import * as util from "node:util";
import * as zlib from "node:zlib";
var githubApi = "https://api.github.com";
var requestTimeout = 1e4;
var downloadTimeout = 12e4;
var handoffTimeout = 6e4;
var gunzip2 = util.promisify(zlib.gunzip);
var applyFlag = "--incur-binary-apply";
var name = typeof __INCUR_BINARY_NAME__ === "string" && __INCUR_BINARY_NAME__ ? __INCUR_BINARY_NAME__ : void 0;
var target = typeof __INCUR_BINARY_TARGET__ === "string" && __INCUR_BINARY_TARGET__ ? __INCUR_BINARY_TARGET__ : void 0;
var version = typeof __INCUR_BINARY_VERSION__ === "string" && __INCUR_BINARY_VERSION__ ? __INCUR_BINARY_VERSION__ : void 0;
function github(options) {
  if (!name || !target || !version)
    return {};
  if (!isRepository(options.repository))
    throw new Error(`Invalid GitHub repository '${options.repository}'. Expected 'owner/name'.`);
  const binaryName = name;
  const binaryTarget = target;
  const binaryVersion = version;
  const assetName = releaseAssetName(binaryName, binaryTarget);
  return {
    async check(context) {
      const releases = await fetchReleases(options.repository);
      return selectRelease(releases, context.current, assetName)?.version;
    },
    ...process.platform === "win32" ? { deferred: true } : void 0,
    async install(context) {
      const releases = await fetchReleases(options.repository);
      const release = selectRelease(releases, context.current ?? binaryVersion, assetName);
      if (!release)
        throw new Error(`No compatible update is available for ${binaryName} ${binaryTarget}.`);
      await installRelease(release);
    }
  };
}
async function handleArgv(argv = process.argv.slice(2)) {
  if (argv[0] !== applyFlag) {
    if (process.platform === "win32" && name && target && version)
      await cleanupArtifacts(process.execPath);
    return false;
  }
  if (process.platform !== "win32")
    throw new Error(`${applyFlag} is only supported on Windows.`);
  if (argv.length !== 2 || !argv[1])
    throw new Error(`Invalid ${applyFlag} arguments.`);
  const parent = Number(argv[1]);
  if (!Number.isSafeInteger(parent) || parent <= 0)
    throw new Error(`Invalid ${applyFlag} arguments.`);
  await applyWindowsUpdate(parent);
  return true;
}
function isRepository(repository) {
  const [owner, name2, extra] = repository.split("/");
  if (!owner || !name2 || extra)
    return false;
  if (owner === "." || owner === ".." || name2 === "." || name2 === "..")
    return false;
  return /^[A-Za-z0-9_.-]+$/.test(owner) && /^[A-Za-z0-9_.-]+$/.test(name2);
}
function releaseAssetName(binaryName, binaryTarget) {
  const extension = binaryTarget.startsWith("windows-") ? ".exe" : "";
  return `${binaryName}-${binaryTarget}${extension}.gz`;
}
async function fetchReleases(repository) {
  const releases = [];
  let url = `${githubApi}/repos/${repository}/releases?per_page=100`;
  while (url) {
    const response = await fetch(url, {
      headers: {
        accept: "application/vnd.github+json",
        "user-agent": "incur",
        "x-github-api-version": "2022-11-28"
      },
      signal: AbortSignal.timeout(requestTimeout)
    });
    if (!response.ok)
      throw new Error(`GitHub release request failed with ${response.status} ${response.statusText}.`);
    const value = await response.json();
    if (!Array.isArray(value))
      throw new Error("GitHub returned invalid release metadata.");
    releases.push(...value.filter(isRelease));
    url = nextPage(response.headers.get("link"));
  }
  return releases;
}
function isRelease(value) {
  if (!value || typeof value !== "object")
    return false;
  const release = value;
  return Array.isArray(release.assets) && typeof release.draft === "boolean" && typeof release.prerelease === "boolean" && typeof release.tag_name === "string";
}
function nextPage(header) {
  if (!header)
    return void 0;
  for (const part of header.split(",")) {
    const match = part.trim().match(/^<([^>]+)>;\s*rel="next"$/);
    if (!match?.[1])
      continue;
    const url = new URL(match[1]);
    if (url.origin !== githubApi)
      throw new Error("GitHub returned an invalid pagination URL.");
    return url.href;
  }
  return void 0;
}
function selectRelease(releases, current, assetName) {
  let selected;
  for (const release of releases) {
    if (release.draft || release.prerelease || typeof release.published_at !== "string")
      continue;
    const releaseVersion = stableVersion(release.tag_name);
    if (!releaseVersion || !isNewerVersion(releaseVersion, current))
      continue;
    const asset = release.assets.find(isAssetNamed(assetName));
    if (!asset)
      continue;
    if (!selected || isNewerVersion(releaseVersion, selected.version))
      selected = { asset, version: releaseVersion };
  }
  return selected;
}
function stableVersion(tag) {
  const match = tag.match(/^(?:[vV]?|(?:@[A-Za-z0-9][A-Za-z0-9._~-]*\/)?[A-Za-z0-9][A-Za-z0-9._~-]*@)(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/);
  if (!match)
    return void 0;
  return `${match[1]}.${match[2]}.${match[3]}`;
}
function isAssetNamed(assetName) {
  return (value) => {
    if (!value || typeof value !== "object")
      return false;
    const asset = value;
    return asset.name === assetName && typeof asset.browser_download_url === "string" && (asset.digest === void 0 || asset.digest === null || typeof asset.digest === "string");
  };
}
async function installRelease(release) {
  const digest = parseDigest(release.asset.digest);
  if (!digest)
    throw new Error(`Release asset '${release.asset.name}' has no SHA-256 digest.`);
  const response = await fetch(release.asset.browser_download_url, {
    headers: {
      accept: "application/octet-stream",
      "user-agent": "incur"
    },
    redirect: "follow",
    signal: AbortSignal.timeout(downloadTimeout)
  });
  if (!response.ok)
    throw new Error(`Binary download failed with ${response.status} ${response.statusText}.`);
  const compressed = Buffer.from(await response.arrayBuffer());
  const actual = crypto.createHash("sha256").update(compressed).digest("hex");
  if (!crypto.timingSafeEqual(Buffer.from(actual, "hex"), Buffer.from(digest, "hex")))
    throw new Error(`SHA-256 digest mismatch for '${release.asset.name}'.`);
  const candidate = await decompress(compressed, release.asset.name);
  const paths = updatePaths(process.execPath);
  try {
    const mode = await executableMode(process.execPath);
    await fs.promises.writeFile(paths.staged, candidate, {
      flag: "wx",
      mode
    });
    await validateCandidate(paths.staged, release.version);
    if (process.platform === "win32")
      await startWindowsHandoff(paths);
    else
      await fs.promises.rename(paths.staged, process.execPath);
  } catch (error) {
    await remove(paths.staged);
    await remove(paths.helper);
    throw error;
  }
}
function parseDigest(digest) {
  const match = digest?.match(/^sha256:([0-9a-f]{64})$/i);
  return match?.[1]?.toLowerCase();
}
async function decompress(compressed, assetName) {
  try {
    return await gunzip2(compressed);
  } catch {
    throw new Error(`Release asset '${assetName}' is not valid gzip data.`);
  }
}
async function executableMode(file) {
  try {
    const stat = await fs.promises.stat(file);
    return stat.mode & 511;
  } catch {
    return 493;
  }
}
async function validateCandidate(file, expected) {
  const output = await execFile2(file, ["--version"]);
  if (output.trim() !== expected)
    throw new Error(`Downloaded binary reported version '${output.trim() || "unknown"}', expected '${expected}'.`);
}
function execFile2(command, args) {
  return new Promise((resolve2, reject) => {
    childProcess.execFile(command, args, { encoding: "utf8", timeout: requestTimeout }, (error, stdout, stderr) => {
      if (!error)
        return resolve2(stdout);
      reject(new Error(stderr.trim() || stdout.trim() || error.message));
    });
  });
}
function updatePaths(executable) {
  const id = crypto.randomUUID();
  const extension = executable.toLowerCase().endsWith(".exe") ? ".exe" : "";
  return {
    backup: `${executable}.incur-backup-${id}${extension}`,
    error: `${executable}.incur-error-${id}.txt`,
    helper: `${executable}.incur-handoff-${id}.exe`,
    parent: process.pid,
    staged: `${executable}.incur-new-${id}${extension}`,
    target: executable
  };
}
async function startWindowsHandoff(state) {
  await fs.promises.copyFile(state.target, state.helper, fs.constants.COPYFILE_EXCL);
  await new Promise((resolve2, reject) => {
    const child = childProcess.spawn(state.helper, [applyFlag, String(state.parent)], {
      detached: true,
      stdio: "ignore",
      windowsHide: true
    });
    child.once("error", reject);
    child.once("spawn", () => {
      child.unref();
      resolve2();
    });
  });
}
async function applyWindowsUpdate(parent) {
  const state = pathsFromHelper(process.execPath, parent);
  let backedUp = false;
  try {
    await waitForExit(parent);
    await fs.promises.rename(state.target, state.backup);
    backedUp = true;
    await fs.promises.rename(state.staged, state.target);
  } catch (error) {
    let failure = error;
    let recovery = `The installed executable remains at '${state.target}'.`;
    if (backedUp) {
      try {
        await fs.promises.rename(state.backup, state.target);
        backedUp = false;
        recovery = `The previous executable was restored to '${state.target}'.`;
      } catch (rollback) {
        try {
          await fs.promises.copyFile(state.backup, state.target, fs.constants.COPYFILE_EXCL);
          recovery = `The previous executable was copied back to '${state.target}', and its backup remains at '${state.backup}'.`;
        } catch (recovery2) {
          failure = new Error(`Binary update failed and '${state.target}' could not be restored. The previous executable remains at '${state.backup}': ${message(recovery2)}`, { cause: rollback });
        }
      }
    }
    await writeError(state, failure, recovery);
    throw failure;
  }
  await remove(state.backup);
  await remove(state.error);
  await remove(state.staged);
  await remove(state.helper);
}
function pathsFromHelper(helper, parent) {
  const absolute = path.resolve(helper);
  const match = absolute.match(/^(.*)\.incur-handoff-([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.exe$/i);
  if (!match?.[1] || !match[2])
    throw new Error("Invalid binary update handoff path.");
  const target2 = match[1];
  const extension = target2.toLowerCase().endsWith(".exe") ? ".exe" : "";
  return {
    backup: `${target2}.incur-backup-${match[2]}${extension}`,
    error: `${target2}.incur-error-${match[2]}.txt`,
    helper: absolute,
    parent,
    staged: `${target2}.incur-new-${match[2]}${extension}`,
    target: target2
  };
}
async function waitForExit(pid) {
  const deadline = Date.now() + handoffTimeout;
  while (isRunning(pid)) {
    if (Date.now() >= deadline)
      throw new Error(`Timed out waiting for update process ${pid} to exit.`);
    await delay(100);
  }
}
function isRunning(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code !== "ESRCH";
  }
}
function delay(duration) {
  return new Promise((resolve2) => setTimeout(resolve2, duration));
}
async function cleanupArtifacts(executable) {
  const directory = path.dirname(executable);
  const prefix = `${path.basename(executable)}.incur-handoff-`;
  try {
    const entries = await fs.promises.readdir(directory);
    await Promise.all(entries.filter((entry) => entry.startsWith(prefix) && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.exe$/i.test(entry.slice(prefix.length))).map((entry) => remove(path.join(directory, entry))));
  } catch {
  }
}
async function writeError(state, error, recovery) {
  const body = [
    `Binary update failed: ${message(error)}`,
    `Recovery: ${recovery}`,
    `Downloaded candidate: ${state.staged}`,
    `Previous executable backup: ${state.backup}`
  ].join("\n");
  try {
    await fs.promises.writeFile(state.error, `${body}
`, {
      flag: "wx",
      mode: 384
    });
  } catch {
  }
}
async function remove(file) {
  try {
    await fs.promises.unlink(file);
  } catch {
  }
}
function message(error) {
  return error instanceof Error ? error.message : String(error);
}

export {
  applyFlag,
  name,
  target,
  version,
  github,
  handleArgv,
  Binary_exports
};
