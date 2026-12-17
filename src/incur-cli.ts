import { Cli, Errors, z } from 'incur';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { CliError, exitCodes } from './errors.js';
import {
  cancelJob,
  desktopInfo,
  getJob,
  infoReply,
  jobReply,
  startJob,
  waitJob,
} from './desktop.js';
import {
  documentReply,
  entriesReply,
  fileHash,
  filePath,
  fileText,
  listFiles,
  listVaults,
  readFile,
  searchFiles,
  searchReply,
  vaultsReply,
  writeFile,
} from './storage.js';
import { personalAgentInstructions } from './personal-agent.js';

const globals = z.object({
  connection: z
    .string()
    .min(1)
    .max(64)
    .default('default')
    .describe('Named private desktop connection created in irori'),
  connectionFile: z
    .string()
    .min(1)
    .max(4096)
    .optional()
    .describe('Absolute private connection file path; overrides --connection'),
  timeout: z
    .number()
    .min(0)
    .max(2147483)
    .default(120)
    .describe('Total wait in seconds; 0 means unlimited'),
});
const jobArgs = z.object({
  id: z.string().min(1).max(160).describe('Job ID returned by irori'),
});
const vaultArg = z
  .string()
  .min(1)
  .max(256)
  .describe(
    'Granted vault ID or exact name; use vaults list to discover layers and roots',
  );
const fileArgs = z.object({
  vault: vaultArg,
  path: filePath.describe('Visible file path relative to the vault root'),
});

function quoteWord(value: string): string {
  // Quoted segments also round-trip through incur's registration parser.
  return value
    .split("'")
    .map((part) => `'${part}'`)
    .join(`"'"`);
}

async function checked<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof CliError)
      throw new Errors.IncurError({
        code: error.serverCode ?? error.code,
        message: error.message,
        exitCode: exitCodes[error.code],
        retryable: false,
      });
    throw new Errors.IncurError({
      code: 'CONNECTION',
      message:
        'Cannot access the private desktop connection. Check its location and permissions.',
      exitCode: 3,
      retryable: false,
    });
  }
}

type ConnectionSelection = Pick<
  z.output<typeof globals>,
  'connection' | 'connectionFile'
>;

export function createCli(
  signal?: AbortSignal,
  binding?: ConnectionSelection,
  selection?: ConnectionSelection,
  runtime?: { version: string; command: string },
) {
  // A directory plugin may split this factory across modules. Its entry owns
  // the version and launch command instead of resolving files beside a chunk.
  const version =
    runtime?.version ??
    (
      JSON.parse(
        readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
      ) as { version: string }
    ).version;
  const executable =
    runtime?.command ??
    `${quoteWord(process.execPath)} ${quoteWord(fileURLToPath(new URL('./main.js', import.meta.url)))}`;
  const selected = selection ?? binding;
  const command = selected?.connectionFile
    ? `${executable} --connection-file ${quoteWord(selected.connectionFile)}`
    : selected?.connection && selected.connection !== 'default'
      ? `${executable} --connection ${quoteWord(selected.connection)}`
      : executable;
  const options = (values: z.output<typeof globals>) => {
    if (
      binding &&
      (values.connection !== binding.connection ||
        values.connectionFile !== binding.connectionFile)
    )
      throw new CliError(
        'USAGE',
        'This MCP server is bound to its configured desktop connection; tool calls cannot switch connections.',
      );
    return { ...values, signal };
  };
  const jobs = Cli.create('jobs', {
    description:
      "Submit, inspect, wait for and cancel this connection's native vault jobs",
    globals,
  })
    .command('start', {
      description:
        'Submit a native vault-agent task. The same request key and task resolve to one retained job.',
      args: z.object({
        vault: z
          .string()
          .min(1)
          .max(256)
          .describe('Granted vault ID or exact name'),
        task: z
          .string()
          .min(1)
          .max(30000)
          .describe('Task for the native vault agent'),
      }),
      options: z.object({
        requestKey: z
          .string()
          .min(1)
          .max(160)
          .describe(
            'Stable unique key for this intent; retain it after a lost response',
          ),
      }),
      output: jobReply,
      destructive: true,
      mcp: {
        name: 'irori_jobs_start',
        title: 'Start a vault-agent task',
        annotations: {
          readOnlyHint: false,
          destructiveHint: true,
          idempotentHint: true,
          openWorldHint: true,
        },
      },
      run: (c) =>
        checked(() =>
          startJob(
            options(c.globals),
            c.args.vault,
            c.args.task,
            c.options.requestKey,
          ),
        ),
    })
    .command('get', {
      description:
        'Read the state and retained result of a job owned by this connection',
      args: jobArgs,
      output: jobReply,
      mcp: {
        name: 'irori_jobs_get',
        title: 'Read a vault-agent task',
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      run: (c) => checked(() => getJob(options(c.globals), c.args.id)),
    })
    .command('cancel', {
      description:
        "Request cancellation of this connection's job; completion of cancellation is asynchronous",
      args: jobArgs,
      output: jobReply,
      destructive: true,
      mcp: {
        name: 'irori_jobs_cancel',
        title: 'Cancel a vault-agent task',
        annotations: {
          readOnlyHint: false,
          destructiveHint: true,
          idempotentHint: true,
          openWorldHint: false,
        },
      },
      run: (c) => checked(() => cancelJob(options(c.globals), c.args.id)),
    })
    .command('wait', {
      description:
        'Wait for an owned job to finish or require human attention in irori',
      args: jobArgs,
      options: z.object({
        interval: z
          .number()
          .min(0.05)
          .max(60)
          .default(1)
          .describe('Polling interval in seconds'),
      }),
      output: jobReply,
      mcp: {
        name: 'irori_jobs_wait',
        title: 'Wait for a vault-agent task',
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      run: (c) =>
        checked(() =>
          waitJob(options(c.globals), c.args.id, c.options.interval),
        ),
    });
  const vaults = Cli.create('vaults', {
    description:
      'Discover the granted vaults and their Knowledge/Contents layers',
    globals,
  }).command('list', {
    description:
      'List granted local vault IDs, names, layers and relative storage roots; Schema is implicit',
    output: vaultsReply,
    mcp: {
      name: 'irori_vaults_list',
      title: 'List granted vaults',
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    run: (c) => checked(() => listVaults(options(c.globals))),
  });
  const files = Cli.create('files', {
    description:
      'Browse saved vault files, search Knowledge and edit Markdown notes with version checks',
    globals,
  })
    .command('list', {
      description:
        'List visible entries in one granted vault directory; continue with nextOffset if present',
      args: z.object({
        vault: vaultArg,
        path: z
          .string()
          .max(2048)
          .optional()
          .describe('Relative directory path; omit for the vault root'),
      }),
      options: z.object({
        limit: z.number().int().min(1).max(200).default(100),
        offset: z.number().int().min(0).max(4000).default(0),
      }),
      output: entriesReply,
      mcp: {
        name: 'irori_files_list',
        title: 'Browse vault files',
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      run: (c) =>
        checked(() =>
          listFiles(
            options(c.globals),
            c.args.vault,
            c.args.path ?? '',
            c.options.limit,
            c.options.offset,
          ),
        ),
    })
    .command('read', {
      description:
        'Read saved UTF-8 text (up to 128 KiB) and its hash; never returns an unsaved editor draft',
      args: fileArgs,
      output: documentReply,
      mcp: {
        name: 'irori_files_read',
        title: 'Read a saved vault file',
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      run: (c) =>
        checked(() => readFile(options(c.globals), c.args.vault, c.args.path)),
    })
    .command('search', {
      description:
        'Search saved Knowledge text in one vault. Does not search Schema or Contents; containers without Knowledge return no hits',
      args: z.object({
        vault: vaultArg,
        query: z
          .string()
          .trim()
          .min(1)
          .max(200)
          .regex(/^[^\r\n\0]+$/),
      }),
      options: z.object({
        limit: z.number().int().min(1).max(200).default(50),
      }),
      output: searchReply,
      mcp: {
        name: 'irori_files_search',
        title: 'Search vault Knowledge',
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      run: (c) =>
        checked(() =>
          searchFiles(
            options(c.globals),
            c.args.vault,
            c.args.query,
            c.options.limit,
          ),
        ),
    })
    .command('write', {
      description:
        'Create or replace a Knowledge Markdown note (up to 128 KiB). Require --create or the exact --if-hash from files read; conflicting versions and unsaved drafts are preserved',
      args: fileArgs.extend({
        text: fileText.describe('Complete requested Markdown text to save'),
      }),
      options: z.object({
        ifHash: fileHash
          .optional()
          .describe('Exact saved hash from files read; required for updates'),
        create: z
          .boolean()
          .default(false)
          .describe('Create a new note exclusively; refuses an existing path'),
      }),
      output: documentReply,
      destructive: true,
      mcp: {
        name: 'irori_files_write',
        title: 'Save a Knowledge note',
        annotations: {
          readOnlyHint: false,
          destructiveHint: true,
          idempotentHint: false,
          openWorldHint: false,
        },
      },
      run: (c) =>
        checked(() =>
          writeFile(
            options(c.globals),
            c.args.vault,
            c.args.path,
            c.args.text,
            c.options.ifHash,
            c.options.create,
          ),
        ),
    });
  return Cli.create('irori-cli', {
    description:
      'Connect to multiple irori vaults: browse saved files, search Knowledge, edit notes and request native-agent work through a persistent desktop connection. Legacy bridge save/list/remove connections require an active irori agent run and are not a remote or always-on service.',
    hint: 'Legacy compatibility: bridge save [name], bridge list, bridge remove [name], and [--connection <run-name>] <irori command> [arguments...]. Use help to read the connected run bridge command help.',
    version,
    globals,
    update: false,
    mcp: {
      command: `${command} --mcp`,
      title: 'irori vaults and agents',
      tools: { discovery: 'direct' },
      instructions: personalAgentInstructions,
    },
    sync: {
      command,
      body: personalAgentInstructions,
    },
  })
    .command('info', {
      description:
        'Show only the workspace, vaults and capabilities granted to this desktop connection',
      output: infoReply,
      mcp: {
        name: 'irori_info',
        title: 'Inspect the irori connection',
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      run: (c) => checked(() => desktopInfo(options(c.globals))),
    })
    .command(vaults)
    .command(files)
    .command(jobs);
}

/** Root help/version keep the old JSON report envelope; typed commands use incur output. */
export async function serve(
  argv: string[],
  signal?: AbortSignal,
): Promise<void> {
  const selection: ConnectionSelection = { connection: 'default' };
  for (let index = 0; index < argv.length; index++) {
    const flag = argv[index]!;
    if (flag === '--') break;
    if (flag === '--connection')
      selection.connection = argv[++index] ?? 'default';
    else if (flag.startsWith('--connection='))
      selection.connection = flag.slice('--connection='.length);
    else if (flag === '--connection-file' || flag === '--connectionFile')
      selection.connectionFile = argv[++index];
    else if (flag.startsWith('--connection-file='))
      selection.connectionFile = flag.slice('--connection-file='.length);
    else if (flag.startsWith('--connectionFile='))
      selection.connectionFile = flag.slice('--connectionFile='.length);
  }
  const cli = createCli(
    signal,
    argv.includes('--mcp') ? selection : undefined,
    selection,
  );
  const helpOrVersion =
    argv.some((arg) => arg === '--help' || arg === '--version') &&
    !argv.some((arg) =>
      [
        'info',
        'vaults',
        'files',
        'jobs',
        'skills',
        'mcp',
        'completions',
      ].includes(arg),
    );
  if (helpOrVersion && argv.includes('--json')) {
    let report = '';
    let code = 0;
    await cli.serve(argv, {
      exit: (value) => {
        code = value;
        process.exitCode = value;
      },
      stdout: (text) => {
        report += text;
      },
    });
    process.stdout.write(
      code === 0
        ? JSON.stringify({ ok: true, report: report.trimEnd() }) + '\n'
        : report,
    );
  } else
    await cli.serve(argv, {
      exit: (code) => {
        process.exitCode = code;
      },
    });
}
