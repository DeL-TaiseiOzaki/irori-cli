'use strict';

/** The same stable Node range as irori-cli's package.json; Node 25 is excluded. */
function supportsNode(version) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  if (!match) return false;
  const major = Number(match[1]);
  return major >= 26 || (major === 24 && Number(match[2]) >= 15);
}

async function start() {
  if (!supportsNode(process.versions.node)) {
    process.stderr.write(
      'irori Jobs requires Node.js ^24.15.0 || >=26.0.0. Select a supported Node executable and restart this integration.\n',
    );
    process.exitCode = 2;
    return;
  }
  try {
    await import('./dist/main.js');
  } catch {
    process.stderr.write(
      'Cannot start the bundled irori CLI. Reinstall the complete integration package.\n',
    );
    process.exitCode = 1;
  }
}

module.exports = { supportsNode, start };
if (require.main === module) void start();
