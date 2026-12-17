import { createHash } from 'node:crypto';
import { builtinModules } from 'node:module';
import {
  readFile,
  readdir,
  mkdir,
  lstat,
  rm,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, version as esbuildVersion } from 'esbuild';

const repository = fileURLToPath(new URL('../', import.meta.url));
export const claudePluginDirectory = path.join(
  repository,
  'integrations/claude-plugin',
);
const runtime = path.join(claudePluginDirectory, 'server/runtime');
const entry = 'src/claude-plugin-runtime.ts';
const stampFile = 'BUILD.json';
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');
const lf = (bytes) =>
  Buffer.from(Buffer.from(bytes).toString('utf8').replace(/\r\n/g, '\n'));
const normalized = (value) => value.split(path.sep).join('/');
const builtins = new Set(
  builtinModules.map((name) => name.replace(/^node:/, '')),
);
const inside = (root, file) => {
  const relative = path.relative(root, file);
  return (
    !path.isAbsolute(relative) &&
    relative !== '..' &&
    !relative.startsWith(`..${path.sep}`)
  );
};

async function checkRuntimeDirectories() {
  for (const directory of [
    claudePluginDirectory,
    path.join(claudePluginDirectory, 'server'),
    runtime,
  ]) {
    try {
      const info = await lstat(directory);
      if (!info.isDirectory() || info.isSymbolicLink())
        throw Error(
          'Claude plugin build directories must be ordinary directories.',
        );
    } catch (error) {
      if (error.code !== 'ENOENT' || directory !== runtime) throw error;
    }
  }
}

async function filesIn(directory, prefix = '') {
  const result = [];
  for (const entry of await readdir(path.join(directory, prefix), {
    withFileTypes: true,
  })) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isSymbolicLink())
      throw Error(`Plugin entries must be ordinary files: ${relative}`);
    if (entry.isDirectory())
      result.push(...(await filesIn(directory, relative)));
    else if (entry.isFile()) result.push(relative);
    else throw Error(`Plugin entries must be ordinary files: ${relative}`);
  }
  return result.sort();
}

/** Two passes keep the auditable ESM graph within the directory's review limits. */
async function compile() {
  const pkg = JSON.parse(
    await readFile(path.join(repository, 'package.json'), 'utf8'),
  );
  const options = {
    absWorkingDir: repository,
    bundle: true,
    format: 'esm',
    platform: 'node',
    target: 'node24',
    splitting: true,
    minify: false,
    legalComments: 'eof',
    outdir: runtime,
    outExtension: { '.js': '.mjs' },
    chunkNames: 'chunks/chunk-[hash]',
    metafile: true,
    write: false,
    logLevel: 'silent',
    define: { IRORI_PLUGIN_VERSION: JSON.stringify(pkg.version) },
    banner: {
      js: "import { createRequire as __iroriCreateRequire } from 'node:module'; const require = __iroriCreateRequire(import.meta.url);",
    },
    plugins: [
      {
        name: 'irori-sdk-validator',
        setup(context) {
          context.onResolve(
            { filter: /^@modelcontextprotocol\/server\/_shims$/ },
            () => ({
              path: path.join(repository, 'scripts/claude-validator.mjs'),
            }),
          );
        },
      },
    ],
  };
  const initial = await build({
    ...options,
    entryPoints: [{ in: entry, out: 'index' }],
  });
  const inputs = Object.keys(initial.metafile.inputs).sort();
  for (const input of inputs)
    if (!inside(repository, path.resolve(repository, input)))
      throw Error(
        'The plugin may bundle only its owning repository and locked dependencies.',
      );
  const modules = inputs.filter((input) => normalized(input) !== entry);
  const compiled = await build({
    ...options,
    entryPoints: [
      { in: entry, out: 'index' },
      ...modules.map((input, index) => ({
        in: input,
        out: `modules/module-${String(index).padStart(3, '0')}`,
      })),
    ],
  });
  if (compiled.warnings.length)
    throw Error('The Claude plugin build must have no bundler warnings.');
  for (const output of Object.values(compiled.metafile.outputs)) {
    for (const imported of output.imports) {
      if (
        imported.external &&
        !builtins.has(imported.path.replace(/^node:/, ''))
      )
        throw Error(
          `Plugin runtime has an external dependency: ${imported.path}`,
        );
    }
  }
  const files = new Map();
  for (const output of compiled.outputFiles) {
    if (!inside(runtime, output.path))
      throw Error('Plugin build escaped its runtime directory.');
    const relative = normalized(path.relative(runtime, output.path));
    if (output.contents.length >= 256 * 1024)
      throw Error(
        `Plugin runtime exceeds the per-file audit budget: ${relative}`,
      );
    files.set(relative, output.contents);
  }
  const sources = await Promise.all(
    Object.keys(compiled.metafile.inputs)
      .sort()
      .map(async (input) => ({
        path: normalized(input),
        sha256: sha256(lf(await readFile(path.resolve(repository, input)))),
      })),
  );
  const provenance = {
    format: 1,
    cliVersion: pkg.version,
    esbuildVersion,
    jsonSchemaValidator: 'SDK CfWorkerJsonSchemaValidator (2020-12)',
    minified: false,
    sourceNormalization: 'UTF-8 LF',
    inputs: sources,
    outputs: [...files]
      .map(([path, bytes]) => ({ path, sha256: sha256(bytes) }))
      .sort((a, b) => a.path.localeCompare(b.path, 'en')),
  };
  files.set(stampFile, Buffer.from(JSON.stringify(provenance, null, 2) + '\n'));
  return files;
}

/** Include the licenses of every package whose source enters the runtime. */
async function notices(inputPaths) {
  const roots = new Map();
  for (const input of inputPaths) {
    let folder = path.dirname(path.resolve(repository, input));
    while (inside(repository, folder)) {
      try {
        const pkg = JSON.parse(
          await readFile(path.join(folder, 'package.json'), 'utf8'),
        );
        if (pkg.name && pkg.version) {
          roots.set(`${pkg.name}@${pkg.version}`, folder);
          break;
        }
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
      }
      const parent = path.dirname(folder);
      if (parent === folder) break;
      folder = parent;
    }
  }
  const sections = [];
  for (const [name, folder] of [...roots].sort(([a], [b]) =>
    a.localeCompare(b, 'en'),
  )) {
    const licenseFiles = (await readdir(folder)).filter((name) =>
      /^(?:licen[cs]e|copying|notice)(?:\.|$)/i.test(name),
    );
    if (!licenseFiles.length)
      throw Error(`Missing dependency license text: ${name}`);
    const texts = [];
    for (const license of licenseFiles.sort()) {
      if (!(await lstat(path.join(folder, license))).isFile()) continue;
      texts.push(
        lf(await readFile(path.join(folder, license))).toString('utf8'),
      );
    }
    if (!texts.length) throw Error(`Missing dependency license text: ${name}`);
    sections.push(`## ${name}\n\n${texts.join('\n\n').trim()}\n`);
  }
  return Buffer.from(
    '# Bundled runtime licenses\n\nGenerated from the locked source packages; preserve these notices.\n\n' +
      sections.join('\n'),
  );
}

export async function validateClaudePlugin() {
  await checkRuntimeDirectories();
  const manifest = JSON.parse(
    await readFile(
      path.join(claudePluginDirectory, '.claude-plugin/plugin.json'),
      'utf8',
    ),
  );
  const pkg = JSON.parse(
    await readFile(path.join(repository, 'package.json'), 'utf8'),
  );
  if (
    manifest.name !== 'irori' ||
    manifest.version !== pkg.version ||
    manifest.license !== 'MIT'
  )
    throw Error(
      'Claude plugin identity, license and version must match this release.',
    );
  // Claude's schema check accepts a well-formed source path even if it does
  // not exist. Keep the catalog pointed at the same folder we package and run.
  const marketplace = JSON.parse(
    await readFile(
      path.join(repository, '.claude-plugin/marketplace.json'),
      'utf8',
    ),
  );
  const entries = marketplace.plugins.filter(
    (item) => item.name === manifest.name,
  );
  const source =
    './' + normalized(path.relative(repository, claudePluginDirectory));
  if (
    marketplace.name !== 'irori-tools' ||
    entries.length !== 1 ||
    entries[0].source !== source
  )
    throw Error(
      `The irori-tools marketplace must list ${manifest.name} exactly once from ${source}.`,
    );
  const config = JSON.parse(
    await readFile(path.join(claudePluginDirectory, '.mcp.json'), 'utf8'),
  );
  if (
    JSON.stringify(config) !==
    JSON.stringify({
      mcpServers: {
        irori: {
          type: 'stdio',
          command: 'node',
          args: ['${CLAUDE_PLUGIN_ROOT}/server/main.mjs'],
        },
      },
    })
  )
    throw Error(
      'The Claude MCP entry must use the bundled launcher with no private configuration.',
    );
  const readme = await readFile(
    path.join(claudePluginDirectory, 'README.md'),
    'utf8',
  );
  if (
    readme
      .replace(/```[\s\S]*?```/g, '')
      .split(/\s+/)
      .filter(Boolean).length < 40 ||
    !readme.includes('Privacy Policy')
  )
    throw Error('Claude plugin needs a README with its privacy policy.');
  const files = await filesIn(claudePluginDirectory);
  if (files.length > 512)
    throw Error('Claude plugin exceeds its 512-file audit budget.');
  let bytes = 0;
  let largest = 0;
  for (const file of files) {
    if (
      file
        .split('/')
        .some(
          (part) => /[\\:*?"<>|\u0000-\u001f]/.test(part) || /[. ]$/.test(part),
        ) ||
      /^bin\/|(?:^|\/)node_modules\//.test(file)
    )
      throw Error(`Unsupported Claude plugin path: ${file}`);
    const data = await readFile(path.join(claudePluginDirectory, file));
    if (file === '.claude-plugin/icon.png') {
      if (
        data.length >= 2 * 1024 * 1024 ||
        data.length < 24 ||
        data.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a' ||
        data.readUInt32BE(16) !== data.readUInt32BE(20) ||
        data.readUInt32BE(16) < 512 ||
        data.readUInt32BE(16) > 2048
      )
        throw Error(
          'Claude listing icon must be a square PNG, 512–2048 px and smaller than 2 MiB.',
        );
    } else {
      if (data.length >= 256 * 1024)
        throw Error(`Claude plugin exceeds its per-file audit budget: ${file}`);
      new TextDecoder('utf-8', { fatal: true }).decode(data);
      if (data.includes(0))
        throw Error(`Claude plugin must contain inspectable text: ${file}`);
    }
    bytes += data.length;
    largest = Math.max(largest, data.length);
  }
  return {
    marketplace: `${manifest.name}@${marketplace.name}`,
    files: files.length,
    bytes,
    largestFileBytes: largest,
  };
}

export async function buildClaudePlugin({ check = false } = {}) {
  await checkRuntimeDirectories();
  const expected = await compile();
  const provenance = JSON.parse(
    Buffer.from(expected.get(stampFile)).toString('utf8'),
  );
  expected.set(
    'THIRD-PARTY-NOTICES.md',
    await notices(provenance.inputs.map((input) => input.path)),
  );
  let actual = [];
  try {
    actual = await filesIn(runtime);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  if (check) {
    if (
      actual.length !== expected.size ||
      actual.some((file) => !expected.has(file))
    )
      throw Error(
        'Claude plugin runtime is stale. Run npm run build:claude-plugin and commit it.',
      );
    for (const [file, bytes] of expected)
      if (
        !lf(await readFile(path.join(runtime, file))).equals(Buffer.from(bytes))
      )
        throw Error(
          `Claude plugin runtime is stale: ${file}. Run npm run build:claude-plugin.`,
        );
  } else {
    if (actual.length && !actual.includes(stampFile))
      throw Error('Refusing to replace an unowned runtime directory.');
    const old = actual.includes(stampFile)
      ? JSON.parse(await readFile(path.join(runtime, stampFile), 'utf8'))
      : undefined;
    const owned = new Set([
      stampFile,
      'THIRD-PARTY-NOTICES.md',
      ...(old?.outputs ?? []).map((item) => item.path),
    ]);
    for (const file of actual)
      if (!owned.has(file))
        throw Error(`Refusing to replace an unrelated runtime file: ${file}`);
    for (const [file, bytes] of expected) {
      const target = path.join(runtime, file);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, bytes);
    }
    for (const file of actual)
      if (!expected.has(file)) await rm(path.join(runtime, file));
  }
  return { mode: check ? 'check' : 'build', ...(await validateClaudePlugin()) };
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  try {
    if (process.argv.slice(2).some((arg) => arg !== '--check'))
      throw Error('Usage: node scripts/build-claude-plugin.mjs [--check]');
    process.stdout.write(
      JSON.stringify(
        await buildClaudePlugin({ check: process.argv.includes('--check') }),
        null,
        2,
      ) + '\n',
    );
  } catch (error) {
    process.stderr.write(
      (error instanceof Error ? error.message : 'Claude plugin build failed.') +
        '\n',
    );
    process.exitCode = 1;
  }
}
