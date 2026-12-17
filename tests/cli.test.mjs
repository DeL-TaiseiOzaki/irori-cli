import { test } from 'node:test';
import { execFileSync } from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import assert from 'node:assert/strict';
import fsPromises, {
  chmod,
  mkdir,
  readFile,
  stat,
  symlink,
  writeFile,
} from 'node:fs/promises';
import path from 'node:path';
import { bridgeAddress, sendCommand } from '../dist/protocol.js';
import { readConnection, saveConnection } from '../dist/connections.js';
import { bridge, cli, fixture, token } from './helpers.mjs';

test('local help and version work without an irori connection', async () => {
  const local = await cli(['--help']);
  assert.equal(local.code, 0);
  assert.match(local.stdout, /bridge save/);
  assert.match(local.stdout, /not a remote or always-on/);
  const version = await cli(['--json', '--version']);
  assert.equal(version.code, 0);
  assert.equal(JSON.parse(version.stdout).report, '0.3.0');
});

test('forwards Unicode arguments, host options and cwd without shell interpretation', async (t) => {
  const cwd = await fixture(t);
  let received;
  const server = await bridge(t, (request, response) => {
    received = request;
    response.end(JSON.stringify({ ok: true, report: '完了しました。' }));
  });
  const args = ['set', '日本語の vault', '--name', '$(never-run) `literal`'];
  const result = await cli(args, {
    env: { IRORI_COMMAND: server.address },
    cwd,
  });
  assert.equal(result.code, 0);
  assert.equal(result.stdout, '完了しました。\n');
  assert.equal(result.stderr, '');
  assert.deepEqual(received, { argv: args, cwd });
});

test('help is forwarded to irori and --json preserves its text report', async (t) => {
  const server = await bridge(t, ({ argv }, response) => {
    assert.deepEqual(argv, ['help']);
    response.end(
      JSON.stringify({ ok: true, report: 'Current desktop help\n' }),
    );
  });
  const result = await cli(['--json', 'help'], {
    env: { IRORI_COMMAND: server.address },
  });
  assert.equal(result.code, 0);
  assert.deepEqual(JSON.parse(result.stdout), {
    ok: true,
    report: 'Current desktop help\n',
  });
  assert.equal(result.stderr, '');
});

test('irori refusals are nonzero JSON results and are never retried', async (t) => {
  let count = 0;
  const server = await bridge(t, (_, response) => {
    count++;
    response.end(
      JSON.stringify({
        ok: false,
        error: 'That vault was not handed to this request.',
      }),
    );
  });
  const result = await cli(['--json', 'list'], {
    env: { IRORI_COMMAND: server.address },
  });
  assert.equal(result.code, 1);
  assert.deepEqual(JSON.parse(result.stdout), {
    ok: false,
    error: {
      code: 'COMMAND',
      message: 'That vault was not handed to this request.',
    },
  });
  assert.equal(result.stderr, '');
  assert.equal(count, 1);
});

test('call reads a complete Unicode task from stdin', async (t) => {
  let received;
  const server = await bridge(t, ({ argv }, response) => {
    received = argv;
    response.end(JSON.stringify({ ok: true, report: 'Delegated report' }));
  });
  const result = await cli(['call', 'Research'], {
    env: { IRORI_COMMAND: server.address },
    input: '一行目\n二行目\n',
  });
  assert.equal(result.code, 0);
  assert.deepEqual(received, ['call', 'Research', '一行目\n二行目\n']);
});

test('empty and oversized piped tasks fail before a request', async (t) => {
  let count = 0;
  const server = await bridge(t, () => {
    count++;
  });
  for (const input of ['', 'a'.repeat(30001)]) {
    const result = await cli(['--json', 'call', 'Research'], {
      env: { IRORI_COMMAND: server.address },
      input,
    });
    assert.equal(result.code, 2);
    assert.equal(JSON.parse(result.stdout).error.code, 'USAGE');
  }
  assert.equal(count, 0);
});

test('oversized arguments fail locally without sending a mutation', async (t) => {
  let count = 0;
  const server = await bridge(t, () => {
    count++;
  });
  const result = await cli(['comment', 'note.md', 'a'.repeat(4097)], {
    env: { IRORI_COMMAND: server.address },
  });
  assert.equal(result.code, 2);
  assert.equal(count, 0);
});

test('saves a capability privately, uses the exported cwd from another process, and removes it', async (t) => {
  const root = await fixture(t);
  const directory = path.join(root, 'state');
  const source = path.join(root, 'source 日本語');
  const outside = path.join(root, 'outside');
  await mkdir(source);
  await mkdir(outside);
  const received = [];
  const server = await bridge(t, (request, response) => {
    received.push(request);
    response.end(JSON.stringify({ ok: true, report: 'OK' }));
  });
  const exported = await cli(['bridge', 'save', 'desktop'], {
    env: { IRORI_COMMAND: server.address, IRORI_CLI_CONFIG_DIR: directory },
    cwd: source,
  });
  assert.equal(exported.code, 0, exported.stderr);
  assert.doesNotMatch(exported.stdout + exported.stderr, new RegExp(token));
  assert.deepEqual(received[0], { argv: ['help'], cwd: source });
  const file = path.join(directory, 'desktop.json');
  if (process.platform !== 'win32') {
    assert.equal((await stat(directory)).mode & 0o777, 0o700);
    assert.equal((await stat(file)).mode & 0o777, 0o600);
  }
  assert.equal(
    JSON.parse(await readFile(file, 'utf8')).address,
    server.address,
  );
  const env = { IRORI_CLI_CONFIG_DIR: directory };
  const result = await cli(
    ['--connection', 'desktop', 'move', 'draft.md', 'ready.md'],
    { env, cwd: outside },
  );
  assert.equal(result.code, 0);
  assert.deepEqual(received.at(-1), {
    argv: ['move', 'draft.md', 'ready.md'],
    cwd: source,
  });
  const override = await cli(
    ['--connection', 'desktop', '--cwd', outside, 'list'],
    { env, cwd: outside },
  );
  assert.equal(override.code, 0);
  assert.equal(received.at(-1).cwd, outside);
  const list = await cli(['bridge', 'list'], { env });
  assert.equal(list.stdout, 'desktop\n');
  assert.doesNotMatch(list.stdout, new RegExp(token));
  const removed = await cli(['bridge', 'remove', 'desktop'], { env });
  assert.equal(removed.code, 0);
  const missing = await cli(['--json', '--connection', 'desktop', 'list'], {
    env,
  });
  assert.equal(missing.code, 3);
  assert.equal(JSON.parse(missing.stdout).error.code, 'CONNECTION');
});

test('save does not overwrite an existing connection and named selection wins over inherited env', async (t) => {
  const directory = path.join(await fixture(t), 'state');
  let firstCalls = 0;
  let secondCalls = 0;
  const first = await bridge(t, (_, response) => {
    firstCalls++;
    response.end(JSON.stringify({ ok: true, report: 'first' }));
  });
  const second = await bridge(t, (_, response) => {
    secondCalls++;
    response.end(JSON.stringify({ ok: true, report: 'second' }));
  });
  const env = { IRORI_CLI_CONFIG_DIR: directory, IRORI_COMMAND: first.address };
  assert.equal((await cli(['bridge', 'save'], { env })).code, 0);
  assert.equal(
    (
      await cli(['bridge', 'save'], {
        env: { ...env, IRORI_COMMAND: second.address },
      })
    ).code,
    2,
  );
  const named = await cli(['--connection', 'default', 'list'], {
    env: { ...env, IRORI_COMMAND: second.address },
  });
  assert.equal(named.stdout, 'first\n');
  const inherited = await cli(['list'], {
    env: { ...env, IRORI_COMMAND: second.address },
  });
  assert.equal(inherited.stdout, 'second\n');
  const fallback = await cli(['list'], {
    env: { IRORI_CLI_CONFIG_DIR: directory },
  });
  assert.equal(fallback.stdout, 'first\n');
  assert.equal(firstCalls, 3);
  assert.equal(secondCalls, 2);
});

test('saving without an inherited run or with a bad name fails without leaking a token', async (t) => {
  const env = { IRORI_CLI_CONFIG_DIR: path.join(await fixture(t), 'state') };
  const missing = await cli(['--json', 'bridge', 'save'], { env });
  assert.equal(missing.code, 3);
  assert.match(
    JSON.parse(missing.stdout).error.message,
    /active irori agent run/,
  );
  const invalidName = await cli(
    ['--json', '--connection', '../escape', 'list'],
    { env },
  );
  assert.equal(invalidName.code, 2);
});

test('saved connections expire when the source bridge closes', async (t) => {
  const directory = path.join(await fixture(t), 'state');
  const server = await bridge(t, (_, response) =>
    response.end(JSON.stringify({ ok: true, report: 'OK' })),
  );
  await cli(['bridge', 'save'], {
    env: { IRORI_CLI_CONFIG_DIR: directory, IRORI_COMMAND: server.address },
  });
  await server.close();
  const expired = await cli(['--json', 'list'], {
    env: { IRORI_CLI_CONFIG_DIR: directory },
  });
  assert.equal(expired.code, 3);
  assert.doesNotMatch(expired.stdout + expired.stderr, new RegExp(token));
});

test('rejects untrusted destinations and never prints their token', async () => {
  const secret = 'b'.repeat(48);
  for (const address of [
    `https://127.0.0.1:1234/${secret}`,
    `http://example.com:1234/${secret}`,
    `http://127.0.0.1:1234/${secret}?x=y`,
    `http://user:password@127.0.0.1:1234/${secret}`,
    `http://localhost:1234/${secret}`,
    'not a URL',
  ]) {
    assert.throws(() => bridgeAddress(address), /bridge|address/);
    const result = await cli(['--json', 'list'], {
      env: { IRORI_COMMAND: address },
    });
    assert.equal(result.code, 3);
    assert.doesNotMatch(result.stdout + result.stderr, new RegExp(secret));
  }
});

test('rejects corrupt connection data and files with unsafe permissions', async (t) => {
  const directory = path.join(await fixture(t), 'state');
  await mkdir(directory, { mode: 0o700 });
  const file = path.join(directory, 'default.json');
  await writeFile(file, 'null', { mode: 0o600 });
  await assert.rejects(readConnection(directory, 'default'), /invalid/);
  await writeFile(file, '{');
  await assert.rejects(readConnection(directory, 'default'), /invalid JSON/);
  if (process.platform !== 'win32') {
    await chmod(file, 0o644);
    await assert.rejects(readConnection(directory, 'default'), /private/);
    await chmod(directory, 0o755);
    await assert.rejects(readConnection(directory, 'default'), /private/);
  }
});

test(
  'rejects symlinked storage and connection files',
  { skip: process.platform === 'win32' },
  async (t) => {
    const root = await fixture(t);
    const target = path.join(root, 'real');
    const linked = path.join(root, 'linked');
    await mkdir(target, { mode: 0o700 });
    await symlink(target, linked, 'dir');
    await assert.rejects(readConnection(linked, 'default'), /not a link/);
    await writeFile(path.join(root, 'secret'), '{}', { mode: 0o600 });
    await symlink(path.join(root, 'secret'), path.join(target, 'default.json'));
    await assert.rejects(readConnection(target, 'default'), /Cannot open/);
  },
);

test('concurrent saves leave one complete private connection and refuse the other', async (t) => {
  const directory = path.join(await fixture(t), 'state');
  const connection = {
    version: 1,
    address: `http://127.0.0.1:1234/${token}`,
    cwd: process.cwd(),
    createdAt: new Date().toISOString(),
  };
  const results = await Promise.allSettled([
    saveConnection(directory, 'desktop', connection),
    saveConnection(directory, 'desktop', connection),
  ]);
  assert.equal(
    results.filter((result) => result.status === 'fulfilled').length,
    1,
  );
  assert.equal(
    results.filter((result) => result.status === 'rejected').length,
    1,
  );
  assert.deepEqual(await readConnection(directory, 'desktop'), connection);
});

test('invalid command-line options return usage errors without connecting', async () => {
  for (const args of [
    ['--unknown'],
    ['--timeout', '-1', 'list'],
    ['--cwd', 'relative', 'list'],
    ['--connection'],
    ['bridge', 'list', 'unexpected'],
    ['bridge', 'bogus'],
  ]) {
    const result = await cli(['--json', ...args]);
    assert.equal(result.code, 2, JSON.stringify(args));
    assert.equal(JSON.parse(result.stdout).error.code, 'USAGE');
  }
});

test('JSON output mode does not depend on option order, and command arguments are untouched', async (t) => {
  const bad = await cli(['--unknown', '--json']);
  assert.equal(bad.code, 2);
  assert.equal(JSON.parse(bad.stdout).error.code, 'USAGE');
  assert.equal(bad.stderr, '');
  const help = await cli(['--help', '--json']);
  assert.equal(help.code, 0);
  assert.match(JSON.parse(help.stdout).report, /Usage/);
  const server = await bridge(t, ({ argv }, response) => {
    assert.deepEqual(argv, ['list', '--json']);
    response.end(JSON.stringify({ ok: true, report: 'plain text' }));
  });
  const forwarded = await cli(['list', '--json'], {
    env: { IRORI_COMMAND: server.address },
  });
  assert.equal(forwarded.stdout, 'plain text\n');
});

test(
  'a non-regular connection file cannot block the CLI',
  { skip: process.platform === 'win32' },
  async (t) => {
    const directory = path.join(await fixture(t), 'state');
    await mkdir(directory, { mode: 0o700 });
    execFileSync('mkfifo', [path.join(directory, 'default.json')]);
    const result = await cli(['--json', 'list'], {
      env: { IRORI_CLI_CONFIG_DIR: directory },
    });
    assert.equal(result.code, 3);
    assert.equal(JSON.parse(result.stdout).error.code, 'CONNECTION');
  },
);

test('cancelling connection publication leaves no saved capability', async (t) => {
  const directory = path.join(await fixture(t), 'state');
  const connection = {
    version: 1,
    address: `http://127.0.0.1:1234/${token}`,
    cwd: process.cwd(),
    createdAt: new Date().toISOString(),
  };
  await assert.rejects(
    saveConnection(directory, 'cancelled', connection, AbortSignal.abort()),
    (error) => error.code === 'CANCELLED',
  );
  await mkdir(directory, { mode: 0o700 });
  // Deliver the abort at real filesystem completion boundaries. Watch notifications
  // may arrive after the entire operation on macOS and cannot schedule this test.
  for (const operation of ['writeFile', 'link']) {
    const controller = new AbortController();
    const original = fsPromises[operation];
    const intercepted = t.mock.method(
      fsPromises,
      operation,
      async (...args) => {
        const result = await original(...args);
        controller.abort();
        return result;
      },
    );
    syncBuiltinESMExports();
    try {
      await assert.rejects(
        saveConnection(directory, 'cancelled', connection, controller.signal),
        (error) => error.code === 'CANCELLED',
      );
      await assert.rejects(
        readConnection(directory, 'cancelled'),
        /No saved|Cannot open/,
      );
    } finally {
      intercepted.mock.restore();
      syncBuiltinESMExports();
    }
  }
});

test('malformed and non-protocol replies produce protocol errors', async (t) => {
  for (const body of [
    '{',
    'null',
    '{"ok":true,"report":7}',
    '{"ok":false,"error":false}',
  ]) {
    const server = await bridge(t, (_, response) => response.end(body));
    const result = await cli(['--json', 'list'], {
      env: { IRORI_COMMAND: server.address },
    });
    assert.equal(result.code, 4);
    assert.equal(JSON.parse(result.stdout).error.code, 'PROTOCOL');
  }
});

test('redirects and forged tokens cannot send a command to another endpoint', async (t) => {
  let targetCalls = 0;
  const target = await bridge(t, (_, response) => {
    targetCalls++;
    response.end('{}');
  });
  const server = await bridge(t, (_, response) =>
    response.writeHead(302, { location: target.address }).end(),
  );
  const result = await cli(['--json', 'list'], {
    env: { IRORI_COMMAND: server.address },
  });
  assert.equal(result.code, 3);
  assert.equal(targetCalls, 0);
  const forged = await cli(['list'], {
    env: { IRORI_COMMAND: target.address.replace(token, 'b'.repeat(48)) },
  });
  assert.equal(forged.code, 3);
  assert.equal(targetCalls, 0);
});

test('bounds the response size and does not print its contents', async (t) => {
  const server = await bridge(t, (_, response) =>
    response.end('x'.repeat(16 * 1024 * 1024 + 1)),
  );
  const result = await cli(['--json', 'list'], {
    env: { IRORI_COMMAND: server.address },
  });
  assert.equal(result.code, 4);
  assert.match(JSON.parse(result.stdout).error.message, /too large/);
  assert.ok(result.stdout.length < 500);
});

test('the deadline covers a stalled response body after headers, without a retry', async (t) => {
  let count = 0;
  const server = await bridge(t, (_, response) => {
    count++;
    response.writeHead(200);
    response.flushHeaders();
  });
  const result = await cli(['--json', '--timeout', '0.05', 'list'], {
    env: { IRORI_COMMAND: server.address },
  });
  assert.equal(result.code, 3);
  assert.match(JSON.parse(result.stdout).error.message, /may still complete/);
  assert.equal(count, 1);
});

test('aborting an in-flight request closes it and reports uncertain completion', async (t) => {
  const controller = new AbortController();
  let closed;
  const disconnected = new Promise((resolve) => {
    closed = resolve;
  });
  const server = await bridge(t, (_, response) => {
    response.on('close', closed);
    controller.abort();
  });
  await assert.rejects(
    sendCommand(server.address, ['call', 'Research', 'Task'], process.cwd(), {
      timeoutMs: 1000,
      signal: controller.signal,
    }),
    (error) =>
      error.code === 'CANCELLED' && /may still complete/.test(error.message),
  );
  await disconnected;
});

test(
  'SIGINT interrupts stdin and an accepted command',
  { skip: process.platform === 'win32' },
  async (t) => {
    let sent;
    const accepted = new Promise((resolve) => {
      sent = resolve;
    });
    const server = await bridge(t, () => sent());
    const result = await cli(['--json', '--timeout', '0', 'list'], {
      env: { IRORI_COMMAND: server.address },
      signal: (child) => {
        accepted.then(() => child.kill('SIGINT'));
      },
    });
    assert.equal(result.code, 130);
    assert.equal(JSON.parse(result.stdout).error.code, 'CANCELLED');
    const stdin = await cli(['--json', 'call', 'Research'], {
      env: { IRORI_COMMAND: server.address },
      keepInputOpen: true,
      signal: (child) => {
        setTimeout(() => child.kill('SIGINT'), 200);
      },
    });
    assert.equal(stdin.code, 130);
    assert.equal(JSON.parse(stdin.stdout).error.code, 'CANCELLED');
  },
);
