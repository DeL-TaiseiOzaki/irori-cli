import { z } from 'incur';
import { desktopInfo, request, type DesktopOptions } from './desktop.js';
import { CliError } from './errors.js';

const layer = z.enum(['schema', 'Knowledge_Base', 'contents']);
export const filePath = z.string().min(1).max(2048);
export const fileText = z.string().max(131072);
export const fileHash = z.string().regex(/^[a-f0-9]{64}$/);
export const vaultsReply = z.object({
  version: z.literal(1),
  vaults: z.array(
    z.object({
      scopeId: z.string(),
      name: z.string(),
      layers: z.array(z.enum(['Knowledge_Base', 'contents'])),
      knowledgeRoot: z.string().optional(),
      contentRoots: z.array(z.string()),
    }),
  ),
});
export const entriesReply = z.object({
  version: z.literal(1),
  scopeId: z.string(),
  path: z.string(),
  entries: z.array(
    z.object({
      path: z.string(),
      name: z.string(),
      directory: z.boolean(),
      layer,
      note: z.boolean(),
      blocked: z.string().optional(),
      writable: z.boolean().optional(),
    }),
  ),
  nextOffset: z.number().int().nonnegative().optional(),
});
export const documentReply = z.object({
  version: z.literal(1),
  document: z.object({
    scopeId: z.string(),
    path: z.string(),
    text: z.string(),
    hash: fileHash,
    layer,
    readOnly: z.boolean(),
    hasDraft: z.boolean(),
  }),
});
export const searchReply = z.object({
  version: z.literal(1),
  search: z.object({
    scopeId: z.string(),
    query: z.string(),
    layer: z.literal('Knowledge_Base'),
    hits: z.array(
      z.object({
        path: z.string(),
        line: z.number().int().positive(),
        preview: z.string(),
        label: z.string().optional(),
        column: z.number().int().nonnegative().optional(),
      }),
    ),
    scannedFiles: z.number().int().nonnegative(),
    skippedFiles: z.number().int().nonnegative(),
    incomplete: z.boolean(),
  }),
});

/** Resolve only advertised grants, sharing the deadline with the actual operation. */
async function prepare(
  options: DesktopOptions,
  capability: string,
  vault?: string,
) {
  const started = Date.now();
  const { info } = await desktopInfo(options);
  if (!info.capabilities?.includes(capability))
    throw new CliError(
      'COMMAND',
      'This desktop does not support the requested storage operation. Use irori 0.3.56 or later with a storage connection.',
    );
  let scopeId: string | undefined;
  if (vault !== undefined) {
    const exact = info.vaults.filter((entry) => entry.scopeId === vault);
    const matches = exact.length
      ? exact
      : info.vaults.filter((entry) => entry.name === vault);
    if (matches.length !== 1)
      throw new CliError(
        'USAGE',
        matches.length
          ? 'That vault name is ambiguous. Use its granted vault ID.'
          : 'That vault is not available to this connection. Use vaults list to see its granted vaults.',
      );
    scopeId = matches[0]!.scopeId;
    if (!info.connection.fileAccess || info.connection.fileAccess === 'none')
      throw new CliError(
        'COMMAND',
        'This connection permits vault metadata only. Create a connection with file access in irori Settings → External tools.',
      );
    if (
      capability === 'files.write' &&
      info.connection.fileAccess !== 'read-write'
    )
      throw new CliError(
        'COMMAND',
        'This connection can read files but cannot edit Knowledge notes.',
      );
  }
  const remaining =
    options.timeout > 0 ? options.timeout - (Date.now() - started) / 1000 : 0;
  if (options.timeout > 0 && remaining <= 0)
    throw new CliError(
      'CONNECTION',
      'Timed out checking the connection before the storage operation.',
    );
  return { options: { ...options, timeout: remaining }, scopeId };
}

export async function listVaults(options: DesktopOptions) {
  const prepared = await prepare(options, 'vaults.list');
  return request(
    prepared.options,
    'GET',
    '/v1/vaults',
    vaultsReply,
    undefined,
    true,
  );
}

export async function listFiles(
  options: DesktopOptions,
  vault: string,
  path: string,
  limit: number,
  offset: number,
) {
  const prepared = await prepare(options, 'files.list', vault);
  return request(
    prepared.options,
    'POST',
    '/v1/files/list',
    entriesReply,
    { scopeId: prepared.scopeId, path, limit, offset },
    true,
  );
}

export async function readFile(
  options: DesktopOptions,
  vault: string,
  path: string,
) {
  const prepared = await prepare(options, 'files.read', vault);
  return request(
    prepared.options,
    'POST',
    '/v1/files/read',
    documentReply,
    { scopeId: prepared.scopeId, path },
    true,
  );
}

export async function searchFiles(
  options: DesktopOptions,
  vault: string,
  query: string,
  limit: number,
) {
  const prepared = await prepare(options, 'files.search', vault);
  return request(
    prepared.options,
    'POST',
    '/v1/files/search',
    searchReply,
    { scopeId: prepared.scopeId, query, limit },
    true,
  );
}

export async function writeFile(
  options: DesktopOptions,
  vault: string,
  path: string,
  text: string,
  ifHash: string | undefined,
  create: boolean,
) {
  if (create === (ifHash !== undefined))
    throw new CliError(
      'USAGE',
      'Choose exactly one of --create or --if-hash <hash>. Read the saved file before updating it.',
    );
  if (Buffer.byteLength(text, 'utf8') > 128 * 1024 || text.includes('\0'))
    throw new CliError(
      'USAGE',
      'Supply UTF-8 text up to 128 KiB without NUL characters.',
    );
  const prepared = await prepare(options, 'files.write', vault);
  return request(
    prepared.options,
    'POST',
    '/v1/files/write',
    documentReply,
    {
      scopeId: prepared.scopeId,
      path,
      text,
      expectedHash: create ? null : ifHash,
    },
    true,
  );
}
