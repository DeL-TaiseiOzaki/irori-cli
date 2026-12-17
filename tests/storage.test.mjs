import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fixture, cli } from './helpers.mjs';
import { mcp, toolData } from './mcp.mjs';
import { writeFile as writeVaultFile } from '../dist/storage.js';

const token = 'd'.repeat(64);
const hash = 'a'.repeat(64);
const capabilities = [
  'vaults.list',
  'files.list',
  'files.read',
  'files.search',
  'files.write',
];
const grant = {
  connection: {
    id: 'connection-one',
    label: 'Personal agent',
    workspaceId: 'workspace-one',
    agent: 'codex',
    access: 'default',
    allowJobs: false,
    fileAccess: 'read-write',
  },
  workspace: { id: 'workspace-one', name: 'My second brains' },
  vaults: [{ scopeId: 'brain-one', name: 'Research 日本語' }],
  capabilities,
};
const document = {
  scopeId: 'brain-one',
  path: 'Knowledge_Base/plan.md',
  text: '# Plan\n\nA saved decision.\n',
  hash,
  layer: 'Knowledge_Base',
  readOnly: false,
  hasDraft: false,
};

async function desktop(t, handler, info = grant) {
  const root = await fixture(t);
  const directory = path.join(root, 'connection');
  await mkdir(directory, { mode: 0o700 });
  const requests = [];
  const server = http.createServer((request, response) => {
    let body = '';
    request.on('data', (chunk) => {
      body += chunk;
    });
    request.on('end', () => {
      assert.equal(request.headers.authorization, `Bearer ${token}`);
      const input = {
        method: request.method,
        route: request.url,
        body: body ? JSON.parse(body) : undefined,
      };
      requests.push(input);
      response.setHeader('content-type', 'application/json');
      if (input.route === '/v1/info')
        response.end(JSON.stringify({ version: 1, info }));
      else handler(input, response);
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(
    () =>
      new Promise((resolve) => {
        server.closeAllConnections();
        server.close(resolve);
      }),
  );
  const file = path.join(directory, 'default.json');
  await writeFile(
    file,
    JSON.stringify({
      version: 2,
      kind: 'desktop',
      id: 'connection-one',
      label: 'Personal agent',
      address: `http://127.0.0.1:${server.address().port}`,
      token,
      createdAt: '2026-12-17T00:00:00Z',
      active: true,
    }),
    { mode: 0o600 },
  );
  return { requests, env: { IRORI_CLI_CONFIG_DIR: directory }, file };
}

test('storage tools are locally discoverable without a desktop or inherited run bridge', async () => {
  const discovery = await cli(['--llms']);
  assert.equal(discovery.code, 0, discovery.stderr);
  for (const operation of [
    'vaults list',
    'files list',
    'files read',
    'files search',
    'files write',
  ])
    assert.ok(discovery.stdout.includes(operation), operation);
  const schema = await cli(['files', 'write', '--schema', '--json']);
  assert.equal(schema.code, 0, schema.stdout + schema.stderr);
  assert.match(schema.stdout, /ifHash|if-hash/);
  assert.match(schema.stdout, /create/);
  assert.match(schema.stdout, /text/);
  const help = await cli(['files', '--help', '--json']);
  assert.equal(help.code, 0, help.stdout + help.stderr);
  assert.doesNotMatch(help.stdout, /"ok":true/);
});

test('vault discovery works with a metadata-only grant and returns relative layer roots', async (t) => {
  const vaults = [
    {
      scopeId: 'brain-one',
      name: 'Research 日本語',
      layers: ['Knowledge_Base', 'contents'],
      knowledgeRoot: 'Knowledge_Base',
      contentRoots: ['contents'],
    },
  ];
  const desk = await desktop(
    t,
    (input, response) => {
      assert.equal(input.method, 'GET');
      assert.equal(input.route, '/v1/vaults');
      response.end(JSON.stringify({ version: 1, vaults, token }));
    },
    { ...grant, connection: { ...grant.connection, fileAccess: 'none' } },
  );
  const result = await cli(['vaults', 'list', '--json'], { env: desk.env });
  assert.equal(result.code, 0, result.stdout + result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { version: 1, vaults });
  assert.doesNotMatch(result.stdout, new RegExp(token));
});

test('file listing resolves an exact name and forwards bounded pagination', async (t) => {
  const entries = [
    {
      path: 'Knowledge_Base/plan.md',
      name: 'plan.md',
      directory: false,
      layer: 'Knowledge_Base',
      note: true,
      writable: true,
    },
  ];
  const desk = await desktop(t, (input, response) => {
    assert.deepEqual(input, {
      method: 'POST',
      route: '/v1/files/list',
      body: {
        scopeId: 'brain-one',
        path: 'Knowledge_Base',
        limit: 2,
        offset: 4,
      },
    });
    response.end(
      JSON.stringify({
        version: 1,
        scopeId: 'brain-one',
        path: 'Knowledge_Base',
        entries,
        nextOffset: 6,
      }),
    );
  });
  const result = await cli(
    [
      'files',
      'list',
      'Research 日本語',
      'Knowledge_Base',
      '--limit',
      '2',
      '--offset',
      '4',
      '--json',
    ],
    { env: desk.env },
  );
  assert.equal(result.code, 0, result.stdout + result.stderr);
  assert.equal(JSON.parse(result.stdout).nextOffset, 6);
  assert.deepEqual(JSON.parse(result.stdout).entries, entries);
});

test('saved text and hash are structured, while undeclared drafts and credentials are stripped', async (t) => {
  const desk = await desktop(t, (input, response) => {
    assert.deepEqual(input.body, { scopeId: 'brain-one', path: document.path });
    assert.equal(input.route, '/v1/files/read');
    response.end(
      JSON.stringify({
        version: 1,
        document: {
          ...document,
          hasDraft: true,
          draft: { text: 'UNSAVED PRIVATE TEXT' },
          token,
        },
      }),
    );
  });
  const result = await cli(
    ['files', 'read', 'brain-one', document.path, '--json'],
    { env: desk.env },
  );
  assert.equal(result.code, 0, result.stdout + result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).document, {
    ...document,
    hasDraft: true,
  });
  assert.doesNotMatch(result.stdout, /UNSAVED PRIVATE TEXT/);
  assert.doesNotMatch(result.stdout, new RegExp(token));
});

test('search preserves its Knowledge-only scope and partial-result marker', async (t) => {
  const search = {
    scopeId: 'brain-one',
    query: 'decision',
    layer: 'Knowledge_Base',
    hits: [{ path: document.path, line: 3, preview: 'A saved decision.' }],
    scannedFiles: 20,
    skippedFiles: 2,
    incomplete: true,
  };
  const desk = await desktop(t, (input, response) => {
    assert.deepEqual(input, {
      method: 'POST',
      route: '/v1/files/search',
      body: { scopeId: 'brain-one', query: 'decision', limit: 1 },
    });
    response.end(JSON.stringify({ version: 1, search }));
  });
  const result = await cli(
    ['files', 'search', 'brain-one', 'decision', '--limit', '1', '--json'],
    { env: desk.env },
  );
  assert.equal(result.code, 0, result.stdout + result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).search, search);
});

test('create and compare-and-replace carry explicit intent and never retry conflicts', async (t) => {
  const desk = await desktop(t, (input, response) => {
    assert.equal(input.route, '/v1/files/write');
    assert.equal(input.body.scopeId, 'brain-one');
    assert.equal(input.body.text, '# New\n\n日本語\n');
    if (input.body.expectedHash === null)
      response.end(JSON.stringify({ version: 1, document }));
    else {
      assert.equal(input.body.expectedHash, hash);
      response
        .writeHead(409)
        .end(
          JSON.stringify({
            version: 1,
            error: {
              code: 'CONFLICT',
              message: 'The file changed. Read the current version.',
            },
          }),
        );
    }
  });
  const args = [
    'files',
    'write',
    'brain-one',
    document.path,
    '# New\n\n日本語\n',
  ];
  const created = await cli([...args, '--create', '--json'], { env: desk.env });
  assert.equal(created.code, 0, created.stdout + created.stderr);
  const updated = await cli([...args, '--if-hash', hash, '--json'], {
    env: desk.env,
  });
  assert.equal(updated.code, 1, updated.stdout + updated.stderr);
  assert.match(updated.stdout + updated.stderr, /CONFLICT/);
  assert.equal(
    desk.requests.filter((item) => item.route === '/v1/files/write').length,
    2,
  );
});

test('writes require exactly one concurrency condition and bounded UTF-8 before accessing the desktop', async (t) => {
  const desk = await desktop(t, () =>
    assert.fail('No operation should be sent.'),
  );
  const args = ['files', 'write', 'brain-one', document.path];
  for (const extra of [[], ['--create', '--if-hash', hash]]) {
    const result = await cli([...args, '# Plan', ...extra, '--json'], {
      env: desk.env,
    });
    assert.equal(result.code, 2, result.stdout + result.stderr);
    assert.match(result.stdout + result.stderr, /exactly one/);
  }
  await assert.rejects(
    writeVaultFile(
      { connection: 'default', timeout: 1 },
      'brain-one',
      document.path,
      '日'.repeat(44000),
      undefined,
      true,
    ),
    /128 KiB/,
  );
  assert.equal(desk.requests.length, 0);
});

test('old desktops still support info but storage fails with an upgrade explanation', async (t) => {
  const { capabilities: _capabilities, ...oldInfo } = grant;
  const desk = await desktop(
    t,
    () => assert.fail('Do not send an unsupported route.'),
    oldInfo,
  );
  assert.equal((await cli(['info', '--json'], { env: desk.env })).code, 0);
  const result = await cli(
    ['files', 'read', 'brain-one', document.path, '--json'],
    { env: desk.env },
  );
  assert.equal(result.code, 1, result.stdout + result.stderr);
  assert.match(result.stdout + result.stderr, /0\.3\.56/);
  assert.ok(desk.requests.every((item) => item.route === '/v1/info'));
});

test('metadata and read-only grants cannot mutate; unavailable or ambiguous vaults never reach file routes', async (t) => {
  for (const access of ['none', 'read']) {
    const desk = await desktop(
      t,
      () => assert.fail('No mutation should be sent.'),
      { ...grant, connection: { ...grant.connection, fileAccess: access } },
    );
    const result = await cli(
      [
        'files',
        'write',
        'brain-one',
        document.path,
        'Update',
        '--if-hash',
        hash,
        '--json',
      ],
      { env: desk.env },
    );
    assert.equal(result.code, 1, result.stdout + result.stderr);
    assert.equal(desk.requests.length, 1);
  }
  const desk = await desktop(
    t,
    () => assert.fail('No file route should be sent.'),
    {
      ...grant,
      vaults: [
        ...grant.vaults,
        { scopeId: 'brain-two', name: 'Research 日本語' },
      ],
    },
  );
  for (const vault of ['Research 日本語', 'Private vault']) {
    const result = await cli(
      ['files', 'read', vault, document.path, '--json'],
      { env: desk.env },
    );
    assert.equal(result.code, 2, result.stdout + result.stderr);
  }
  assert.ok(desk.requests.every((item) => item.route === '/v1/info'));
});

test('MCP storage tools retain startup binding, saved-file output and safe mutation schema', async (t) => {
  const desk = await desktop(t, (input, response) => {
    assert.equal(input.route, '/v1/files/read');
    response.end(JSON.stringify({ version: 1, document }));
  });
  const client = await mcp(t, ['--connection-file', desk.file], desk.env);
  const list = await client.request('tools/list', {});
  const tools = list.result.tools;
  assert.equal(
    tools.find((tool) => tool.name === 'irori_files_read').annotations
      .readOnlyHint,
    true,
  );
  const write = tools.find((tool) => tool.name === 'irori_files_write');
  assert.equal(write.annotations.destructiveHint, true);
  assert.equal(write.annotations.idempotentHint, false);
  const result = toolData(
    await client.request('tools/call', {
      name: 'irori_files_read',
      arguments: { vault: 'brain-one', path: document.path },
    }),
  );
  assert.deepEqual(result.document, document);
  const refused = await client.request('tools/call', {
    name: 'irori_files_read',
    arguments: { vault: 'brain-one', path: document.path, connection: 'other' },
  });
  assert.ok(refused.error || refused.result?.isError, JSON.stringify(refused));
  const writesBefore = desk.requests.length;
  const invalid = await client.request('tools/call', {
    name: 'irori_files_write',
    arguments: { vault: 'brain-one', path: document.path, text: 'New plan' },
  });
  assert.ok(invalid.error || invalid.result?.isError, JSON.stringify(invalid));
  assert.equal(desk.requests.length, writesBefore);
  assert.equal(client.stderr(), '');
});
