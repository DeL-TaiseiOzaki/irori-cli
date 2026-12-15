import path from 'node:path';
import { readFileSync } from 'node:fs';
import { CliError, exitCodes } from './errors.js';
import { bridgeAddress, limits, sendCommand } from './protocol.js';
import {
  connectionDirectory,
  listConnections,
  readConnection,
  removeConnection,
  saveConnection,
} from './connections.js';

const help = `irori-cli — use the command bridge of a running irori agent

Usage: irori-cli [options] <irori command> [arguments...]
       irori-cli [options] bridge save [name]
       irori-cli [options] bridge list
       irori-cli [options] bridge remove [name]

Options (before the command):
  --json               Write one JSON result to stdout, including errors
  --connection <name>  Use a saved connection (default name: default)
  --cwd <folder>       Resolve paths from this folder on irori's computer
  --timeout <seconds>  Total wait (default: 120; 0: unlimited)
  --help               Show this local help without connecting
  --version            Show the CLI version without connecting
  --                   Pass the remaining arguments directly to irori

"irori-cli help" gets the connected irori's authoritative command help.
Every irori argument after the command is forwarded unchanged. "call <vault>"
also reads a task from piped stdin. JSON wraps irori's text report; it does
not turn vaults or sessions into structured objects.

Inside an active irori run: irori-cli bridge save desktop
From another local tool:   irori-cli --connection desktop list
The connection ends with that run. It is not a remote or always-on service.
`;

export interface CliIO {
  env: NodeJS.ProcessEnv;
  cwd: string;
  input: AsyncIterable<string | Buffer>;
  isTTY: boolean;
  stdout: (text: string) => void;
  stderr: (text: string) => void;
  signal?: AbortSignal;
}

async function stdinTask(io: CliIO): Promise<string> {
  let task = '';
  try {
    for await (const chunk of io.input) {
      task += chunk.toString();
      if (task.length > limits.task)
        throw new CliError(
          'USAGE',
          "The task exceeds irori's 30000-character limit.",
        );
    }
  } catch (error) {
    if (io.signal?.aborted) throw new CliError('CANCELLED', 'Cancelled.');
    if (error instanceof CliError) throw error;
    throw new CliError('USAGE', 'Could not read the task from stdin.');
  }
  if (!task.trim())
    throw new CliError(
      'USAGE',
      'A task is required on stdin or as the third call argument.',
    );
  return task;
}

export async function run(argv: string[], io: CliIO): Promise<number> {
  // Recognize output mode before parsing errors; ignore flags after the command.
  let json = false;
  for (
    let index = 0;
    index < argv.length && argv[index]?.startsWith('--');
    index++
  ) {
    const flag = argv[index];
    if (flag === '--') break;
    if (flag === '--json') json = true;
    if (['--connection', '--cwd', '--timeout'].includes(flag!)) {
      if (!argv[index + 1]?.startsWith('--')) index++;
    }
  }
  const args = [...argv];
  const options: { name?: string; cwd?: string; timeoutMs: number } = {
    timeoutMs: 120000,
  };
  const output = (report: string) =>
    io.stdout(
      json
        ? JSON.stringify({ ok: true, report }) + '\n'
        : report.endsWith('\n')
          ? report
          : report + '\n',
    );
  try {
    while (args[0]?.startsWith('--')) {
      const flag = args.shift()!;
      if (flag === '--') break;
      if (flag === '--json') {
        json = true;
        continue;
      }
      if (flag === '--help') {
        output(help);
        return 0;
      }
      if (flag === '--version') {
        const { version } = JSON.parse(
          readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
        ) as { version: string };
        output(version);
        return 0;
      }
      if (!['--connection', '--cwd', '--timeout'].includes(flag))
        throw new CliError(
          'USAGE',
          `Unknown option "${flag}". Use --help for CLI options.`,
        );
      const value = args.shift();
      if (!value || value.startsWith('--'))
        throw new CliError('USAGE', `A value is required for ${flag}.`);
      if (flag === '--connection') options.name = value;
      else if (flag === '--cwd') {
        if (!path.isAbsolute(value))
          throw new CliError(
            'USAGE',
            "--cwd must be an absolute path on irori's computer.",
          );
        options.cwd = value;
      } else {
        const seconds = Number(value);
        if (!Number.isFinite(seconds) || seconds < 0 || seconds > 2147483)
          throw new CliError(
            'USAGE',
            '--timeout must be seconds between 0 and 2147483.',
          );
        options.timeoutMs = seconds * 1000;
      }
    }
    if (!args.length) {
      output(help);
      return 0;
    }
    const directory = connectionDirectory(io.env);
    if (args[0] === 'bridge') {
      const [, action, suppliedName, ...extra] = args;
      if (
        extra.length ||
        !['save', 'list', 'remove'].includes(action ?? '') ||
        (action === 'list' && suppliedName)
      )
        throw new CliError(
          'USAGE',
          'Use bridge save [name], bridge list, or bridge remove [name].',
        );
      const name = suppliedName ?? options.name ?? 'default';
      if (action === 'list') {
        const names = await listConnections(directory);
        output(names.length ? names.join('\n') : 'No saved connections.');
      } else if (action === 'remove') {
        await removeConnection(directory, name);
        output(
          `Removed local connection "${name}". This does not stop irori or revoke a copied token.`,
        );
      } else {
        if (!io.env.IRORI_COMMAND)
          throw new CliError(
            'CONNECTION',
            'Save a connection inside an active irori agent run that supplies IRORI_COMMAND.',
          );
        const address = bridgeAddress(io.env.IRORI_COMMAND).href;
        const cwd = options.cwd ?? io.cwd;
        await sendCommand(address, ['help'], cwd, {
          ...options,
          signal: io.signal,
        });
        await saveConnection(
          directory,
          name,
          {
            version: 1,
            address,
            cwd,
            createdAt: new Date().toISOString(),
          },
          io.signal,
        );
        output(
          `Saved connection "${name}" for other local tools. It expires when this irori run ends.`,
        );
      }
      return 0;
    }
    let address: string;
    let cwd = options.cwd ?? io.cwd;
    if (!options.name && io.env.IRORI_COMMAND) address = io.env.IRORI_COMMAND;
    else {
      const saved = await readConnection(directory, options.name ?? 'default');
      address = saved.address;
      cwd = options.cwd ?? saved.cwd;
    }
    if (args[0] === 'call' && args.length === 2) {
      if (io.isTTY)
        throw new CliError(
          'USAGE',
          'Supply a call task as an argument or pipe it on stdin.',
        );
      args.push(await stdinTask(io));
    }
    output(
      await sendCommand(address, args, cwd, { ...options, signal: io.signal }),
    );
    return 0;
  } catch (error) {
    const failure =
      error instanceof CliError
        ? error
        : new CliError(
            'CONNECTION',
            'Cannot access local connection storage. Check its location and permissions.',
          );
    if (json)
      io.stdout(
        JSON.stringify({
          ok: false,
          error: { code: failure.code, message: failure.message },
        }) + '\n',
      );
    else io.stderr(`irori-cli: ${failure.message}\n`);
    return exitCodes[failure.code];
  }
}
