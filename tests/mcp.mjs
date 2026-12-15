import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { executable } from './helpers.mjs';

export async function mcp(t, args, env) {
  const child = spawn(process.execPath, [executable, '--mcp', ...args], {
    env: { ...process.env, ...env },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let stderr = '';
  child.stderr.setEncoding('utf8').on('data', (text) => {
    stderr += text;
  });
  const input = createInterface({ input: child.stdout });
  const pending = new Map();
  let next = 0;
  input.on('line', (line) => {
    const message = JSON.parse(line);
    const item = pending.get(message.id);
    if (item) {
      pending.delete(message.id);
      clearTimeout(item.timer);
      item.resolve(message);
    }
  });
  const exited = new Promise((resolve) =>
    child.on('close', (code) => resolve(code)),
  );
  t.after(async () => {
    child.stdin.end();
    const timer = setTimeout(() => child.kill('SIGKILL'), 3000);
    await exited;
    clearTimeout(timer);
    for (const item of pending.values()) {
      clearTimeout(item.timer);
      item.reject(Error('MCP process stopped.'));
    }
  });
  const request = (method, params) =>
    new Promise((resolve, reject) => {
      const id = ++next;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(Error(`MCP ${method} timed out: ${stderr}`));
      }, 6000);
      pending.set(id, { resolve, reject, timer });
      child.stdin.write(
        JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n',
      );
    });
  const initialized = await request('initialize', {
    protocolVersion: '2024-11-05',
    capabilities: {},
    clientInfo: { name: 'irori-cli-fixture', version: '1' },
  });
  assert.ok(initialized.result, JSON.stringify(initialized));
  child.stdin.write(
    JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) +
      '\n',
  );
  return { request, stderr: () => stderr };
}

export function toolData(reply) {
  assert.ok(!reply.error && !reply.result?.isError, JSON.stringify(reply));
  assert.ok(
    reply.result.structuredContent,
    'Typed MCP tools return structured content.',
  );
  return reply.result.structuredContent;
}
