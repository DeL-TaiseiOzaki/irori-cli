import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { cli, fixture } from './helpers.mjs';
import { mcp, toolData } from './mcp.mjs';

test('a standalone CLI and saved connection work with the real iroriBridge source', async (t) => {
  const { iroriBridge } = await import(
    pathToFileURL(
      path.join(process.env.IRORI_SOURCE, 'src/agents/irori-bridge.ts'),
    ).href
  );
  const root = await fixture(t);
  const received = [];
  const bridge = await iroriBridge(
    path.join(root, 'irori-data'),
    async (request) => {
      received.push(request);
      if (request.argv[0] === 'remove')
        throw Error('The source vault agent cannot remove a vault.');
      return request.argv[0] === 'help'
        ? 'Fixture command help'
        : 'Real bridge: 日本語 OK';
    },
    {},
    process.execPath,
  );
  t.after(bridge.close);
  const directory = path.join(root, 'cli-state');
  const saved = await cli(['bridge', 'save', 'compat'], {
    env: { IRORI_COMMAND: bridge.url, IRORI_CLI_CONFIG_DIR: directory },
    cwd: root,
  });
  assert.equal(saved.code, 0, saved.stderr);
  const env = { IRORI_CLI_CONFIG_DIR: directory };
  const external = await cli(['--json', '--connection', 'compat', 'list'], {
    env,
  });
  assert.equal(external.code, 0, external.stderr);
  assert.deepEqual(JSON.parse(external.stdout), {
    ok: true,
    report: 'Real bridge: 日本語 OK',
  });
  assert.deepEqual(received.at(-1), { argv: ['list'], cwd: root });
  const call = await cli(['--connection', 'compat', 'call', 'Research'], {
    env,
    input: 'A disposable task\n',
  });
  assert.equal(call.code, 0);
  assert.deepEqual(received.at(-1).argv, [
    'call',
    'Research',
    'A disposable task\n',
  ]);
  const refusal = await cli(
    ['--json', '--connection', 'compat', 'remove', 'other'],
    { env },
  );
  assert.equal(refusal.code, 1);
  assert.equal(
    JSON.parse(refusal.stdout).error.message,
    'The source vault agent cannot remove a vault.',
  );
  bridge.close();
  const expired = await cli(['--connection', 'compat', 'list'], { env });
  assert.equal(expired.code, 3);
});

test(
  'incur CLI and stdio MCP operate the actual desktop service and native agent adapter',
  {
    skip:
      process.platform === 'win32' &&
      'POSIX native-protocol fixture executable',
    timeout: 60000,
  },
  async (t) => {
    const source = path.resolve(process.env.IRORI_SOURCE);
    const fromSource = (file) =>
      import(pathToFileURL(path.join(source, file)).href);
    const [
      { AgentService },
      { FileService },
      { ExternalAccessService },
      { externalAgentHost },
    ] = await Promise.all([
      fromSource('src/agents/service.ts'),
      fromSource('src/host/files.ts'),
      fromSource('src/host/external-access.ts'),
      fromSource('src/host/external-agent-jobs.ts'),
    ]);
    let external;
    let agents;
    const originalPath = process.env.PATH;
    t.after(async () => {
      await external?.close();
      await agents?.cancel();
      await agents?.flush();
      process.env.PATH = originalPath;
    });
    const root = await fixture(t);
    const bin = path.join(root, 'fixture-bin');
    const vault = path.join(root, 'disposable-vault');
    const connections = path.join(root, 'desktop-clients');
    await mkdir(bin);
    await mkdir(vault);
    await writeFile(
      path.join(vault, 'note.md'),
      '# Disposable native job fixture\n',
    );
    const harness = pathToFileURL(
      path.join(source, 'tests/fixtures/harnesses.mjs'),
    ).href;
    await writeFile(
      path.join(bin, 'codex'),
      `#!${process.execPath}\nimport(${JSON.stringify(harness)}).then(m => m.run('codex'));\n`,
      { mode: 0o700 },
    );
    process.env.PATH = bin + path.delimiter + originalPath;
    const files = new FileService(path.join(root, 'irori-device'));
    await files.init();
    const space = await files.register(
      vault,
      'CLI compatibility vault',
      'personal',
    );
    const workspace = {
      id: randomUUID(),
      name: 'CLI compatibility workspace',
      scopeIds: [space.scopeId],
    };
    const context = new AsyncLocalStorage();
    agents = new AgentService(files, (event) => external?.onAgentEvent(event));
    const host = externalAgentHost({
      agents,
      workspaces: async () => [workspace],
      vaults: () => files.list(),
      inWorkspace: (id, request) => context.run(id, request),
      canStart: () => assert.equal(context.getStore(), workspace.id),
    });
    external = new ExternalAccessService(files.dataDir, host, {
      connectionsDir: connections,
    });
    await external.init();
    const connection = await external.createConnection({
      name: 'desktop-compat',
      label: 'CLI native fixture',
      workspaceId: workspace.id,
      scopeIds: [space.scopeId],
      agent: 'codex',
      access: 'default',
      allowJobs: true,
    });
    const run = async (args, expected = 0) => {
      const result = await cli([
        '--connection-file',
        connection.connectionPath,
        ...args,
        '--json',
      ]);
      assert.equal(result.code, expected, result.stdout + result.stderr);
      return JSON.parse(result.stdout);
    };
    const until = async (read, ready) => {
      const deadline = Date.now() + 10000;
      for (;;) {
        const value = await read();
        if (ready(value)) return value;
        assert.ok(
          Date.now() < deadline,
          'Native job reached the expected state.',
        );
        await new Promise((resolve) => setTimeout(resolve, 20));
      }
    };
    const named = await cli(
      ['--connection', 'desktop-compat', 'info', '--json'],
      { env: { IRORI_CLI_CONFIG_DIR: connections } },
    );
    assert.equal(named.code, 0, named.stdout + named.stderr);
    assert.deepEqual(JSON.parse(named.stdout).info.vaults, [
      { scopeId: space.scopeId, name: space.name },
    ]);
    assert.equal(agents.anyBusy, false);
    const started = await run([
      'jobs',
      'start',
      space.scopeId,
      'A native external task',
      '--request-key',
      'cli-first',
    ]);
    const firstId = started.job.id;
    assert.equal((await run(['jobs', 'get', firstId])).job.id, firstId);
    const finished = await run([
      'jobs',
      'wait',
      firstId,
      '--interval',
      '0.05',
      '--timeout',
      '10',
    ]);
    assert.equal(finished.job.state, 'succeeded');
    assert.match(finished.job.result, /日本語/);
    assert.ok(finished.job.conversationId && finished.job.runId);
    const repeated = await run([
      'jobs',
      'start',
      space.scopeId,
      'A native external task',
      '--request-key',
      'cli-first',
    ]);
    assert.equal(repeated.job.id, firstId);
    await run(
      [
        'jobs',
        'start',
        space.scopeId,
        'A changed intent',
        '--request-key',
        'cli-first',
      ],
      1,
    );
    assert.equal((await agents.conversationList(space.scopeId)).length, 1);

    const session = await mcp(t, [
      '--connection-file',
      connection.connectionPath,
    ]);
    const tools = await session.request('tools/list', {});
    assert.equal(tools.result.tools.length, 10);
    const call = async (name, args) =>
      toolData(await session.request('tools/call', { name, arguments: args }));
    const connected = await call('irori_info', {});
    assert.equal(connected.info.workspace.id, workspace.id);
    const held = await call('irori_jobs_start', {
      vault: space.scopeId,
      task: 'hold',
      requestKey: 'mcp-held',
    });
    const heldId = held.job.id;
    await until(
      async () => (await call('irori_jobs_get', { id: heldId })).job,
      (job) => job.state === 'running',
    );
    const timedOut = await cli([
      '--connection-file',
      connection.connectionPath,
      'jobs',
      'wait',
      heldId,
      '--timeout',
      '0.05',
      '--json',
    ]);
    assert.equal(timedOut.code, 3);
    assert.equal(
      (await call('irori_jobs_get', { id: heldId })).job.state,
      'running',
    );
    const cancellation = await run(['jobs', 'cancel', heldId]);
    assert.ok(
      ['cancel_requested', 'cancelled'].includes(cancellation.job.state),
    );
    const cancelled = await call('irori_jobs_wait', {
      id: heldId,
      interval: 0.05,
      timeout: 10,
    });
    assert.equal(cancelled.job.state, 'cancelled');
    const terminalCancel = await call('irori_jobs_cancel', { id: heldId });
    assert.equal(terminalCancel.job.state, 'cancelled');

    const dialog = await run([
      'jobs',
      'start',
      space.scopeId,
      'dialog',
      '--request-key',
      'cli-dialog',
    ]);
    const attention = await run([
      'jobs',
      'wait',
      dialog.job.id,
      '--interval',
      '0.05',
      '--timeout',
      '10',
    ]);
    assert.equal(attention.job.state, 'awaiting_user');
    assert.equal(attention.job.attention, 'permission');
    const permission = await agents.conversation(
      space.scopeId,
      'codex',
      attention.job.conversationId,
    );
    agents.respond(permission.requests[0].requestId, false);
    const question = await until(
      () =>
        agents.conversation(
          space.scopeId,
          'codex',
          attention.job.conversationId,
        ),
      (conversation) => conversation.requests?.[0]?.type === 'question',
    );
    const asked = question.requests[0];
    agents.respond(asked.requestId, true, {
      [asked.questions[0].id]: 'Choice',
    });
    assert.equal(
      (
        await run([
          'jobs',
          'wait',
          dialog.job.id,
          '--interval',
          '0.05',
          '--timeout',
          '10',
        ])
      ).job.state,
      'succeeded',
    );

    // Desktop restart refreshes the endpoint without losing the credential or terminal jobs.
    await external.close();
    external = new ExternalAccessService(files.dataDir, host, {
      connectionsDir: connections,
    });
    await external.init();
    assert.equal((await run(['info'])).info.connection.id, connection.id);
    assert.equal(
      (await run(['jobs', 'get', firstId])).job.result,
      finished.job.result,
    );
    const recorded = (
      await readFile(path.join(vault, 'fixture-requests.jsonl'), 'utf8')
    )
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line));
    assert.equal(recorded.filter((event) => event.type === 'prompt').length, 3);
    assert.equal(agents.anyBusy, false);
    await external.revokeConnection(connection.id);
    await run(['info'], 3);
    assert.equal(session.stderr(), '');
  },
);

test(
  'CLI and MCP browse second brains and save versioned Knowledge notes through the actual desktop file service',
  { timeout: 60000 },
  async (t) => {
    const source = path.resolve(process.env.IRORI_SOURCE);
    const fromSource = (file) =>
      import(pathToFileURL(path.join(source, file)).href);
    const [
      { FileService },
      { SearchService },
      { ExternalAccessService },
      { externalVaultFiles },
    ] = await Promise.all([
      fromSource('src/host/files.ts'),
      fromSource('src/host/search.ts'),
      fromSource('src/host/external-access.ts'),
      fromSource('src/host/external-vault-files.ts'),
    ]);
    const root = await fixture(t);
    const files = new FileService(path.join(root, 'storage-device'));
    await files.init();
    const researchRoot = path.join(root, 'research');
    const containerRoot = path.join(root, 'container');
    const privateRoot = path.join(root, 'private');
    await mkdir(path.join(researchRoot, 'Knowledge_Base'), { recursive: true });
    await mkdir(path.join(researchRoot, '.hidden'), { recursive: true });
    await mkdir(containerRoot);
    await mkdir(path.join(privateRoot, 'Knowledge_Base'), { recursive: true });
    const notePath = 'Knowledge_Base/plan.md';
    const original = '# Project plan\n\nThe lighthouse decision is recorded here.\n';
    await writeFile(path.join(researchRoot, notePath), original);
    await writeFile(path.join(researchRoot, 'AGENTS.md'), '# Visible Schema\n');
    await writeFile(path.join(researchRoot, '.hidden', 'private.md'), 'Never exposed.');
    await writeFile(path.join(privateRoot, 'Knowledge_Base', 'private.md'), 'Private second brain.');
    const research = await files.register(researchRoot, 'Research', 'personal', ['Knowledge_Base']);
    const container = await files.register(containerRoot, 'Project container', 'personal', ['contents']);
    const privateVault = await files.register(privateRoot, 'Private', 'personal', ['Knowledge_Base']);
    const workspace = {
      id: randomUUID(),
      name: 'Personal-agent storage fixture',
      scopeIds: [research.scopeId, container.scopeId, privateVault.scopeId],
    };
    const host = {
      catalog: async () => ({
        workspaces: [workspace],
        vaults: files.list().map(({ scopeId, name }) => ({ scopeId, name })),
      }),
      start: async () => assert.fail('Storage commands must not start a native agent.'),
      cancel: async () => assert.fail('Storage commands must not cancel a native agent.'),
      files: externalVaultFiles({ files, search: new SearchService(files) }),
    };
    const connectionsDir = path.join(root, 'storage-connections');
    let external = new ExternalAccessService(files.dataDir, host, { connectionsDir });
    await external.init();
    t.after(() => external.close());
    const grant = {
      label: 'Personal-agent storage fixture',
      workspaceId: workspace.id,
      scopeIds: [research.scopeId, container.scopeId],
      agent: 'codex',
      access: 'default',
      allowJobs: false,
    };
    const writer = await external.createConnection({ ...grant, name: 'storage-write', fileAccess: 'read-write' });
    const reader = await external.createConnection({ ...grant, name: 'storage-read', fileAccess: 'read' });
    const metadata = await external.createConnection({ ...grant, name: 'storage-metadata' });
    const command = async (connection, args, successful = true) => {
      const result = await cli([
        '--connection-file', connection.connectionPath, ...args, '--json',
      ]);
      if (successful) assert.equal(result.code, 0, result.stdout + result.stderr);
      else assert.notEqual(result.code, 0, result.stdout + result.stderr);
      return successful ? JSON.parse(result.stdout) : result.stdout + result.stderr;
    };
    const run = (args, successful = true) => command(writer, args, successful);
    const info = (await run(['info'])).info;
    assert.equal(info.connection.fileAccess, 'read-write');
    assert.equal(info.connection.allowJobs, false);
    const discovery = (await run(['vaults', 'list'])).vaults;
    assert.deepEqual(discovery.map((vault) => vault.scopeId).sort(), [research.scopeId, container.scopeId].sort());
    assert.deepEqual(discovery.find((vault) => vault.scopeId === research.scopeId).layers, ['Knowledge_Base']);
    assert.equal(discovery.find((vault) => vault.scopeId === research.scopeId).knowledgeRoot, 'Knowledge_Base');
    assert.deepEqual(discovery.find((vault) => vault.scopeId === container.scopeId).layers, ['contents']);
    assert.ok(!JSON.stringify(discovery).includes(root));

    const listing = await run(['files', 'list', research.scopeId]);
    assert.ok(listing.entries.some((entry) => entry.path === 'Knowledge_Base'));
    assert.ok(listing.entries.some((entry) => entry.path === 'AGENTS.md'));
    assert.ok(!listing.entries.some((entry) => entry.path.startsWith('.')));
    const found = (await run(['files', 'search', 'Research', 'lighthouse'])).search;
    assert.equal(found.layer, 'Knowledge_Base');
    assert.equal(found.hits[0].path, notePath);
    assert.equal(found.scopeId, research.scopeId);
    const empty = (await run(['files', 'search', container.scopeId, 'lighthouse'])).search;
    assert.deepEqual(empty.hits, []);
    assert.equal(empty.incomplete, false);
    const read = (await run(['files', 'read', research.scopeId, notePath])).document;
    assert.equal(read.text, original);
    assert.match(read.hash, /^[a-f0-9]{64}$/);
    assert.equal(read.hasDraft, false);
    assert.equal(read.readOnly, false);
    assert.equal((await command(reader, ['files', 'read', research.scopeId, notePath])).document.readOnly, true);
    assert.match(await command(metadata, ['files', 'read', research.scopeId, notePath], false), /FORBIDDEN|file access|read access/i);
    assert.match(await command(reader, ['files', 'write', research.scopeId, notePath, '# Refused', '--if-hash', read.hash], false), /FORBIDDEN|write|cannot edit/i);
    assert.match(await run(['files', 'read', privateVault.scopeId, 'Knowledge_Base/private.md'], false), /not available|not granted|FORBIDDEN/i);
    assert.match(await run(['files', 'read', research.scopeId, '.hidden/private.md'], false), /invalid|visible|hidden|path/i);

    const nextText = '# Project plan\n\nThe lighthouse decision has been approved.\n';
    const updated = (await run(['files', 'write', research.scopeId, notePath, nextText, '--if-hash', read.hash])).document;
    assert.equal(updated.text, nextText);
    assert.notEqual(updated.hash, read.hash);
    assert.match(await run(['files', 'write', research.scopeId, notePath, '# Stale', '--if-hash', read.hash], false), /CONFLICT/i);
    assert.equal(await readFile(path.join(researchRoot, notePath), 'utf8'), nextText);

    const draftText = '# My unsaved editor draft\n';
    await files.draft({ scopeId: research.scopeId, path: notePath, text: draftText, hash: updated.hash });
    const withDraft = (await run(['files', 'read', research.scopeId, notePath])).document;
    assert.equal(withDraft.hasDraft, true);
    assert.equal(withDraft.text, nextText);
    assert.ok(!JSON.stringify(withDraft).includes(draftText));
    assert.match(await run(['files', 'write', research.scopeId, notePath, '# Do not replace draft', '--if-hash', updated.hash], false), /CONFLICT|draft/i);
    assert.equal((await files.read(research.scopeId, notePath)).draft.text, draftText);
    assert.equal(await readFile(path.join(researchRoot, notePath), 'utf8'), nextText);

    const session = await mcp(t, ['--connection-file', writer.connectionPath]);
    const call = async (name, args) => toolData(await session.request('tools/call', { name, arguments: args }));
    const mcpVaults = await call('irori_vaults_list', {});
    assert.deepEqual(mcpVaults.vaults, discovery);
    const createdPath = 'Knowledge_Base/conclusion.md';
    const created = await call('irori_files_write', {
      vault: research.scopeId, path: createdPath, text: '# Agreed conclusion\n', create: true,
    });
    assert.equal(created.document.text, '# Agreed conclusion\n');
    assert.match(await run(['files', 'write', research.scopeId, createdPath, '# Duplicate', '--create'], false), /CONFLICT|exist/i);
    const mcpRead = await call('irori_files_read', { vault: research.scopeId, path: createdPath });
    assert.equal(mcpRead.document.hash, created.document.hash);
    const mcpSearch = await call('irori_files_search', { vault: research.scopeId, query: 'Agreed conclusion' });
    assert.equal(mcpSearch.search.hits[0].path, createdPath);
    const mcpList = await call('irori_files_list', { vault: research.scopeId, path: 'Knowledge_Base', limit: 1 });
    assert.equal(mcpList.entries.length, 1);
    assert.equal(mcpList.nextOffset, 1);

    await external.close();
    external = new ExternalAccessService(files.dataDir, host, { connectionsDir });
    await external.init();
    assert.equal((await command(metadata, ['info'])).info.connection.fileAccess, 'none');
    assert.equal((await run(['files', 'read', research.scopeId, createdPath])).document.hash, created.document.hash);
    await external.revokeConnection(writer.id);
    await run(['files', 'read', research.scopeId, createdPath], false);
    assert.equal(session.stderr(), '');
  },
);
