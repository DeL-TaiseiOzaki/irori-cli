import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  cp,
  lstat,
  mkdir,
  mkdtemp,
  open,
  readdir,
  readFile,
  realpath,
  rm,
  writeFile,
} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { packExtension, v0_3 } from '@anthropic-ai/mcpb';
import { Validator } from '@cfworker/json-schema';
import { unzipSync, zipSync } from 'fflate';
import {
  buildClaudePlugin,
  claudePluginDirectory,
} from './build-claude-plugin.mjs';

const repository = fileURLToPath(new URL('../', import.meta.url));
const assets = path.join(repository, 'integrations');
const help =
  'Usage: npm run build:integrations -- [--out <directory>] [--offline]\n\nRequires npm run build first. Default output: contents/work/integrations.\nProduction dependencies are installed from the exact lockfile; --offline requires a populated output cache.\nExisting archives are never overwritten. No client settings are installed.\n';
const readJson = async (file) => JSON.parse(await readFile(file, 'utf8'));
const contains = (parent, child) => {
  const relative = path.relative(parent, child);
  return (
    relative === '' ||
    (!relative.startsWith(`..${path.sep}`) &&
      relative !== '..' &&
      !path.isAbsolute(relative))
  );
};

/** In addition to JSON Schema, enforce the portable format's executable/path semantics. */
export function validatePortableMcp(config) {
  for (const server of Object.values(config.mcpServers)) {
    if (server.type !== 'stdio')
      throw Error('This integration must use stdio MCP.');
    if (
      !/^[a-zA-Z0-9_.-]+$/.test(server.command) &&
      !(
        server.command.startsWith('./') &&
        !server.command.includes('..') &&
        !server.command.includes('${')
      )
    )
      throw Error(
        'Portable MCP commands must be a bare executable or a contained ./ path.',
      );
    if (server.cwd !== '${PLUGIN_ROOT}')
      throw Error('The MCP working directory must be the plugin root.');
  }
}

export async function validateManifests(claude, plugin, mcp) {
  v0_3.McpbManifestSchema.parse(claude);
  for (const [name, value] of [
    ['plugin', plugin],
    ['mcp', mcp],
  ]) {
    const schema = await readJson(
      path.join(assets, 'schemas', `${name}-1.0.0.json`),
    );
    const result = new Validator(schema, '2020-12', false).validate(value);
    if (!result.valid)
      throw Error(`Invalid ${name} manifest: ${JSON.stringify(result.errors)}`);
  }
  validatePortableMcp(mcp);
}

async function outputDirectory(value) {
  const resolved = path.resolve(value);
  const canonicalRepository = await realpath(repository);
  const temporary = await realpath(os.tmpdir());
  const check = (candidate) => {
    if (
      contains(candidate, canonicalRepository) ||
      contains(temporary, candidate) ||
      (contains(canonicalRepository, candidate) &&
        !contains(
          path.join(canonicalRepository, 'contents', 'work'),
          candidate,
        ))
    )
      throw Error(
        'Choose an output task directory outside source files and the system temporary directory.',
      );
  };
  check(resolved);
  // Resolve the nearest existing ancestor before mkdir, including aliases into source.
  let ancestor = resolved;
  const missing = [];
  while (true) {
    try {
      check(path.join(await realpath(ancestor), ...missing));
      break;
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      missing.unshift(path.basename(ancestor));
      ancestor = path.dirname(ancestor);
    }
  }
  await mkdir(resolved, { recursive: true, mode: 0o700 });
  if ((await lstat(resolved)).isSymbolicLink())
    throw Error('The output directory must not be a symbolic link.');
  const canonical = await realpath(resolved);
  check(canonical);
  return canonical;
}

async function installProduction(runtime, output, offline) {
  const npmCli = process.env.npm_execpath;
  if (!npmCli || !/\.(?:c?js|mjs)$/.test(npmCli))
    throw Error(
      'Run this builder through npm run build:integrations so the installed npm CLI is available.',
    );
  const temporary = path.join(output, '.npm-temp');
  await mkdir(temporary, { recursive: true, mode: 0o700 });
  const args = [
    npmCli,
    'ci',
    '--omit=dev',
    '--ignore-scripts',
    '--no-audit',
    '--no-fund',
    '--cache',
    path.join(output, '.npm-cache'),
  ];
  if (offline) args.push('--offline');
  await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, args, {
      cwd: runtime,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: {
        ...process.env,
        TMPDIR: temporary,
        TMP: temporary,
        TEMP: temporary,
        npm_config_update_notifier: 'false',
        npm_config_ignore_scripts: 'true',
      },
    });
    let report = '';
    for (const stream of [child.stdout, child.stderr])
      stream.setEncoding('utf8').on('data', (chunk) => {
        report = (report + chunk).slice(-8192);
      });
    child.on('error', reject);
    child.on('close', (code) =>
      code === 0
        ? resolve()
        : reject(
            Error(
              `Production dependency installation failed (${code}):\n${report}`,
            ),
          ),
    );
  });
}

async function addFiles(files, directory, prefix, normalizeText = false) {
  const visit = async (relative = '') => {
    const entries = await readdir(path.join(directory, relative), {
      withFileTypes: true,
    });
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      const file = path.join(relative, entry.name);
      if (entry.isDirectory()) await visit(file);
      else if (entry.isFile()) {
        const name = [prefix, file.split(path.sep).join('/')]
          .filter(Boolean)
          .join('/');
        const bytes = await readFile(path.join(directory, file));
        files[name] =
          normalizeText && !name.endsWith('.png')
            ? Buffer.from(bytes.toString('utf8').replace(/\r\n/g, '\n'))
            : bytes;
      } else throw Error(`Cannot package a non-regular file: ${file}`);
    }
  };
  await visit();
}

export async function buildIntegrations({
  out = 'contents/work/integrations',
  offline = false,
} = {}) {
  const pkg = await readJson(path.join(repository, 'package.json'));
  const lock = await readJson(path.join(repository, 'package-lock.json'));
  if (
    lock.version !== pkg.version ||
    JSON.stringify(lock.packages[''].dependencies) !==
      JSON.stringify(pkg.dependencies)
  )
    throw Error('package.json and the production lockfile must agree.');
  await lstat(path.join(repository, 'dist', 'main.js')).catch(() => {
    throw Error(
      'Build the CLI with npm run build before packaging integrations.',
    );
  });
  const claude = await readJson(
    path.join(assets, 'claude-desktop', 'manifest.json'),
  );
  const plugin = await readJson(path.join(assets, 'chatgpt', 'plugin.json'));
  const mcp = await readJson(path.join(assets, 'chatgpt', 'mcp.json'));
  claude.version = plugin.version = pkg.version;
  if (claude.compatibility.runtimes.node !== pkg.engines.node)
    throw Error('The MCPB Node range must match the CLI.');
  await validateManifests(claude, plugin, mcp);
  // The directory installs tracked source, so packaging must never repair a
  // missing or stale runtime implicitly.
  await buildClaudePlugin({ check: true });
  const output = await outputDirectory(out);
  const names = [
    `irori-jobs-${pkg.version}.mcpb`,
    `irori-chatgpt-${pkg.version}.zip`,
    `irori-claude-${pkg.version}.zip`,
  ];
  // Reserve exact filenames atomically; another build or an existing artifact is preserved.
  const reserved = [];
  let staging;
  try {
    for (const name of names) {
      const file = path.join(output, name);
      const handle = await open(file, 'wx', 0o600);
      reserved.push(file);
      await handle.close();
    }
    staging = await mkdtemp(path.join(output, '.build-'));
    const claudeDir = path.join(staging, 'claude');
    const runtime = path.join(claudeDir, 'server');
    await mkdir(runtime, { recursive: true });
    await cp(
      path.join(repository, 'package.json'),
      path.join(runtime, 'package.json'),
    );
    await cp(
      path.join(repository, 'package-lock.json'),
      path.join(runtime, 'package-lock.json'),
    );
    await installProduction(runtime, output, offline);
    await cp(path.join(repository, 'dist'), path.join(runtime, 'dist'), {
      recursive: true,
    });
    await cp(
      path.join(assets, 'shared', 'start.cjs'),
      path.join(runtime, 'start.cjs'),
    );
    await cp(path.join(repository, 'LICENSE'), path.join(runtime, 'LICENSE'));
    const runtimePkg = {
      name: pkg.name,
      version: pkg.version,
      type: pkg.type,
      license: pkg.license,
      engines: pkg.engines,
      dependencies: pkg.dependencies,
    };
    await writeFile(
      path.join(runtime, 'package.json'),
      JSON.stringify(runtimePkg, null, 2) + '\n',
    );
    await rm(path.join(runtime, 'package-lock.json'));
    // Binaries are never executed; .bin links are not needed by the stdio entry point.
    await rm(path.join(runtime, 'node_modules', '.bin'), {
      recursive: true,
      force: true,
    });
    await rm(path.join(runtime, 'node_modules', '.package-lock.json'), {
      force: true,
    });
    await writeFile(
      path.join(claudeDir, 'manifest.json'),
      JSON.stringify(claude, null, 2) + '\n',
    );
    const packed = await packExtension({
      extensionPath: claudeDir,
      outputPath: reserved[0],
      silent: true,
    });
    if (!packed) throw Error('Official MCPB packaging failed.');
    // Reuse the same validated runtime payload without another installation or filesystem copy.
    const files = unzipSync(await readFile(reserved[0]));
    delete files['manifest.json'];
    files['plugin.json'] = Buffer.from(JSON.stringify(plugin, null, 2) + '\n');
    files['mcp.json'] = Buffer.from(JSON.stringify(mcp, null, 2) + '\n');
    await addFiles(files, path.join(assets, 'chatgpt', 'skills'), 'skills');
    await writeFile(
      reserved[1],
      zipSync(files, { level: 9, mtime: new Date('2020-01-01T00:00:00Z') }),
    );
    const claudePlugin = {};
    await addFiles(claudePlugin, claudePluginDirectory, '', true);
    await writeFile(
      reserved[2],
      zipSync(claudePlugin, {
        level: 9,
        mtime: new Date('2020-01-01T00:00:00Z'),
      }),
    );
    const result = [];
    for (const file of reserved) {
      const bytes = await readFile(file);
      result.push({
        file: path.basename(file),
        bytes: bytes.length,
        sha256: createHash('sha256').update(bytes).digest('hex'),
      });
    }
    reserved.length = 0;
    return result;
  } finally {
    for (const file of reserved) await rm(file, { force: true });
    if (staging) await rm(staging, { recursive: true, force: true });
  }
}

async function main(argv) {
  const options = {};
  for (let index = 0; index < argv.length; index++) {
    const flag = argv[index];
    if (flag === '--help' || flag === '-h') {
      process.stdout.write(help);
      return;
    }
    if (flag === '--offline') options.offline = true;
    else if (
      flag === '--out' &&
      argv[index + 1] &&
      !argv[index + 1].startsWith('-')
    )
      options.out = argv[++index];
    else throw Error(`Unknown or incomplete packaging option: ${flag}`);
  }
  const result = await buildIntegrations(options);
  process.stdout.write(JSON.stringify(result, null, 2) + '\n');
}

if (
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)
)
  main(process.argv.slice(2)).catch((error) => {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = 1;
  });
