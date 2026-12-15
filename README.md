# irori-cli

Use [irori](https://github.com/DeL-TaiseiOzaki/irori)'s existing agent commands
from another local agent, shell or script. Commands go through the same host
operations, vault scope, confirmations and routine reviews as irori's own
agents. irori-cli does not implement a second set of vault operations.

This first version connects to an **active irori agent run**. Another local
tool can use a connection explicitly saved by that run. The connection expires
when the run ends, even if the desktop application stays open. A saved
connection does not start a run or keep one alive.

Always-on desktop control and access from a Personal agent while away from
the computer are the next design steps. There is no remote service, mobile
connector, automatic desktop discovery or MCP server in this version.

## Install

Requires Node.js `^24.15.0 || >=26.0.0`, matching irori's runtime baseline.
The GitHub Release package includes the compiled CLI and has no runtime npm
dependencies. Install the first release directly:

```sh
npm install --global https://github.com/DeL-TaiseiOzaki/irori-cli/releases/download/v0.1.0/irori-cli-0.1.0.tgz
irori-cli --version
irori-cli --help
```

The release also includes `SHA256SUMS` for checking a downloaded package.
There is no npm registry publication yet.

### From source

```sh
git clone https://github.com/DeL-TaiseiOzaki/irori-cli.git
cd irori-cli
npm ci
npm run build
npm link
irori-cli --help
```

The executable is named `irori-cli` so it can coexist with the `irori` command
that the desktop app places on its agents' PATH. Without `npm link`, use
`node dist/main.js` in place of `irori-cli`.

## Connect another local agent

In a shell tool **inside an active irori agent request**, where irori supplies
`IRORI_COMMAND`, run:

```sh
irori-cli bridge save desktop
```

This verifies the bridge with its read-only `help` command and stores its
capability in your private user state directory. In another shell or local
agent on the **same computer and user account**, while the request is still
running:

```sh
irori-cli --connection desktop list
irori-cli --connection desktop help
irori-cli --json --connection desktop routines
```

Only the commands the exporting run can use are available. A vault agent's
connection remains limited to its own vault. The irori agent's connection
keeps that request's workspace, handed vaults and attribution. Saving a
connection gives another local tool that run's existing capability; choose
the source run accordingly. Operations still appear as actions of that run.

The run often ends as soon as the source agent replies. Use this connection
for a deliberate overlap with another local tool; this version is not a
background desktop-control session. Once it ends, remove the expired entry
and save from a new run:

```sh
irori-cli bridge list
irori-cli bridge remove desktop
```

Removing a file only removes that local saved connection. It does not revoke
a token someone already copied; ending the source irori run does.

## Commands and automation

The CLI forwards the command and everything after it unchanged. `irori-cli
help` asks the connected desktop for its current command forms. Examples,
subject to the source run's scope:

```sh
irori-cli --connection desktop sessions
irori-cli --connection desktop move notes/draft.md notes/ready.md
irori-cli --connection desktop comment notes/ready.md 'Please review this.'
irori-cli --connection desktop --timeout 0 call Research 'Summarize the findings.'
printf '%s\n' 'Summarize the findings.' | irori-cli --connection desktop call Research
```

`call` starts a real vault-agent task and can consume the configured provider's
allowance. Run it only for work the person requested. A reviewed routine can
also execute programs or agents. The desktop keeps its existing approval
dialogs; an external agent cannot answer them through this CLI.

CLI options must precede the irori command:

| Option | Meaning |
| --- | --- |
| `--json` | One JSON result on stdout, including failure results |
| `--connection <name>` | Use this saved connection, even if `IRORI_COMMAND` is inherited |
| `--cwd <absolute path>` | Resolve relative paths from this folder on irori's computer |
| `--timeout <seconds>` | Wait up to this long for a reply; default 120, `0` unlimited |
| `--help` | Local CLI help, without connecting |
| `--version` | Local CLI version, without connecting |
| `--` | End CLI options and forward the remaining arguments |

With no explicit connection, an inherited `IRORI_COMMAND` takes precedence;
otherwise the saved connection named `default` is used. Named connections
use the exporting run's saved working folder, so invoking a command from
another folder does not silently change its meaning. `--cwd` overrides it.
An inherited bridge uses the caller's working folder, as irori's own command
does. The CLI does not support crossing operating systems or machines.

Successful JSON output wraps the desktop's **text report**:

```json
{"ok":true,"report":"The report returned by irori"}
```

Failures keep stdout machine readable when `--json` was supplied:

```json
{"ok":false,"error":{"code":"CONNECTION","message":"irori is not reachable. The run may have ended; a sent operation may have completed."}}
```

| Exit code | Meaning |
| --- | --- |
| 0 | Success |
| 1 | irori refused or could not perform the command (`COMMAND`) |
| 2 | Invalid CLI usage or local argument limit (`USAGE`) |
| 3 | Missing/expired connection, storage failure, transport failure or timeout (`CONNECTION`) |
| 4 | Invalid or oversized bridge reply (`PROTOCOL`) |
| 130 | Interrupted (`CANCELLED`) |

The CLI never retries automatically. A timeout, interruption or lost response
can follow an operation that already completed. Check the desktop before
retrying a mutation. Disconnecting cancels a hand-off where irori supports it;
it does not roll back filesystem operations.

## Connection storage

The default directory is `$XDG_STATE_HOME/irori-cli`, or
`~/.local/state/irori-cli` on Unix; on Windows it is
`%LOCALAPPDATA%\irori-cli`. `IRORI_CLI_CONFIG_DIR` overrides it. A fresh Unix
directory uses mode `0700`; connection files use `0600`. The CLI rejects Unix
storage that is shared with other users, directory symlinks and symlinked
connection files. Windows relies on the current user's profile ACLs; Unix
mode checks do not establish Windows ACL protection.

Keep the storage directory beneath trusted user-profile directories. Leaf
permission checks do not protect a path whose ancestors another OS user can
rename or replace. The override is for a private local state location, not
a shared multi-user directory.

Connection files contain a token and local folder path. Do not put them in
a vault, Git repository, sync folder, prompt, issue or log. `bridge list`
prints names only. There is no option to print the token. Only the current
loopback protocol is accepted; redirects and arbitrary network destinations
are not followed.

## Development

```sh
npm ci
npm run build
npm test
```

Tests start disposable loopback servers and create fixtures under
`contents/work/tests/`, or the directory given by `IRORI_CLI_TEST_ROOT`.
There are no model calls or writes to user vaults. CI checks Linux, macOS and
Windows.

For compatibility with the actual bridge source in a sibling irori checkout:

```sh
IRORI_SOURCE=/path/to/irori npm run test:irori
```

That checkout needs its development dependencies, including `tsx`. The test
imports irori's real `iroriBridge`, runs this CLI as a subprocess and supplies
a disposable command handler. It checks the real transport, not Electron's
UI, host mutations, provider permissions or real model execution.

See [the architecture and next steps](docs/ARCHITECTURE.md).
For the proposed Claude/ChatGPT Desktop and Duet/Dots setup, see
[the integration flows](docs/INTEGRATIONS.md). These flows describe the next
session/job service and adapters; the published CLI still has the active-run
connection scope described above.
Maintainers publish packages using [the distribution procedure](docs/DISTRIBUTION.md).
