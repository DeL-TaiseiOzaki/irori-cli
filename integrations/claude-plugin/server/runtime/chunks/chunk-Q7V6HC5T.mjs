import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);
import {
  desktopInfo,
  request
} from "./chunk-ZNFH2ANR.mjs";
import {
  CliError
} from "./chunk-MKNQNQAK.mjs";
import {
  external_exports
} from "./chunk-JC6HOKBZ.mjs";

// src/storage.ts
var layer = external_exports.enum(["schema", "Knowledge_Base", "contents"]);
var filePath = external_exports.string().min(1).max(2048);
var fileText = external_exports.string().max(131072);
var fileHash = external_exports.string().regex(/^[a-f0-9]{64}$/);
var vaultsReply = external_exports.object({
  version: external_exports.literal(1),
  vaults: external_exports.array(
    external_exports.object({
      scopeId: external_exports.string(),
      name: external_exports.string(),
      layers: external_exports.array(external_exports.enum(["Knowledge_Base", "contents"])),
      knowledgeRoot: external_exports.string().optional(),
      contentRoots: external_exports.array(external_exports.string())
    })
  )
});
var entriesReply = external_exports.object({
  version: external_exports.literal(1),
  scopeId: external_exports.string(),
  path: external_exports.string(),
  entries: external_exports.array(
    external_exports.object({
      path: external_exports.string(),
      name: external_exports.string(),
      directory: external_exports.boolean(),
      layer,
      note: external_exports.boolean(),
      blocked: external_exports.string().optional(),
      writable: external_exports.boolean().optional()
    })
  ),
  nextOffset: external_exports.number().int().nonnegative().optional()
});
var documentReply = external_exports.object({
  version: external_exports.literal(1),
  document: external_exports.object({
    scopeId: external_exports.string(),
    path: external_exports.string(),
    text: external_exports.string(),
    hash: fileHash,
    layer,
    readOnly: external_exports.boolean(),
    hasDraft: external_exports.boolean()
  })
});
var searchReply = external_exports.object({
  version: external_exports.literal(1),
  search: external_exports.object({
    scopeId: external_exports.string(),
    query: external_exports.string(),
    layer: external_exports.literal("Knowledge_Base"),
    hits: external_exports.array(
      external_exports.object({
        path: external_exports.string(),
        line: external_exports.number().int().positive(),
        preview: external_exports.string(),
        label: external_exports.string().optional(),
        column: external_exports.number().int().nonnegative().optional()
      })
    ),
    scannedFiles: external_exports.number().int().nonnegative(),
    skippedFiles: external_exports.number().int().nonnegative(),
    incomplete: external_exports.boolean()
  })
});
async function prepare(options, capability, vault) {
  const started = Date.now();
  const { info } = await desktopInfo(options);
  if (!info.capabilities?.includes(capability))
    throw new CliError(
      "COMMAND",
      "This desktop does not support the requested storage operation. Use irori 0.3.56 or later with a storage connection."
    );
  let scopeId;
  if (vault !== void 0) {
    const exact = info.vaults.filter((entry) => entry.scopeId === vault);
    const matches = exact.length ? exact : info.vaults.filter((entry) => entry.name === vault);
    if (matches.length !== 1)
      throw new CliError(
        "USAGE",
        matches.length ? "That vault name is ambiguous. Use its granted vault ID." : "That vault is not available to this connection. Use vaults list to see its granted vaults."
      );
    scopeId = matches[0].scopeId;
    if (!info.connection.fileAccess || info.connection.fileAccess === "none")
      throw new CliError(
        "COMMAND",
        "This connection permits vault metadata only. Create a connection with file access in irori Settings \u2192 External tools."
      );
    if (capability === "files.write" && info.connection.fileAccess !== "read-write")
      throw new CliError(
        "COMMAND",
        "This connection can read files but cannot edit Knowledge notes."
      );
  }
  const remaining = options.timeout > 0 ? options.timeout - (Date.now() - started) / 1e3 : 0;
  if (options.timeout > 0 && remaining <= 0)
    throw new CliError(
      "CONNECTION",
      "Timed out checking the connection before the storage operation."
    );
  return { options: { ...options, timeout: remaining }, scopeId };
}
async function listVaults(options) {
  const prepared = await prepare(options, "vaults.list");
  return request(
    prepared.options,
    "GET",
    "/v1/vaults",
    vaultsReply,
    void 0,
    true
  );
}
async function listFiles(options, vault, path, limit, offset) {
  const prepared = await prepare(options, "files.list", vault);
  return request(
    prepared.options,
    "POST",
    "/v1/files/list",
    entriesReply,
    { scopeId: prepared.scopeId, path, limit, offset },
    true
  );
}
async function readFile(options, vault, path) {
  const prepared = await prepare(options, "files.read", vault);
  return request(
    prepared.options,
    "POST",
    "/v1/files/read",
    documentReply,
    { scopeId: prepared.scopeId, path },
    true
  );
}
async function searchFiles(options, vault, query, limit) {
  const prepared = await prepare(options, "files.search", vault);
  return request(
    prepared.options,
    "POST",
    "/v1/files/search",
    searchReply,
    { scopeId: prepared.scopeId, query, limit },
    true
  );
}
async function writeFile(options, vault, path, text, ifHash, create) {
  if (create === (ifHash !== void 0))
    throw new CliError(
      "USAGE",
      "Choose exactly one of --create or --if-hash <hash>. Read the saved file before updating it."
    );
  if (Buffer.byteLength(text, "utf8") > 128 * 1024 || text.includes("\0"))
    throw new CliError(
      "USAGE",
      "Supply UTF-8 text up to 128 KiB without NUL characters."
    );
  const prepared = await prepare(options, "files.write", vault);
  return request(
    prepared.options,
    "POST",
    "/v1/files/write",
    documentReply,
    {
      scopeId: prepared.scopeId,
      path,
      text,
      expectedHash: create ? null : ifHash
    },
    true
  );
}

export {
  filePath,
  fileText,
  fileHash,
  vaultsReply,
  entriesReply,
  documentReply,
  searchReply,
  listVaults,
  listFiles,
  readFile,
  searchFiles,
  writeFile
};
