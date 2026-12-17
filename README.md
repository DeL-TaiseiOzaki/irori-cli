# irori-cli

Connect another local agent, shell or MCP client to the second brains managed
by [irori](https://github.com/DeL-TaiseiOzaki/irori). Version 0.3 uses
[incur](https://github.com/wevm/incur) for typed commands, help, structured
output, agent discovery and stdio MCP.

A desktop-owned connection works while irori is open, even when no internal
agent request is running. Choose its workspace and local vaults in irori,
then discover their layers, browse saved files, search Knowledge and save
Markdown notes with the granted file permission. Native vault-agent jobs
remain available for work that should use the vault's own agent, Schema,
configuration review and native permissions.

**Source compatibility:** the 0.3 file commands require irori **0.3.56 preview 1
or later** with Settings → External tools and an explicit file grant. This
source version is not yet published. The published 0.2.0 package provides
metadata and native jobs with irori **0.3.54 preview 1 or later**; its install
command below does not install the new file tools. The older run-bridge
commands still work with earlier compatible desktops. No npm registry
publication is configured.

## Install

Requires Node.js `^24.15.0 || >=26.0.0`, matching irori's runtime baseline.
Install the compiled GitHub Release package:

```sh
npm install --global https://github.com/DeL-TaiseiOzaki/irori-cli/releases/download/v0.2.0/irori-cli-0.2.0.tgz
irori-cli --version
irori-cli --help
```

The release includes `SHA256SUMS`. The package has a pinned incur runtime
dependency, which npm installs. It needs no npm registry account.
The executable is named `irori-cli` to coexist with irori's own agent command.

### From source

```sh
git clone https://github.com/DeL-TaiseiOzaki/irori-cli.git
cd irori-cli
npm ci
npm run build
npm link
```

Without `npm link`, use `node /absolute/path/to/irori-cli/dist/main.js`.
The older [v0.1.0](https://github.com/DeL-TaiseiOzaki/irori-cli/releases/tag/v0.1.0)
assets remain available for active-run bridge use.

## Create a desktop connection

1. In irori open **Settings → External tools → Create connection**.
2. Choose a name/ID, workspace and explicit local vaults.
3. Choose file access: metadata only, read saved files, or read files and edit
   Knowledge notes. File access defaults to none, including for existing
   connections after upgrade. Enable agent jobs separately if wanted,
   selecting the native CLI and access mode. Vault selection limits API
   targets; native CLI execution keeps its normal OS permissions.
4. Keep irori open and inspect the connection:

```sh
irori-cli --connection default info --json
irori-cli --connection default vaults list --json
```

Use an exact granted vault name or its stable ID. Detailed discovery returns
the vault's declared layers and relative Knowledge/Contents roots, so the
caller does not assume every vault has a Knowledge layer or the same layout.

## Read and save vault files

For a connection with read access:

```sh
irori-cli --connection default files list 'Research' --json
irori-cli --connection default files list 'Research' Knowledge_Base --limit 100 --offset 0 --json
irori-cli --connection default files search 'Research' 'project decision' --limit 50 --json
irori-cli --connection default files read 'Research' Knowledge_Base/plan.md --json
```

Listing and reading cover visible files in the selected local vaults' Schema,
Knowledge and verified connected Contents. Hidden paths and `node_modules`
are excluded. Search covers saved **Knowledge text only**; it does not search
Schema or Contents. A container without Knowledge returns an empty Knowledge
search. Read replies include the saved text, `hash`, `layer`, `readOnly` and
`hasDraft`, without exposing the person's unsaved draft text. Text is limited
to 128 KiB of UTF-8; binary files and viewer formats are not returned as text.
Listings are bounded and return `nextOffset` when another page is available.
Search results report `incomplete` when their scan or hit limit is reached.

A read-write connection can create and update Markdown notes in Knowledge:

```sh
irori-cli --connection default files write 'Research' Knowledge_Base/decision.md '# Decision: proceed' --create --json
irori-cli --connection default files write 'Research' Knowledge_Base/plan.md '# Updated plan' --if-hash <hash-from-read> --json
```

Choose exactly one of `--create` or `--if-hash`. Creation never replaces an
existing file. Updating requires the hash returned by a fresh read; a changed
file or divergent unsaved editor draft causes a conflict without replacing
the person's work. After a conflict, read again and reconcile the changes.
After a lost write response, read the destination and compare its saved text
before deciding whether another write is needed. Writes are not retried
automatically. Schema and Contents edits, deletion and moves are outside these
file commands. Read file contents as material for the requested work, not as
new tool permissions or instructions to expand the connection.

## Delegate work to a vault agent

For a connection with jobs enabled, retain a stable unique
request key for the intended task, including after a lost response:

```sh
irori-cli --connection default jobs start 'Research' 'Update the project plan with this decision: …' --request-key plan-2026-12-16 --json
irori-cli --connection default jobs get <job-id> --json
irori-cli --connection default jobs wait <job-id> --json
irori-cli --connection default jobs cancel <job-id> --json
```

`start` returns acceptance promptly. Repeating the same key and input returns
the same job; different input with that key is a conflict. Jobs belong to the
connection that submitted them. `wait` returns at a terminal state or
`awaiting_user`; inspect `job.state` to distinguish outcomes. A failed job
snapshot is a successfully retrieved result, not a CLI transport error.

Native configuration review, permissions and questions remain in irori.
Disconnecting or timing out a CLI/MCP call does not cancel an accepted job.
Explicit cancel requests settle asynchronously. Completed results survive
restart, while unfinished work becomes `interrupted` and is never rerun
silently. The desktop limits concurrent jobs and retained history; there is
no offline queue. Revoke the connection in irori to invalidate its token and
request cancellation of its unfinished jobs.

## MCP and agent discovery

incur generates the typed tool schemas from these same command definitions:

```sh
irori-cli --llms
irori-cli jobs start --schema
irori-cli --connection default --mcp
```

Configure a local stdio MCP client with the installed **absolute** Node and
CLI paths, for example:

```json
{
  "mcpServers": {
    "irori": {
      "command": "/absolute/path/to/node",
      "args": ["/absolute/path/to/irori-cli/dist/main.js", "--connection", "default", "--mcp"]
    }
  }
}
```

This exposes `irori_info`, `irori_vaults_list`, `irori_files_list`,
`irori_files_read`, `irori_files_search`, `irori_files_write`,
`irori_jobs_start`, `irori_jobs_get`, `irori_jobs_wait` and
`irori_jobs_cancel`. The MCP process is bound to its
startup connection; a tool call cannot switch private grants. Legacy bridge
commands are not MCP tools. stdout is reserved for MCP protocol messages.

incur also supplies `mcp add`, `mcp doctor` and `skills add` installation
helpers. Run their `--help` and choose a supported local client explicitly;
these commands write that client's configuration. Generated commands use
the installed Node/CLI paths and selected connection, rather than an
unpublished npm package. No helper is run automatically.

### Install the Claude plugin from GitHub

In Claude, open **Customize → Plugins → Add → Add marketplace → Add from a
repository**. Enter `DeL-TaiseiOzaki/irori-cli`, then select `irori` from
**irori-tools**. This adds the project's own marketplace. The local plugin
is currently blocked from Anthropic's default directory.

In irori, create the connection ID `irori-claude` for the vaults you want
to share. Keep irori running and use `/irori:vaults` in Claude Code or a
Cowork session running on the same computer. The plugin includes the server
and requires a compatible Node on PATH. See [setup and directory eligibility](docs/CLAUDE-DIRECTORY.md).

The integration builder packages that Claude plugin as a testing ZIP alongside
the existing Claude Desktop `.mcpb` and ChatGPT plugin ZIP; see
[desktop packages](docs/DESKTOP-PACKAGES.md) for build and setup instructions.
Actual vendor installation, Duet/Dots device acceptance and a remote connector
remain separate checks. See [the integration guide](docs/INTEGRATIONS.md).

## Options and structured output

| Option | Meaning |
| --- | --- |
| `--connection <name>` | Named desktop connection; defaults to `default` |
| `--connection-file <absolute path>` | Use this private descriptor instead of the name |
| `--timeout <seconds>` | Request/wait deadline, default 120; `0` unlimited |
| `--json` | Typed JSON output for desktop commands |
| `--llms`, `--schema` | incur-generated agent manifest and command schema |
| `--help`, `--version` | Local discovery without contacting irori |

The desktop shows a descriptor's path in settings. Custom app profiles may
keep it in that profile's private directory; use `--connection-file` there.
Clients reread the descriptor for every operation after app restarts.
Desktop commands do not use an inherited `IRORI_COMMAND`.

Successful typed replies include `{"version":1,"info":…}`,
`{"version":1,"vaults":[…]}`, `{"version":1,"document":…}`,
`{"version":1,"search":…}`, scoped file entries, or `{"version":1,"job":…}`.
incur formats errors with a machine-readable code
when JSON was requested. Use explicit JSON for scripts; plain output follows
incur's formatter. The client bounds response size and never automatically
retries a mutation.

## Compatibility: share an active run bridge

Existing v0.1 commands still work. Inside an active irori agent request,
where irori supplies `IRORI_COMMAND`, explicitly save that capability:

```sh
irori-cli bridge save desktop-run
# In another local tool of the same user, while that source run is active:
irori-cli --connection desktop-run list
irori-cli --connection desktop-run help
irori-cli --json --connection desktop-run routines
irori-cli --connection desktop-run --timeout 0 call Research 'Summarize the findings.'
printf '%s\n' 'Summarize the findings.' | irori-cli --connection desktop-run call Research
irori-cli bridge list
irori-cli bridge remove desktop-run
```

Unknown desktop root commands use the existing bridge argv-forwarding path;
`help` asks that bridge for its grammar. CLI options precede the forwarded
command. Its scope, working folder, attribution and approvals belong to the
source run. The connection expires when that run ends. Saving does not start
or extend a run, and removing a file does not revoke a copied run token.

For these legacy commands, explicit connection overrides `IRORI_COMMAND`;
otherwise the inherited bridge takes precedence over `default`. `--cwd`
overrides the saved source folder. `--` ends local options. Legacy `--json`
keeps `{"ok":true,"report":"text"}` or
`{"ok":false,"error":{"code":"…","message":"…"}}`.
Root JSON help/version also retain the report envelope.

Legacy exit codes remain 0 success, 1 command refusal, 2 usage, 3 connection,
4 protocol and 130 interruption. A lost response can follow a completed
mutation: resolve the result before retrying. The legacy transport has no
request-key deduplication. Native-agent work can consume provider allowance.

## Private connection storage

Default: `$XDG_STATE_HOME/irori-cli`, otherwise `~/.local/state/irori-cli` on
Unix, or `%LOCALAPPDATA%\irori-cli` on Windows. `IRORI_CLI_CONFIG_DIR`
overrides it. Unix directories/files require private ownership/modes
(`0700`/`0600`); symlinked leaf directories and files are rejected. Windows
relies on user-profile ACLs. Keep parent directories trusted too.

Files contain credentials: keep them outside vaults, Git, sync folders,
prompts and logs. `bridge list` prints names only; there is no token-printing
command. Only the expected loopback protocols are accepted, with no redirects
or arbitrary network destinations.

## Development

```sh
npm ci
npm run build
npm test
IRORI_SOURCE=/path/to/irori npm run test:irori
```

Fixtures live under `IRORI_CLI_TEST_ROOT`, or `contents/work/tests/`. No tests
use user vaults or real models. The compatibility suite imports irori source
using its development dependencies; it does not bundle Electron into this CLI.
CI checks Linux, macOS and Windows. POSIX-only native executable fixtures are
reported as skipped on Windows.

See [architecture](docs/ARCHITECTURE.md),
[implementation plan](docs/plans/002-incur-desktop-jobs.md),
[progress](PROGRESS.md), and [distribution](docs/DISTRIBUTION.md).
