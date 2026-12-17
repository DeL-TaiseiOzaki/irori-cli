import { createCli } from './incur-cli.js';

// The reproducible plugin build embeds the owning CLI version.
declare const IRORI_PLUGIN_VERSION: string;

/** A directory-installed plugin uses one explicit local grant, without argv discovery. */
export async function start(): Promise<void> {
  const cancellation = new AbortController();
  const cancel = () => {
    cancellation.abort();
    process.stdin.destroy();
  };
  process.once('SIGINT', cancel);
  process.once('SIGTERM', cancel);
  const binding = { connection: 'irori-claude' };
  try {
    await createCli(cancellation.signal, binding, binding, {
      version: IRORI_PLUGIN_VERSION,
      command: 'node ${CLAUDE_PLUGIN_ROOT}/server/main.mjs',
    }).serve(['--connection', binding.connection, '--mcp'], {
      exit: (code) => {
        process.exitCode = code;
      },
    });
  } finally {
    process.removeListener('SIGINT', cancel);
    process.removeListener('SIGTERM', cancel);
  }
}
