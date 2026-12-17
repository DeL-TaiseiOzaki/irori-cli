# irori Vaults

Use irori as one connection to the person's separate second-brain vaults.
Discover their layers, read saved material, search Knowledge and save an
agreed Markdown note with a version check. Native vault-agent work is an
independent option. irori keeps each vault's identity and storage boundary.

## Install from the irori marketplace

In Claude, open **Customize → Plugins → Add → Add marketplace**. Select
**Add from a repository**, enter `DeL-TaiseiOzaki/irori-cli` and choose
`irori` in **irori-tools**. Use a Cowork session running on the same computer
as irori, or use Claude Code. Ordinary chat can load the skill but does not
start the local vault tools.

In Claude Code you can also install from the repository in one step:

```text
/plugin install irori --marketplace DeL-TaiseiOzaki/irori-cli
```

The marketplace is a source you add yourself. This plugin is not listed in
Anthropic's default directory. Your organization's settings may restrict
marketplaces or local servers. See [Use plugins in Claude](https://support.claude.com/en/articles/13837440-use-plugins-in-claude).

## Requirements and setup

Use irori 0.3.56 preview 1 or later and a compatible Node executable on the
local MCP host's `PATH`: `^24.15.0 || >=26.0.0`. Node 25 is outside this range.
The plugin supplies its JavaScript runtime; it does not download packages on
startup or include Node itself. Keep irori running on the same computer and
in the same filesystem/network environment as the local MCP process.

1. In irori open **Settings → Agents → External tools → Create connection**.
2. Use the exact connection ID **`irori-claude`**. Select its workspace and
   explicit local vaults. Metadata-only is the default; choose saved-file read
   access or read/write access when wanted. Allow native-agent jobs separately.
3. Enable this plugin in a supported local Claude surface. Its MCP process
   resolves the existing named connection and remains bound to it. There is
   no connection-file picker, token field, automatic grant or credential scan.
4. Run `/irori:vaults`, or ask Claude to inspect the granted irori vaults. Start
   with a disposable vault and read a note before trying an authorized write.

For a custom irori profile, explicitly configure `IRORI_CLI_CONFIG_DIR` in the
local MCP host's environment to the private directory containing that
profile's `irori-claude.json`. GUI applications may have a different environment
from a terminal. Keep the descriptor in private device storage; the plugin
directory is not its storage location.

## Supported surfaces

The local MCP server is for **Claude Code** and **Cowork sessions that run on
the person's computer** and can reach the same irori connection. Ordinary
cloud chat does not start a plugin's command-based local server. Installing
or syncing this plugin does not itself connect a cloud computer, Duet or a
phone to irori. Those routes need separate connection and real-client checks.
See [Claude's platform support](https://claude.com/docs/plugins/platform-support).

A plugin installed on your Claude account also syncs into cloud sessions,
such as Claude Code on the web. There the server starts on the cloud
computer, which has neither irori nor your connection, so its tools fail.
To reach irori from a phone or browser, run a Claude Code session on the
irori computer and connect to it with [Remote Control](https://code.claude.com/docs/en/remote-control).
That session runs locally, so this plugin's server can reach irori. The
computer must stay awake with irori and Claude Code running.

The server exposes ten typed tools: `irori_info`, `irori_vaults_list`,
`irori_files_list`, `irori_files_read`, `irori_files_search`,
`irori_files_write`, `irori_jobs_start`, `irori_jobs_get`, `irori_jobs_wait`
and `irori_jobs_cancel`. File and job grants are checked independently.

Browsing and reads cover saved visible text in selected local vaults,
including visible Schema and verified connected Contents. Search covers saved
Knowledge only. Direct create/update covers Markdown in Knowledge only,
with exclusive creation or an observed hash; conflicting versions and
divergent editor drafts are preserved. The text interface excludes hidden
paths, binary/viewer formats and text over 128 KiB in UTF-8. SSH vaults are
outside this grant.

## Example requests

These names and notes are synthetic; choose explicitly granted disposable
vaults when verifying the plugin.

- “Show my granted irori vaults and identify which have a Knowledge layer.”
- “In the Research lab vault, find the decision about the launch date. Cite
  the vault and saved note path.”
- “Save this agreed conclusion in the Project lab vault's Knowledge inbox:
  the trial launch is June 12. Read the existing note first if it exists.”

## Troubleshooting

- **Server cannot start:** check that the local Claude process can run the
  compatible `node` on its own `PATH`, and that the plugin's complete `server`
  folder is present. A terminal's environment alone does not establish this.
- **Connection missing or offline:** start irori and create the exact ID
  `irori-claude` in the same profile the local process reads. Use the explicit
  environment setting above for a custom profile.
- **Tools fail in a cloud session:** the server is running on the cloud
  computer, not the one with irori. Creating a connection does not help
  there. Use a session on the irori computer, locally or through Remote
  Control.
- **Metadata works but files or jobs are refused:** inspect the connection's
  separate file/job grants in irori. To change a grant, revoke and recreate
  it; installing a plugin does not expand it.
- **Update conflict or `hasDraft`:** read the saved version again and reconcile
  the requested edit. Ask the person to save or discard an editor draft in
  irori when necessary; do not blindly retry with a different hash.
- **Job needs a response:** open its conversation in irori for the native
  permission/question. A stopped MCP call does not cancel the accepted job.

## Privacy Policy

This plugin runs locally and has no telemetry service or remote HTTP service
of its own. It reads the named private irori descriptor to authenticate only
to irori's loopback endpoint. Credentials stay in private device storage and
are not supplied as tool parameters or returned to Claude.

The manifest declares `127.0.0.1` as its network host. This describes the
plugin's intended connection; the declaration does not enforce a network
sandbox or grant access to another computer.

The plugin sends the requested task, query, path or edited text to irori and
returns the authorized tool result to Claude. Returned material can include
vault names, saved file text, search excerpts or a native-job result. Claude's
handling of those inputs/results follows the person's Claude account and
settings. Unsaved editor draft text is not returned by the file tools.

The plugin adds no separate vault-content store or retention period. Saved
files and local job/conversation records remain under irori's storage and
retention behavior. If the person enables native-agent jobs, irori runs the
selected installed CLI with its account and permissions. Requested work can
send task/material to that provider, use its connected services and consume
its allowance. Read/write file grants do not sandbox a native CLI's OS access.

Revoke the connection in irori to invalidate its credential. Removing or
disabling the plugin alone does not revoke an irori grant or cancel an
accepted native job. The plugin does not collect unrelated Claude chat
history or memory. A public privacy-policy URL, verified publisher/support
contact and portal review remain publication work; this README does not
claim that those checks have passed.

## Support and license

Report setup problems at the
[irori-cli issue tracker](https://github.com/DeL-TaiseiOzaki/irori-cli/issues).
Include the operating system, versions and a redacted error message. Keep
connection descriptors, tokens and personal vault text out of public reports.

The plugin is provided under the [MIT license](LICENSE).

The committed JavaScript runtime is generated from the locked source. Its
`server/runtime/BUILD.json` records source hashes after canonical UTF-8/LF
normalization, so Git checkout line endings do not change those hashes.
