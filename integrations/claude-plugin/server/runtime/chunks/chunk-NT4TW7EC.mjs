import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  bridgeAddress
} from "./chunk-ST7NIG4G.mjs";
import {
  CliError
} from "./chunk-MKNQNQAK.mjs";

// src/connections.ts
import { constants } from "node:fs";
import {
  link,
  lstat,
  mkdir,
  open,
  realpath,
  readdir,
  unlink,
  writeFile
} from "node:fs/promises";
import { randomUUID } from "node:crypto";
import os from "node:os";
import path from "node:path";
function connectionDirectory(env) {
  if (env.IRORI_CLI_CONFIG_DIR) return path.resolve(env.IRORI_CLI_CONFIG_DIR);
  const base = process.platform === "win32" ? env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local") : env.XDG_STATE_HOME || path.join(os.homedir(), ".local", "state");
  return path.join(base, "irori-cli");
}
function fileName(directory, name) {
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}$/.test(name))
    throw new CliError(
      "USAGE",
      "Connection names use 1\u201364 letters, numbers, underscores or hyphens."
    );
  return path.join(directory, `${name}.json`);
}
function privateMode(info) {
  if (process.platform !== "win32" && ((info.mode & 63) !== 0 || info.uid !== process.getuid()))
    throw new CliError(
      "CONNECTION",
      "Connection storage must be owned by you and private to your user."
    );
}
async function canonicalDirectory(directory) {
  const canonical = await realpath(directory);
  privateMode(await lstat(canonical));
  return canonical;
}
async function directoryReady(directory, create = false) {
  if (create) await mkdir(directory, { recursive: true, mode: 448 });
  let info;
  try {
    info = await lstat(directory);
  } catch (error) {
    if (error.code === "ENOENT") return void 0;
    throw error;
  }
  if (!info.isDirectory() || info.isSymbolicLink())
    throw new CliError(
      "CONNECTION",
      "Connection storage must be a directory, not a link."
    );
  privateMode(info);
  return canonicalDirectory(directory);
}
async function readConnection(directory, name) {
  const data = await readConnectionData(
    directory,
    name
  );
  if (!data || data.version !== 1 || typeof data.address !== "string" || typeof data.cwd !== "string" || !path.isAbsolute(data.cwd) || typeof data.createdAt !== "string")
    throw new CliError(
      "CONNECTION",
      "The connection file is invalid or is not a legacy run connection."
    );
  bridgeAddress(data.address);
  return data;
}
async function readConnectionData(directory, name) {
  return readConnectionFile(fileName(directory, name));
}
async function readConnectionFile(file) {
  if (!path.isAbsolute(file))
    throw new CliError("USAGE", "A connection file must be an absolute path.");
  const directory = path.dirname(file);
  const name = path.basename(file);
  const canonical = await directoryReady(directory);
  if (!canonical)
    throw new CliError(
      "CONNECTION",
      `No saved connection named "${name}" on this computer. Create a desktop connection in irori on this computer or save an active agent-run bridge.`
    );
  let handle;
  try {
    const canonicalFile = path.join(canonical, name);
    if (!(await lstat(canonicalFile)).isFile())
      throw Error("Not a regular file.");
    handle = await open(
      canonicalFile,
      constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0) | (constants.O_NONBLOCK ?? 0)
    );
  } catch {
    throw new CliError(
      "CONNECTION",
      `Cannot open connection "${name}" on this computer. Create a desktop connection in irori on this computer or save an active agent-run bridge.`
    );
  }
  try {
    const info = await handle.stat();
    if (!info.isFile() || info.size > 16384)
      throw new CliError("CONNECTION", "The connection file is invalid.");
    privateMode(info);
    try {
      return JSON.parse(await handle.readFile("utf8"));
    } catch {
      throw new CliError("CONNECTION", "The connection file is invalid JSON.");
    }
  } finally {
    await handle.close();
  }
}
async function saveConnection(directory, name, connection, signal) {
  fileName(directory, name);
  bridgeAddress(connection.address);
  const checkCancelled = () => {
    if (signal?.aborted)
      throw new CliError(
        "CANCELLED",
        "Cancelled before saving the connection."
      );
  };
  checkCancelled();
  const canonical = await directoryReady(directory, true);
  const file = fileName(canonical, name);
  const staging = path.join(canonical, `.${randomUUID()}.json`);
  try {
    await writeFile(staging, JSON.stringify(connection) + "\n", {
      mode: 384,
      flag: "wx"
    });
    checkCancelled();
    try {
      await link(staging, file);
    } catch (error) {
      if (error.code === "EEXIST")
        throw new CliError(
          "USAGE",
          `Connection "${name}" already exists. Remove it explicitly before saving another run.`
        );
      throw error;
    }
  } finally {
    await unlink(staging).catch(() => {
    });
  }
  if (signal?.aborted) {
    await unlink(file);
    checkCancelled();
  }
}
async function listConnections(directory) {
  const canonical = await directoryReady(directory);
  if (!canonical) return [];
  return (await readdir(canonical)).filter((file) => /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}\.json$/.test(file)).map((file) => file.slice(0, -5)).sort();
}
async function removeConnection(directory, name) {
  fileName(directory, name);
  const canonical = await directoryReady(directory);
  if (!canonical)
    throw new CliError("CONNECTION", `No saved connection named "${name}".`);
  try {
    await unlink(fileName(canonical, name));
  } catch (error) {
    if (error.code === "ENOENT")
      throw new CliError("CONNECTION", `No saved connection named "${name}".`);
    throw error;
  }
}

export {
  connectionDirectory,
  readConnection,
  readConnectionData,
  readConnectionFile,
  saveConnection,
  listConnections,
  removeConnection
};
