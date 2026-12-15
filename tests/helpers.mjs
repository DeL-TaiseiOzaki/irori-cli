import { spawn } from 'node:child_process';
import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const executable = fileURLToPath(
  new URL('../dist/main.js', import.meta.url),
);
export const token = 'a'.repeat(48);

export async function fixture(t) {
  const root = path.resolve(
    process.env.IRORI_CLI_TEST_ROOT || 'contents/work/tests',
  );
  await mkdir(root, { recursive: true });
  const folder = await mkdtemp(path.join(root, 'case-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  return folder;
}

export async function bridge(t, handler) {
  const server = http.createServer((request, response) => {
    let body = '';
    request.setEncoding('utf8');
    request.on('data', (chunk) => {
      body += chunk;
    });
    request.on('end', () => {
      if (request.url !== `/${token}` || request.method !== 'POST') {
        response
          .writeHead(404)
          .end(JSON.stringify({ ok: false, error: 'Not found' }));
        return;
      }
      handler(JSON.parse(body), response, request);
    });
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const close = () =>
    new Promise((resolve) => {
      server.closeAllConnections();
      server.close(resolve);
    });
  t.after(close);
  return {
    address: `http://127.0.0.1:${server.address().port}/${token}`,
    close,
  };
}

export function cli(
  args,
  { env = {}, input, cwd = process.cwd(), signal, keepInputOpen = false } = {},
) {
  return new Promise((resolve, reject) => {
    const childEnv = { ...process.env };
    delete childEnv.IRORI_COMMAND;
    delete childEnv.IRORI_CLI_CONFIG_DIR;
    const child = spawn(process.execPath, [executable, ...args], {
      cwd,
      env: { ...childEnv, ...env },
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
    });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8').on('data', (text) => {
      stdout += text;
    });
    child.stderr.setEncoding('utf8').on('data', (text) => {
      stderr += text;
    });
    child.on('error', reject);
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      reject(Error('CLI test exceeded 10 seconds.'));
    }, 10000);
    child.on('close', (code, killedBy) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr, signal: killedBy });
    });
    if (signal) signal(child);
    if (!keepInputOpen) child.stdin.end(input);
  });
}
