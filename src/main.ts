#!/usr/bin/env node
import { run } from './cli.js';

const cancellation = new AbortController();
const cancel = () => {
  cancellation.abort();
  process.stdin.destroy();
};
process.once('SIGINT', cancel);
process.once('SIGTERM', cancel);
process.stdin.setEncoding('utf8');
process.exitCode = await run(process.argv.slice(2), {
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
process.removeListener('SIGINT', cancel);
process.removeListener('SIGTERM', cancel);
