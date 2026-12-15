import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { cli, fixture } from './helpers.mjs';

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
