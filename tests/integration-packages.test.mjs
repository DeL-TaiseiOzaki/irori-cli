import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { createInterface } from 'node:readline';
import {
  mkdir,
  readFile,
  readdir,
  stat,
  symlink,
  writeFile,
} from 'node:fs/promises';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pathToFileURL } from 'node:url';
import { getMcpConfigForManifest } from '@anthropic-ai/mcpb';
import { unzipSync } from 'fflate';
import {
  buildIntegrations,
  validateManifests,
  validatePortableMcp,
} from '../scripts/package-integrations.mjs';
import { fixture } from './helpers.mjs';
import { toolData } from './mcp.mjs';

const repository = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const { supportsNode } = require('../integrations/shared/start.cjs');
const token = 'd'.repeat(64);
const expectedTools = [
  'irori_files_list',
  'irori_files_read',
  'irori_files_search',
  'irori_files_write',
  'irori_info',
  'irori_jobs_cancel',
  'irori_jobs_get',
  'irori_jobs_start',
  'irori_jobs_wait',
  'irori_vaults_list',
];
const json = (value) => JSON.parse(Buffer.from(value).toString('utf8'));

async function extract(entries, directory) {
  await mkdir(directory);
  for (const [name, data] of Object.entries(entries)) {
    assert.ok(
      !name.includes('\\') &&
        !name.startsWith('/') &&
        !name.split('/').includes('..'),
      `Safe archive entry: ${name}`,
    );
    const file = path.join(directory, name);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, data, { mode: 0o600 });
  }
}

async function subprocess(command, args, options = {}) {
  const child = spawn(command, args, {
    ...options,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stdout = '';
  let stderr = '';
  child.stdout.setEncoding('utf8').on('data', (value) => {
    stdout += value;
  });
  child.stderr.setEncoding('utf8').on('data', (value) => {
    stderr += value;
  });
  return await new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, stdout, stderr }));
  });
}

async function mcpSession(t, config, env) {
  const child = spawn(config.command, config.args, {
    cwd: config.cwd,
    env,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let stderr = '';
  child.stderr.setEncoding('utf8').on('data', (value) => {
    stderr += value;
  });
  const pending = new Map();
  let nextId = 0;
  const lines = createInterface({ input: child.stdout });
  lines.on('line', (line) => {
    let reply;
    try {
      reply = JSON.parse(line);
    } catch (error) {
      for (const item of pending.values()) item.reject(error);
      return;
    }
    const item = pending.get(reply.id);
    if (item) {
      pending.delete(reply.id);
      clearTimeout(item.timer);
      item.resolve(reply);
    }
  });
  const exited = new Promise((resolve) => child.on('close', resolve));
  child.on('error', (error) => {
    for (const item of pending.values()) item.reject(error);
  });
  t.after(async () => {
    child.stdin.end();
    const timer = setTimeout(() => child.kill('SIGKILL'), 3000);
    await exited;
    clearTimeout(timer);
    for (const item of pending.values()) {
      clearTimeout(item.timer);
      item.reject(Error('Bundled MCP process exited.'));
    }
  });
  const request = (method, params) =>
    new Promise((resolve, reject) => {
      const id = ++nextId;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(Error(`Bundled MCP ${method} timed out: ${stderr}`));
      }, 10000);
      pending.set(id, { resolve, reject, timer });
      child.stdin.write(
        JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n',
      );
    });
  const initialized = await request('initialize', {
    protocolVersion: '2024-11-05',
    capabilities: {},
    clientInfo: { name: 'integration-package-fixture', version: '1' },
  });
  assert.ok(initialized.result, JSON.stringify(initialized));
  assert.equal(initialized.result.serverInfo.version, '0.3.0');
  assert.match(initialized.result.instructions, /files search/);
  assert.match(initialized.result.instructions, /Knowledge/);
  assert.match(initialized.result.instructions, /hasDraft/);
  child.stdin.write(
    JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) +
      '\n',
  );
  return { request, stderr: () => stderr };
}

test('integration launcher supports precisely the CLI Node baseline, including rejecting Node 25', () => {
  for (const version of ['24.15.0', '24.15.1', '24.99.0', '26.0.0', '27.1.0'])
    assert.equal(supportsNode(version), true, version);
  for (const version of [
    '18.20.0',
    '22.20.0',
    '24.14.9',
    '25.0.0',
    '25.99.0',
    '26.0.0-rc.1',
    '',
    'not-a-version',
  ])
    assert.equal(supportsNode(version), false, version);
});

test('portable MCP validation catches command paths that JSON Schema alone permits', () => {
  for (const command of [
    '/opt/node',
    'C:\\node.exe',
    '${PLUGIN_ROOT}/node',
    'node --mcp',
    '../node',
  ])
    assert.throws(
      () =>
        validatePortableMcp({
          mcpServers: {
            irori: { type: 'stdio', command, cwd: '${PLUGIN_ROOT}' },
          },
        }),
      /bare executable/,
    );
});

test(
  'self-contained desktop archives run the installed stdio entry without repository dependencies',
  { timeout: 120000 },
  async (t) => {
    const root = await fixture(t);
    const output = path.join(root, 'artifacts');
    await mkdir(output);
    const unrelated = path.join(output, 'keep-me.txt');
    await writeFile(unrelated, 'Unrelated task evidence.');
    const built = await buildIntegrations({ out: output });
    assert.deepEqual(
      built.map((item) => item.file),
      [
        'irori-jobs-0.3.0.mcpb',
        'irori-chatgpt-0.3.0.zip',
        'irori-claude-0.3.0.zip',
      ],
    );
    assert.equal(await readFile(unrelated, 'utf8'), 'Unrelated task evidence.');
    for (const item of built) assert.match(item.sha256, /^[a-f0-9]{64}$/);
    const claudeEntries = unzipSync(
      await readFile(path.join(output, built[0].file)),
    );
    const chatgptEntries = unzipSync(
      await readFile(path.join(output, built[1].file)),
    );
    const nativeEntries = unzipSync(
      await readFile(path.join(output, built[2].file)),
    );
    const claude = path.join(root, 'Claude extracted with spaces');
    const chatgpt = path.join(root, 'ChatGPT extracted with spaces');
    const native = path.join(root, 'Claude plugin extracted with spaces');
    await extract(claudeEntries, claude);
    await extract(chatgptEntries, chatgpt);
    await extract(nativeEntries, native);
    const manifest = json(claudeEntries['manifest.json']);
    const plugin = json(chatgptEntries['plugin.json']);
    const mcp = json(chatgptEntries['mcp.json']);
    const nativeMcp = json(nativeEntries['.mcp.json']);
    await validateManifests(manifest, plugin, mcp);

    await t.test(
      'archives contain the compiled CLI, exact production packages and no local credentials or tooling',
      async () => {
        const lock = JSON.parse(
          await readFile(path.join(repository, 'package-lock.json'), 'utf8'),
        );
        for (const entries of [claudeEntries, chatgptEntries]) {
          assert.ok(entries['server/start.cjs'] && entries['server/LICENSE']);
          assert.deepEqual(
            Buffer.from(entries['server/dist/main.js']),
            await readFile(path.join(repository, 'dist', 'main.js')),
          );
          assert.equal(
            json(entries['server/package.json']).engines.node,
            '^24.15.0 || >=26.0.0',
          );
          assert.ok(!entries['server/node_modules/typescript/package.json']);
          assert.ok(
            !entries['server/node_modules/@anthropic-ai/mcpb/package.json'],
          );
          for (const [packagePath, record] of Object.entries(lock.packages)) {
            if (
              !packagePath.startsWith('node_modules/') ||
              record.dev ||
              record.optional
            )
              continue;
            const packaged = entries[`server/${packagePath}/package.json`];
            assert.ok(packaged, `Production package included: ${packagePath}`);
            assert.equal(json(packaged).version, record.version);
          }
          for (const [name, bytes] of Object.entries(entries)) {
            assert.doesNotMatch(
              name,
              /(?:^|\/)(?:\.npmrc|\.env|\.git|\.npm-cache|private-state)(?:\/|$)/,
            );
            const contents = Buffer.from(bytes).toString('utf8');
            assert.ok(
              !contents.includes(repository) &&
                !contents.includes(root) &&
                !contents.includes(token),
              name,
            );
          }
        }
        assert.equal(manifest.user_config.node_path.type, 'file');
        assert.equal(manifest.user_config.connection_file.required, true);
        assert.equal(
          plugin.extensions['com.openai'].requires_local_executor,
          true,
        );
        assert.ok(chatgptEntries['skills/irori-jobs/SKILL.md']);
        assert.deepEqual(mcp.mcpServers.irori.args.slice(1), [
          '--connection',
          'irori-chatgpt',
          '--mcp',
        ]);
      },
    );

    await t.test(
      'directory plugin contains auditable runtime and notices without install hooks or node_modules',
      async () => {
        const metadata = json(nativeEntries['.claude-plugin/plugin.json']);
        assert.equal(metadata.name, 'irori');
        assert.equal(metadata.version, '0.3.0');
        assert.deepEqual(metadata.network.hosts, ['127.0.0.1']);
        assert.ok(!metadata.userConfig);
        assert.ok(nativeEntries['skills/vaults/SKILL.md']);
        assert.ok(nativeEntries['server/runtime/index.mjs']);
        assert.match(
          Buffer.from(
            nativeEntries['server/runtime/THIRD-PARTY-NOTICES.md'],
          ).toString('utf8'),
          /MIT License|MIT LICENSE/,
        );
        assert.deepEqual(
          Buffer.from(nativeEntries.LICENSE),
          Buffer.from(
            (await readFile(path.join(repository, 'LICENSE'), 'utf8')).replace(
              /\r\n/g,
              '\n',
            ),
          ),
        );
        assert.ok(Object.keys(nativeEntries).length <= 512);
        for (const [name, bytes] of Object.entries(nativeEntries)) {
          assert.doesNotMatch(
            name,
            /(?:^|\/)(?:node_modules|bin|hooks|\.env|\.git)(?:\/|$)/,
          );
          if (name.endsWith('.png')) continue;
          assert.ok(bytes.length < 256 * 1024, name);
          const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
          assert.ok(
            !text.includes(repository) &&
              !text.includes(root) &&
              !text.includes(token),
            name,
          );
        }
      },
    );

    const state = path.join(root, 'state');
    const privateDirectory = path.join(state, 'irori-cli');
    await mkdir(privateDirectory, { recursive: true, mode: 0o700 });
    const descriptorFile = path.join(privateDirectory, 'irori-chatgpt.json');
    const requests = [];
    const info = {
      connection: {
        id: 'fixture-grant',
        label: 'Packaged client',
        workspaceId: 'fixture-workspace',
        agent: 'codex',
        access: 'default',
        allowJobs: false,
        fileAccess: 'read-write',
      },
      workspace: { id: 'fixture-workspace', name: 'Packaged workspace' },
      vaults: [{ scopeId: 'fixture-vault', name: 'Fixture vault' }],
      capabilities: [
        'vaults.list',
        'files.list',
        'files.read',
        'files.search',
        'files.write',
      ],
    };
    const vaults = [
      {
        scopeId: 'fixture-vault',
        name: 'Fixture vault',
        layers: ['Knowledge_Base'],
        knowledgeRoot: 'Knowledge_Base',
        contentRoots: [],
      },
    ];
    let document = {
      scopeId: 'fixture-vault',
      path: 'Knowledge_Base/plan.md',
      text: '# Saved plan',
      hash: 'b'.repeat(64),
      layer: 'Knowledge_Base',
      readOnly: false,
      hasDraft: false,
    };
    const server = http.createServer(async (request, response) => {
      requests.push(request.url);
      assert.equal(request.headers.authorization, `Bearer ${token}`);
      if (request.url === '/v1/info') {
        assert.equal(request.method, 'GET');
        response.end(JSON.stringify({ version: 1, info }));
      } else if (request.url === '/v1/vaults') {
        assert.equal(request.method, 'GET');
        response.end(JSON.stringify({ version: 1, vaults }));
      } else {
        assert.equal(request.method, 'POST');
        const chunks = [];
        for await (const chunk of request) chunks.push(chunk);
        const input = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        assert.equal(input.scopeId, 'fixture-vault');
        assert.equal(input.path, document.path);
        if (request.url === '/v1/files/write') {
          assert.equal(input.expectedHash, document.hash);
          document = { ...document, text: input.text, hash: 'c'.repeat(64) };
        } else assert.equal(request.url, '/v1/files/read');
        response.end(JSON.stringify({ version: 1, document }));
      }
    });
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    t.after(
      () =>
        new Promise((resolve) => {
          server.closeAllConnections();
          server.close(resolve);
        }),
    );
    await writeFile(
      descriptorFile,
      JSON.stringify({
        version: 2,
        kind: 'desktop',
        id: 'fixture-grant',
        label: 'Packaged client',
        address: `http://127.0.0.1:${server.address().port}`,
        token,
        createdAt: '2026-12-16T00:00:00.000Z',
        active: true,
      }),
      { mode: 0o600 },
    );
    await writeFile(
      path.join(privateDirectory, 'irori-claude.json'),
      await readFile(descriptorFile),
      { mode: 0o600 },
    );
    const env = {
      ...process.env,
      XDG_STATE_HOME: state,
      LOCALAPPDATA: state,
      PATH: path.dirname(process.execPath),
      npm_config_offline: 'true',
    };
    delete env.IRORI_CLI_CONFIG_DIR;
    delete env.IRORI_COMMAND;
    delete env.NODE_PATH;

    for (const [name, directory] of [
      ['Claude', claude],
      ['ChatGPT', chatgpt],
      ['Claude plugin', native],
    ]) {
      await t.test(
        `${name} extracted bundle lists ten tools and reads/writes through its private desktop grant`,
        async (t) => {
          const config =
            name === 'Claude'
              ? await getMcpConfigForManifest({
                  manifest,
                  extensionPath: directory,
                  systemDirs: {},
                  userConfig: {
                    node_path: process.execPath,
                    connection_file: descriptorFile,
                  },
                  pathSeparator: path.sep,
                })
              : name === 'ChatGPT'
                ? {
                    ...mcp.mcpServers.irori,
                    args: mcp.mcpServers.irori.args.map((arg) =>
                      arg.replaceAll('${PLUGIN_ROOT}', directory),
                    ),
                    cwd: directory,
                  }
                : {
                    ...nativeMcp.mcpServers.irori,
                    command: process.execPath,
                    args: nativeMcp.mcpServers.irori.args.map((arg) =>
                      arg.replaceAll('${CLAUDE_PLUGIN_ROOT}', directory),
                    ),
                    cwd: directory,
                  };
          assert.ok(config);
          if (name === 'Claude') assert.equal(config.command, process.execPath);
          const session = await mcpSession(t, config, env);
          const listed = await session.request('tools/list', {});
          assert.deepEqual(
            listed.result.tools.map((item) => item.name).sort(),
            expectedTools,
          );
          for (const tool of listed.result.tools) {
            assert.ok(tool.title?.length, tool.name);
            assert.equal(
              tool.annotations.readOnlyHint,
              ![
                'irori_files_write',
                'irori_jobs_start',
                'irori_jobs_cancel',
              ].includes(tool.name),
              tool.name,
            );
          }
          const result = toolData(
            await session.request('tools/call', {
              name: 'irori_info',
              arguments: {},
            }),
          );
          assert.deepEqual(result, { version: 1, info });
          const discovered = toolData(
            await session.request('tools/call', {
              name: 'irori_vaults_list',
              arguments: {},
            }),
          );
          assert.deepEqual(discovered.vaults, vaults);
          const read = toolData(
            await session.request('tools/call', {
              name: 'irori_files_read',
              arguments: { vault: 'fixture-vault', path: document.path },
            }),
          );
          assert.deepEqual(read.document, document);
          const saved = toolData(
            await session.request('tools/call', {
              name: 'irori_files_write',
              arguments: {
                vault: 'fixture-vault',
                path: document.path,
                text: `# ${name} saved plan`,
                ifHash: read.document.hash,
              },
            }),
          );
          assert.equal(saved.document.text, `# ${name} saved plan`);
          assert.doesNotMatch(
            JSON.stringify(result) + session.stderr(),
            new RegExp(token),
          );
          if (name === 'Claude plugin') {
            const before = requests.length;
            const invalid = await session.request('tools/call', {
              name: 'irori_files_read',
              arguments: { vault: 42, path: document.path },
            });
            assert.ok(
              invalid.error || invalid.result?.isError,
              JSON.stringify(invalid),
            );
            const switched = await session.request('tools/call', {
              name: 'irori_files_read',
              arguments: {
                vault: 'fixture-vault',
                path: document.path,
                connection: 'another-grant',
              },
            });
            assert.ok(
              switched.error || switched.result?.isError,
              JSON.stringify(switched),
            );
            assert.equal(
              requests.length,
              before,
              'Invalid input and connection switching never reach the host.',
            );
          }
        },
      );
    }
    for (const route of ['/v1/vaults', '/v1/files/read', '/v1/files/write'])
      assert.equal(
        requests.filter((value) => value === route).length,
        3,
        route,
      );

    await t.test(
      'launcher rejects an unsupported runtime and reports a missing payload without protocol noise',
      async () => {
        const launcher = path.join(chatgpt, 'server', 'start.cjs');
        const unsupported = await subprocess(process.execPath, [
          '-e',
          'Object.defineProperty(process.versions,"node",{value:"25.0.0"});require(process.argv[1]).start()',
          launcher,
        ]);
        assert.equal(unsupported.code, 2);
        assert.equal(unsupported.stdout, '');
        assert.match(unsupported.stderr, /\^24\.15\.0 \|\| >=26\.0\.0/);
        const missing = path.join(root, 'missing-payload');
        await mkdir(missing);
        await writeFile(
          path.join(missing, 'start.cjs'),
          await readFile(launcher),
        );
        const broken = await subprocess(process.execPath, [
          path.join(missing, 'start.cjs'),
          '--mcp',
        ]);
        assert.equal(broken.code, 1);
        assert.equal(broken.stdout, '');
        assert.match(broken.stderr, /Reinstall the complete integration/);
        const missingConfig = await getMcpConfigForManifest({
          manifest,
          extensionPath: claude,
          systemDirs: {},
          userConfig: {},
          pathSeparator: path.sep,
        });
        assert.equal(missingConfig, undefined);
        const nativeLauncher = path.join(native, 'server/main.mjs');
        const unsupportedNative = await subprocess(process.execPath, [
          '--input-type=module',
          '-e',
          'Object.defineProperty(process.versions,"node",{value:"25.0.0"});await import(process.argv[1])',
          pathToFileURL(nativeLauncher).href,
        ]);
        assert.equal(unsupportedNative.code, 2);
        assert.equal(unsupportedNative.stdout, '');
        assert.match(unsupportedNative.stderr, /\^24\.15\.0 \|\| >=26\.0\.0/);
        await writeFile(
          path.join(missing, 'main.mjs'),
          await readFile(nativeLauncher),
        );
        const brokenNative = await subprocess(process.execPath, [
          path.join(missing, 'main.mjs'),
        ]);
        assert.equal(brokenNative.code, 1);
        assert.equal(brokenNative.stdout, '');
        assert.match(brokenNative.stderr, /Reinstall the complete plugin/);
      },
    );

    await t.test(
      'rebuilding refuses existing artifacts and unsafe outputs while preserving unrelated evidence',
      async () => {
        const original = await readFile(path.join(output, built[0].file));
        await assert.rejects(buildIntegrations({ out: output }), /EEXIST/);
        assert.deepEqual(
          await readFile(path.join(output, built[0].file)),
          original,
        );
        assert.equal(
          await readFile(unrelated, 'utf8'),
          'Unrelated task evidence.',
        );
        assert.ok(
          !(await readdir(output)).some((name) => name.startsWith('.build-')),
        );
        for (const out of [
          repository,
          path.join(repository, 'src'),
          os.tmpdir(),
        ])
          await assert.rejects(
            buildIntegrations({ out }),
            /output task directory/,
          );
        for (const artifact of built)
          assert.equal(
            (await stat(path.join(output, artifact.file))).size,
            artifact.bytes,
          );
        const alias = path.join(root, 'ancestor-alias');
        await symlink(
          path.join(repository, 'src'),
          alias,
          process.platform === 'win32' ? 'junction' : 'dir',
        );
        const child = `rejected-integration-${path.basename(root)}`;
        await assert.rejects(
          buildIntegrations({ out: path.join(alias, child) }),
          /output task directory/,
        );
        await assert.rejects(stat(path.join(repository, 'src', child)), {
          code: 'ENOENT',
        });
      },
    );
  },
);
