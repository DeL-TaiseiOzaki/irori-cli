import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fixture, cli } from './helpers.mjs';
import { mcp } from './mcp.mjs';
import { startJob } from '../dist/desktop.js';

const desktopToken = 'c'.repeat(64);
const connectionId = 'grant-desktop';
const vaultId = 'vault-project';
const jobId = 'job-one';
const info = {
  connection: {
    id: connectionId,
    label: 'Test desktop',
    workspaceId: 'workspace-one',
    agent: 'codex',
    access: 'default',
    allowJobs: true,
  },
  workspace: { id: 'workspace-one', name: 'Project workspace' },
  vaults: [{ scopeId: vaultId, name: 'Project 日本語' }],
};
const job = (state = 'running', extra = {}) => ({
  id: jobId,
  connectionId,
  connectionLabel: 'Test desktop',
  scopeId: vaultId,
  task: 'Write the project plan.',
  requestKey: 'intent-one',
  state,
  createdAt: '2026-12-16T00:00:00.000Z',
  updatedAt: '2026-12-16T00:00:01.000Z',
  ...extra,
});

async function desktop(t, handler) {
  const root = await fixture(t);
  const directory = path.join(root, 'private-state');
  await mkdir(directory, { mode: 0o700 });
  const requests = [];
  const server = http.createServer((request, response) => {
    let body = '';
    request.on('data', (chunk) => {
      body += chunk;
    });
    request.on('end', () => {
      const input = {
        method: request.method,
        route: request.url,
        headers: request.headers,
        body: body ? JSON.parse(body) : undefined,
      };
      requests.push(input);
      assert.equal(request.headers.authorization, `Bearer ${desktopToken}`);
      assert.equal(request.headers.origin, undefined);
      handler(input, response);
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
  const address = `http://127.0.0.1:${server.address().port}`;
  const file = path.join(directory, 'default.json');
  const descriptor = {
    version: 2,
    kind: 'desktop',
    id: connectionId,
    label: 'Test desktop',
    address,
    token: desktopToken,
    createdAt: '2026-12-16T00:00:00.000Z',
    active: true,
  };
  await writeFile(file, JSON.stringify(descriptor), { mode: 0o600 });
  return {
    directory,
    file,
    descriptor,
    requests,
    env: { IRORI_CLI_CONFIG_DIR: directory },
  };
}

test('incur provides local help, command schemas and LLM discovery without a connection', async () => {
  const help = await cli(['--help']);
  assert.equal(help.code, 0);
  assert.match(help.stdout, /jobs/);
  assert.match(help.stdout, /--mcp/);
  assert.match(help.stdout, /--connection-file/);
  const schema = await cli(['jobs', 'start', '--schema', '--json']);
  assert.equal(schema.code, 0, schema.stderr);
  assert.match(schema.stdout, /requestKey|request-key/);
  assert.match(schema.stdout, /task/);
  const manifest = await cli(['--llms']);
  assert.equal(manifest.code, 0);
  assert.match(manifest.stdout, /jobs start/);
  assert.doesNotMatch(manifest.stdout, /npx\s+irori-cli/);
  const selected = await cli([
    '--connection-file',
    path.resolve('descriptor with spaces.json'),
    '--llms',
  ]);
  assert.equal(selected.code, 0);
  assert.match(
    selected.stdout,
    /--connection-file.*descriptor with spaces\.json/,
  );
});

test('info uses a private persistent descriptor and strips undeclared credentials', async (t) => {
  const fixture = await desktop(t, (_, response) =>
    response.end(
      JSON.stringify({
        version: 1,
        info: {
          ...info,
          secret: desktopToken,
          connection: { ...info.connection, token: desktopToken },
        },
      }),
    ),
  );
  const result = await cli(['info', '--json'], { env: fixture.env });
  assert.equal(result.code, 0, result.stdout + result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), { version: 1, info });
  assert.doesNotMatch(result.stdout + result.stderr, new RegExp(desktopToken));
  assert.equal(fixture.requests.length, 1);
  assert.equal(fixture.requests[0].route, '/v1/info');
});

test('an absolute descriptor file overrides the default named state location', async (t) => {
  const fixture = await desktop(t, (_, response) =>
    response.end(JSON.stringify({ version: 1, info })),
  );
  const result = await cli([
    '--connection',
    'missing',
    '--connection-file',
    fixture.file,
    'info',
    '--json',
  ]);
  assert.equal(result.code, 0, result.stdout + result.stderr);
  assert.deepEqual(JSON.parse(result.stdout).info.workspace, info.workspace);
  const relative = await cli([
    'info',
    '--connection-file',
    'relative.json',
    '--json',
  ]);
  assert.equal(relative.code, 2);
});

test('a missing named connection is reported for the computer running the client', async (t) => {
  const root = await fixture(t);
  const withDirectory = path.join(root, 'private-state');
  await mkdir(withDirectory, { mode: 0o700 });
  for (const directory of [path.join(root, 'absent-state'), withDirectory]) {
    const result = await cli(
      ['--connection', 'irori-claude', 'info', '--json'],
      { env: { IRORI_CLI_CONFIG_DIR: directory } },
    );
    assert.equal(result.code, 3, result.stdout + result.stderr);
    const error = JSON.parse(result.stdout);
    assert.equal(error.code, 'CONNECTION');
    assert.match(error.message, /"irori-claude\.json" on this computer\./);
    assert.match(error.message, /in irori on this computer/);
  }
});

test('submit forwards a stable intent exactly once and resolves only a granted vault', async (t) => {
  const fixture = await desktop(t, ({ method, route, body }, response) => {
    if (route === '/v1/info')
      response.end(JSON.stringify({ version: 1, info }));
    else {
      assert.equal(method, 'POST');
      assert.equal(route, '/v1/jobs');
      assert.deepEqual(body, {
        scopeId: vaultId,
        task: '新しい計画を記録する。',
        requestKey: 'chosen-intent',
      });
      response
        .writeHead(202)
        .end(JSON.stringify({ version: 1, job: job('accepted') }));
    }
  });
  const result = await cli(
    [
      'jobs',
      'start',
      'Project 日本語',
      '新しい計画を記録する。',
      '--request-key',
      'chosen-intent',
      '--json',
    ],
    { env: fixture.env },
  );
  assert.equal(result.code, 0, result.stdout + result.stderr);
  assert.equal(JSON.parse(result.stdout).job.state, 'accepted');
  assert.equal(
    fixture.requests.filter((entry) => entry.method === 'POST').length,
    1,
  );
  const missing = await cli(
    [
      'jobs',
      'start',
      'Other vault',
      'Task',
      '--request-key',
      'other-intent',
      '--json',
    ],
    { env: fixture.env },
  );
  assert.equal(missing.code, 2);
  assert.equal(
    fixture.requests.filter((entry) => entry.method === 'POST').length,
    1,
  );
  const requiredKey = await cli(['jobs', 'start', vaultId, 'Task', '--json'], {
    env: fixture.env,
  });
  assert.notEqual(requiredKey.code, 0);
  assert.equal(
    fixture.requests.filter((entry) => entry.method === 'POST').length,
    1,
  );
});

test('get and cancel preserve asynchronous state and owned-job errors', async (t) => {
  const fixture = await desktop(t, ({ method, route }, response) => {
    if (route === '/v1/jobs/foreign')
      response.writeHead(404).end(
        JSON.stringify({
          version: 1,
          error: { code: 'NOT_FOUND', message: 'The job was not found.' },
        }),
      );
    else
      response.writeHead(method === 'POST' ? 202 : 200).end(
        JSON.stringify({
          version: 1,
          job: job(method === 'POST' ? 'cancel_requested' : 'running'),
        }),
      );
  });
  const get = await cli(['jobs', 'get', jobId, '--json'], { env: fixture.env });
  assert.equal(get.code, 0);
  assert.equal(JSON.parse(get.stdout).job.state, 'running');
  const cancel = await cli(['jobs', 'cancel', jobId, '--json'], {
    env: fixture.env,
  });
  assert.equal(cancel.code, 0);
  assert.equal(JSON.parse(cancel.stdout).job.state, 'cancel_requested');
  assert.equal(fixture.requests.at(-1).route, `/v1/jobs/${jobId}/cancel`);
  const foreign = await cli(['jobs', 'get', 'foreign', '--json'], {
    env: fixture.env,
  });
  assert.equal(foreign.code, 1);
  assert.match(foreign.stdout, /not found/);
});

test('wait polls until a result or human attention and never cancels on timeout', async (t) => {
  let polls = 0;
  let state = 'succeeded';
  const fixture = await desktop(t, (_, response) => {
    polls++;
    response.end(
      JSON.stringify({
        version: 1,
        job: job(
          polls % 2 ? 'running' : state,
          state === 'awaiting_user'
            ? { attention: 'permission' }
            : { result: '完了' },
        ),
      }),
    );
  });
  const result = await cli(
    ['jobs', 'wait', jobId, '--interval', '0.05', '--timeout', '2', '--json'],
    { env: fixture.env },
  );
  assert.equal(result.code, 0, result.stdout + result.stderr);
  assert.equal(JSON.parse(result.stdout).job.result, '完了');
  assert.equal(polls, 2);
  state = 'awaiting_user';
  const attention = await cli(
    ['jobs', 'wait', jobId, '--interval', '0.05', '--timeout', '0', '--json'],
    { env: fixture.env },
  );
  assert.equal(attention.code, 0);
  assert.equal(JSON.parse(attention.stdout).job.state, 'awaiting_user');
  const timeout = await cli(
    ['jobs', 'wait', jobId, '--interval', '1', '--timeout', '0.05', '--json'],
    { env: fixture.env },
  );
  assert.equal(timeout.code, 3);
  assert.equal(
    fixture.requests.filter((entry) => entry.method === 'POST').length,
    0,
  );
});

test('legacy descriptors cannot authenticate a typed desktop operation', async (t) => {
  const directory = path.join(await fixture(t), 'private-state');
  await mkdir(directory, { mode: 0o700 });
  await writeFile(
    path.join(directory, 'default.json'),
    JSON.stringify({
      version: 1,
      address: `http://127.0.0.1:12345/${'a'.repeat(48)}`,
      cwd: process.cwd(),
      createdAt: 'now',
    }),
    { mode: 0o600 },
  );
  const result = await cli(['info', '--json'], {
    env: { IRORI_CLI_CONFIG_DIR: directory },
  });
  assert.equal(result.code, 3);
  assert.match(result.stdout, /not a desktop connection/);
});

test('a stopped desktop keeps its grant and becomes usable again after descriptor refresh', async (t) => {
  const fixture = await desktop(t, (_, response) =>
    response.end(JSON.stringify({ version: 1, info })),
  );
  await writeFile(
    fixture.file,
    JSON.stringify({ ...fixture.descriptor, active: false }),
    { mode: 0o600 },
  );
  const stopped = await cli(['info', '--json'], { env: fixture.env });
  assert.equal(stopped.code, 3);
  assert.match(stopped.stdout, /irori is not running/);
  assert.doesNotMatch(stopped.stdout, /not a desktop connection/);
  assert.doesNotMatch(
    stopped.stdout + stopped.stderr,
    new RegExp(desktopToken),
  );
  assert.equal(fixture.requests.length, 0);

  await writeFile(fixture.file, JSON.stringify(fixture.descriptor), {
    mode: 0o600,
  });
  const resumed = await cli(['info', '--json'], { env: fixture.env });
  assert.equal(resumed.code, 0);
  assert.deepEqual(JSON.parse(resumed.stdout), { version: 1, info });
  assert.equal(fixture.requests.length, 1);
});

test('desktop credentials never leave their bare loopback endpoint', async (t) => {
  const fixture = await desktop(t, (_, response) =>
    response.end(JSON.stringify({ version: 1, info })),
  );
  for (const address of [
    'https://127.0.0.1:12345',
    'http://localhost:12345',
    'http://example.com:12345',
    `${fixture.descriptor.address}/unexpected`,
    `${fixture.descriptor.address}?token=${desktopToken}`,
  ]) {
    await writeFile(
      fixture.file,
      JSON.stringify({ ...fixture.descriptor, address }),
      { mode: 0o600 },
    );
    const result = await cli(['info', '--json'], { env: fixture.env });
    assert.equal(result.code, 3);
    assert.doesNotMatch(
      result.stdout + result.stderr,
      new RegExp(desktopToken),
    );
  }
  assert.equal(fixture.requests.length, 0);
});

test('invalid and redirected replies fail without leaking a token', async (t) => {
  let mode = 'malformed';
  const fixture = await desktop(t, (_, response) => {
    if (mode === 'malformed') response.end('{');
    else if (mode === 'redirect')
      response
        .writeHead(302, { location: `http://example.com/${desktopToken}` })
        .end('{}');
    else if (mode === 'token')
      response.end(
        JSON.stringify({
          version: 1,
          job: job('succeeded', { result: `Never show ${desktopToken}` }),
        }),
      );
  });
  const bad = await cli(['info', '--json'], { env: fixture.env });
  assert.equal(bad.code, 4);
  mode = 'redirect';
  const redirect = await cli(['info', '--json'], { env: fixture.env });
  assert.equal(redirect.code, 1);
  assert.doesNotMatch(
    redirect.stdout + redirect.stderr,
    new RegExp(desktopToken),
  );
  mode = 'token';
  const token = await cli(['jobs', 'get', jobId, '--json'], {
    env: fixture.env,
  });
  assert.equal(token.code, 0);
  assert.doesNotMatch(token.stdout + token.stderr, new RegExp(desktopToken));
});

test(
  'a stalled metadata preflight expires without submitting a mutation',
  { timeout: 5000 },
  async (t) => {
    let received;
    const requested = new Promise((resolve) => {
      received = resolve;
    });
    const fixture = await desktop(t, ({ method, route }, response) => {
      assert.equal(method, 'GET');
      assert.equal(route, '/v1/info');
      response.writeHead(200);
      response.flushHeaders();
      received();
    });
    // Native I/O may take longer than this budget on a loaded Windows runner.
    // Advance the deadline only after observing the intended transport phase.
    t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 0 });
    const started = startJob(
      { connection: 'default', connectionFile: fixture.file, timeout: 0.05 },
      vaultId,
      'Task',
      'intent',
    );
    const expired = assert.rejects(started, (error) => {
      assert.equal(error.code, 'CONNECTION');
      assert.match(error.message, /Timed out/);
      assert.doesNotMatch(error.message, new RegExp(desktopToken));
      return true;
    });
    await requested;
    t.mock.timers.tick(50);
    await expired;
    assert.equal(fixture.requests.length, 1);
    assert.equal(
      fixture.requests.filter((entry) => entry.method === 'POST').length,
      0,
    );
  },
);

test(
  'an accepted mutation with an incomplete reply expires within the shared deadline without retrying',
  { timeout: 5000 },
  async (t) => {
    let received;
    const accepted = new Promise((resolve) => {
      received = resolve;
    });
    const fixture = await desktop(t, ({ method, route, body }, response) => {
      if (route === '/v1/info') {
        assert.equal(method, 'GET');
        t.mock.timers.tick(25);
        response.end(JSON.stringify({ version: 1, info }));
        return;
      }
      assert.equal(method, 'POST');
      assert.equal(route, '/v1/jobs');
      assert.deepEqual(body, {
        scopeId: vaultId,
        task: 'Task',
        requestKey: 'intent',
      });
      response.writeHead(202);
      response.flushHeaders();
      received();
    });
    t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: 0 });
    const started = startJob(
      { connection: 'default', connectionFile: fixture.file, timeout: 0.05 },
      vaultId,
      'Task',
      'intent',
    );
    let settled = false;
    const expired = assert.rejects(started, (error) => {
      settled = true;
      assert.equal(error.code, 'CONNECTION');
      assert.match(error.message, /Timed out/);
      assert.doesNotMatch(error.message, new RegExp(desktopToken));
      return true;
    });
    await accepted;
    // Metadata consumed half the total budget: POST gets only the remaining half.
    t.mock.timers.tick(24);
    await Promise.resolve();
    assert.equal(settled, false);
    t.mock.timers.tick(1);
    await expired;
    assert.equal(
      fixture.requests.filter((entry) => entry.route === '/v1/info').length,
      1,
    );
    assert.equal(
      fixture.requests.filter((entry) => entry.method === 'POST').length,
      1,
    );
  },
);

test('incur stdio MCP exposes only typed desktop tools and calls the configured connection', async (t) => {
  const fixture = await desktop(t, ({ route }, response) =>
    response.end(
      JSON.stringify(
        route === '/v1/info'
          ? { version: 1, info }
          : { version: 1, job: job('succeeded', { result: 'MCP result' }) },
      ),
    ),
  );
  const session = await mcp(
    t,
    ['--connection-file', fixture.file],
    fixture.env,
  );
  const list = await session.request('tools/list', {});
  const tools = list.result.tools;
  assert.deepEqual(tools.map((tool) => tool.name).sort(), [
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
  ]);
  assert.equal(
    tools.find((tool) => tool.name === 'irori_info').annotations.readOnlyHint,
    true,
  );
  assert.equal(
    tools.find((tool) => tool.name === 'irori_jobs_start').annotations
      .destructiveHint,
    true,
  );
  const result = await session.request('tools/call', {
    name: 'irori_info',
    arguments: {},
  });
  assert.ok(!result.error, JSON.stringify(result));
  assert.equal(result.result.isError, undefined);
  assert.match(JSON.stringify(result.result), /Project workspace/);
  const changed = await session.request('tools/call', {
    name: 'irori_info',
    arguments: { connection: 'another-grant' },
  });
  assert.equal(changed.result.isError, true);
  assert.match(JSON.stringify(changed.result), /cannot switch connections/);
  const start = await session.request('tools/call', {
    name: 'irori_jobs_start',
    arguments: {
      vault: vaultId,
      task: 'Task through MCP',
      requestKey: 'mcp-intent',
    },
  });
  assert.ok(!start.result.isError, JSON.stringify(start));
  assert.equal(
    fixture.requests.filter((entry) => entry.method === 'POST').length,
    1,
  );
  assert.doesNotMatch(
    JSON.stringify([list, result, changed, start]) + session.stderr(),
    new RegExp(desktopToken),
  );
});
