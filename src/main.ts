#!/usr/bin/env node
import { run } from './cli.js';
import { useIncur } from './routing.js';

const cancellation = new AbortController();
const cancel = () => {
  cancellation.abort();
  process.stdin.destroy();
};
process.once('SIGINT', cancel);
process.once('SIGTERM', cancel);
const argv = process.argv.slice(2);
if (useIncur(argv)) {
  const { serve } = await import('./incur-cli.js');
  await serve(argv, cancellation.signal);
} else {
  process.stdin.setEncoding('utf8');
  process.exitCode = await run(argv, {
    env: process.env,
    cwd: process.cwd(),
    input: process.stdin,
    isTTY: !!process.stdin.isTTY,
    stdout: (text) => {
      process.stdout.write(text);
    },
    stderr: (text) => {
      process.stderr.write(text);
    },
    signal: cancellation.signal,
  });
}
process.removeListener('SIGINT', cancel);
process.removeListener('SIGTERM', cancel);
