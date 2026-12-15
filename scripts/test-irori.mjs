import { spawnSync } from 'node:child_process';
import { access } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

if (!process.env.IRORI_SOURCE) {
  console.error(
    'Set IRORI_SOURCE to a local irori checkout with its development dependencies installed.',
  );
  process.exitCode = 2;
} else {
  const loader = path.join(
    path.resolve(process.env.IRORI_SOURCE),
    'node_modules/tsx/dist/loader.mjs',
  );
  await access(loader);
  const child = spawnSync(
    process.execPath,
    [
      '--import',
      pathToFileURL(loader).href,
      '--test',
      'tests/compatibility.mjs',
    ],
    {
      stdio: 'inherit',
      env: process.env,
    },
  );
  process.exitCode = child.status ?? 1;
}
