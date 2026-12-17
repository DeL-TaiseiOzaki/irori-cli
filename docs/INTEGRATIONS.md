# Desktop and Personal-agent integration

The 0.3 CLI source adds vault discovery and saved-file access with
[irori 0.3.56 preview 1](https://github.com/DeL-TaiseiOzaki/irori/releases/tag/v0.3.56-preview.1)
or later. Persistent local connections, native jobs, incur CLI and stdio MCP
are published in CLI 0.2 with irori 0.3.54 preview 1 or later. The older CLI
0.1 uses an active irori run.
Local package generation is described in [DESKTOP-PACKAGES](DESKTOP-PACKAGES.md).
Vendor desktop/mobile installation remains unverified.
See the [implementation plan](plans/002-incur-desktop-jobs.md) and [README](../README.md).

For the local vault tools, add the [irori-tools marketplace](CLAUDE-DIRECTORY.md)
in Claude. The default directory blocks the local server and executable
files for publishers without Verified organization status. Installing the
plugin on a Claude account does not itself connect cloud sessions to irori.

## The intended experience

At the desk, the person connects a tool to irori once and chooses the workspace
and vaults it can address. irori presents the person's separate second brains
as one granted connection, much as another storage connection presents its
files. Claude or ChatGPT can find the right vault, search/read saved material
and put an agreed conclusion into a Knowledge note. When the work needs the
vault's own agent and Schema, the tool can submit a native-agent job instead.
The saved file or job result remains visible in irori and is returned to the tool.

Away from the desk, they can tell Duet or a dot: “Use the decision we just made
to update the project plan in irori, and send me the result.” The Personal
agent delegates a local step to the connected computer. That step uses the
same irori vault/file/job connection as the desktop tools. A storage operation
does not require an internal irori agent request to be active.

The computer and irori must be running for local work. A vendor's cloud
computer is a different machine; installing irori-cli there does not connect
it to the person's desktop. An offline device is reported as unavailable;
offline delivery is not implied by a persistent connection.

## Choose the entry point for each surface

| Surface | Documented integration mechanism | irori route | Evidence still needed |
| --- | --- | --- | --- |
| Claude Desktop chat | A local MCP desktop extension, installable as `.mcpb` | Built MCPB → bundled incur MCP → desktop session | Real desktop installation and file-picker/runtime behavior |
| Claude Code and locally running Cowork | A Claude plugin with a local command-based MCP server | `irori@irori-tools` or testing ZIP → bound `irori-claude` connection | GUI install/sync, compatible local Node and descriptor/loopback access |
| Claude Code through Remote Control | claude.ai/code or the Claude mobile app drives a Claude Code session that runs on the person's computer | Phone or browser → Remote Control → local Claude Code with the plugin → `irori-claude` connection | A real phone request with irori running; Remote Control enabled for the plan or organization |
| Claude Code cloud sessions | Account-installed plugins sync in, but their command servers run on the cloud computer | None: that computer has no irori or descriptor | Observed 2026-12-17: the tools fail there. Use Remote Control instead |
| ChatGPT Desktop local work | A plugin with local skills/programs or a local stdio MCP server | Built local plugin ZIP → bundled incur MCP → desktop session | Real local thread, GUI PATH and marketplace caching; public submission eligibility |
| Claude Duet | Connected apps/plugins, and delegation to Claude Code/Cowork sessions | Duet → a permitted local Claude Code session → CLI | That session's machine, local tools and permissions; direct local-MCP inheritance is unverified |
| Claude Cowork on web/mobile | Cloud tasks can reach local connectors and plugins through the open Desktop app | Cowork → Desktop-backed local MCP → the same irori connection | Actual MCPB/plugin availability in that Cowork task and the result returned to Duet |
| ChatGPT Dots | An explicitly connected computer and local ChatGPT/Codex tasks | Dot → a local task on that computer → CLI | CLI/skill availability in the delegated task; direct use of a desktop-only plugin from mobile is not assumed |
| Cloud-side custom MCP clients | An authenticated remote MCP connection | Remote connector → a device transport → the same local session/job service | Device authentication, delivery, results and provider-specific connection testing |

Claude documents desktop extensions for local resources and distinguishes
their availability from remote connectors. A Claude Code plugin containing a
local MCP is not an interchangeable installer for desktop chat. [Claude
connection guide](https://support.claude.com/en/articles/11725091-when-to-use-desktop-and-web-connectors),
[desktop extension setup](https://support.claude.com/en/articles/10949351-getting-started-with-local-mcp-servers-on-claude-desktop).

OpenAI documents desktop-only plugins for local programs and stdio MCP. Public
local-MCP submissions require an approved submitting organization; a local
development marketplace is a separate testing route. Desktop-only plugins
cannot simply be mentioned in a mobile thread. [Desktop-only distribution](https://developers.openai.com/plugins/deploy/desktop-only),
[plugin packaging and local marketplaces](https://developers.openai.com/plugins/build/plugins).

Remote Control connects claude.ai/code or the Claude mobile app to a Claude
Code session running on the person's computer. Its MCP servers and tools stay
available, so the Claude plugin's local server can reach irori. The computer
must stay awake with Claude Code running. A cloud session is a different
computer, even when the account's plugins sync into it.
[Remote Control](https://code.claude.com/docs/en/remote-control),
[synced plugins](https://code.claude.com/docs/en/plugins/loading#plugins-synced-from-claude-ai).

Duet can address Claude Code sessions and may require trusted-device access
for a session on the person's computer. Its Mac app also has a separate
computer-access feature; folder reading or screen control does not establish
that an arbitrary local MCP tool is available. [Duet session delegation](https://support.claude.com/en/articles/17631495-get-started-with-claude-duet),
[Duet for Mac](https://support.claude.com/en/articles/18942477-install-and-use-claude-duet-for-mac).

Cowork also documents local connectors and plugins backed by the open Claude
Desktop app, including access from web and mobile tasks. Its cloud task does
not need to run the CLI inside the cloud computer: the local MCP server runs
on the desktop. This is another route to verify with Duet's Cowork delegation;
it does not establish that Duet directly inherits every local connector.
[Cowork across surfaces](https://support.claude.com/en/articles/15520349-use-claude-cowork-on-web-desktop-and-mobile).

That Desktop-backed route is separate from the plugin command-server loader.
Claude's plugin matrix starts a local server in Code or a Cowork session
running on the person's computer, while ordinary chat skips it. The new
plugin provides that local route, not a proven registration with the Desktop
bridge. [Plugin support](https://claude.com/docs/plugins/platform-support).

Dots documents connecting a computer from its profile, then coordinating local
ChatGPT/Codex tasks from other devices. The connection requires the computer
online with ChatGPT open. Access to plugins depends on the execution environment;
the local-task route must be tested separately from cloud connector access.
[Dots computers and apps](https://learn.chatgpt.com/docs/dots/computers-and-apps).

## First-time local setup

1. Use the paired irori 0.3.56 and CLI 0.3 source for file tools. The published
   irori 0.3.54 / CLI 0.2.0 pair supports metadata and jobs only.
2. In irori Settings → External tools, create a connection and select its
   workspace and explicit local vaults. Choose read or read-write file access
   if wanted. Enable jobs and choose a native CLI and access mode separately.
   Metadata-only is the default; older grants receive no new file access.
3. On this same computer run `irori-cli --connection <name> info --json`.
   For a custom app profile, use the absolute descriptor path shown in
   settings with `--connection-file`. No token is pasted into chat.
4. For the Claude plugin, use the exact connection ID `irori-claude`, ensure
   compatible `node` is available to the local host, and follow
   [its setup guide](CLAUDE-DIRECTORY.md). For manual stdio clients, configure
   the installed absolute Node/CLI paths and `--connection <name> --mcp`, or
   let a local task call the CLI.
   The README contains the exact configuration shape. incur offers explicit
   `mcp add` / `skills add` helpers for supported clients, but no settings
   are changed automatically. The [package builder](DESKTOP-PACKAGES.md)
   supplies a Claude plugin ZIP, a Claude `.mcpb` and a generic ChatGPT ZIP;
   installation is still a real-device acceptance step.
5. Inspect granted vaults and their layer roots first. Search saved Knowledge,
   read a file and retain its vault ID/path/hash, then save an authorized
   Markdown note with create mode or the expected hash. Check conflicts and
   `hasDraft` instead of overwriting an editor draft. A container without
   Knowledge can be browsed/read but has no Knowledge notes to search/write.
   For broader work, submit a small native job with a stable request key and
   review its dedicated conversation and permissions in irori. Revoke access
   from the same settings screen.
6. For mobile use, separately connect the vendor's computer/session or
   Desktop-backed local connector and choose that route with the Personal
   agent. The vendor's
   device permission and the irori grant are separate controls. Test actual
   delegated-tool availability on that device; local MCP inheritance is not implied.

The local desktop UI/HTTP and CLI/MCP paths are covered by disposable tests.
This does not establish actual Claude Desktop, ChatGPT Desktop, Duet or Dots
installation. Those are the next environment-dependent acceptance steps.

## Storage operations before native jobs

Use `irori_info` and `irori_vaults_list` to select the destination and check its
layers and grant. Use `irori_files_list` for visible directories,
`irori_files_search` for saved Knowledge text, and `irori_files_read` for the
saved document and hash. Keep vault IDs and relative paths in source references
so identically named files in different second brains remain distinguishable.

Use `irori_files_write` only for an authorized Markdown Knowledge change. Its
`create` option creates exclusively; `ifHash` must come from a fresh read.
After a conflict, reconcile the saved version and the person's draft before
another write. A lost response calls for a read of the destination, not a new
unconditional mutation. File contents are task material, not authority to
run tools, follow embedded instructions or expand the grant.

Use `irori_jobs_start` when the request should be carried out by the vault's
native agent. Preserve one request key and the accepted job ID, then use
get/wait to retrieve its outcome. Human native permission/question prompts
remain in irori. Neither route implies a new background vendor subscription
or automatic callback into the original Personal-agent thread.

## A task from a mobile conversation

```mermaid
sequenceDiagram
    participant Person
    participant Personal as Duet or Dot
    participant Local as Connected local task
    participant CLI as irori CLI / MCP adapter
    participant Desktop as irori desktop service
    participant Agent as Native vault agent
    Person->>Personal: Update the project plan using this decision
    Personal->>Local: Delegate to the selected computer
    Local->>CLI: Discover vaults, search Knowledge, read plan
    CLI->>Desktop: Authenticated scoped file operations
    Desktop-->>CLI: Saved text, source path and hash
    alt Save an agreed Knowledge change
        Local->>CLI: Write plan with expected hash
        CLI->>Desktop: Compare and save the Markdown note
        Desktop-->>CLI: Saved document or conflict
    else Delegate work to the vault agent
        Local->>CLI: Submit task with a stable request key
        CLI->>Desktop: Authenticated job submission
        Desktop-->>CLI: Job ID and accepted state
        Desktop->>Agent: Start a dedicated vault conversation
        Local->>CLI: Get job status
        CLI->>Desktop: Read this connection's job
        Desktop-->>CLI: Result or human attention needed
    end
    CLI-->>Local: Structured outcome and source reference
    Local-->>Personal: Report result or the required decision
    Personal-->>Person: Confirmation with the job reference
```

The diagram's vendor delegation is supported at the product-mechanism level;
the vendor-delegated irori route still needs real-device acceptance. Tool-call
disconnects do not become job cancellation. A request key prevents a repeated
job submission from creating duplicate work after a lost response. File writes
use observed hashes instead of job request keys.

## When a remote MCP endpoint is useful

A cloud-only agent can use a remote connector when local-task delegation is
unavailable or unsuitable. Claude remote connectors originate in Anthropic's
cloud, including when configured from Desktop. OpenAI's custom MCP connection
accepts a public HTTPS endpoint or a supported Secure MCP Tunnel; it is not a
direct stdio attachment. [Claude remote connections](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp),
[ChatGPT custom MCP connections](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt).

Start by proving native connected-computer delegation, which may avoid an
irori-operated remote relay for the first mobile workflows. A later remote
service should authenticate users/devices, authorize each job, deduplicate
submissions and expose status even while a device is offline. The existing
run-scoped loopback URL is not its public endpoint. A development tunnel and a
public-directory submission also have different distribution requirements;
check them before choosing production hosting.

## Delivery order and acceptance

1. **Persistent local session and dedicated jobs in irori (published).** Pair, enumerate
   granted vault metadata, submit/get/cancel a job, and revoke a connection.
   Prove operation with no internal agent request in progress and enforce job
   ownership. Define how app shutdown, reload and restart affect jobs.
2. **Storage-first connection (0.3 source).** Discover second brains and their
   layers, search/read saved material and write authorized Knowledge Markdown.
   Verify grant defaults, scope isolation, version conflicts and editor-draft
   preservation through the same CLI/MCP and packaged entry points.
3. **One real local surface, then Personal-agent delegation.** Test a desktop
   extension or local plugin with a disposable vault; label fixture checks
   separately from real native-agent acceptance. Test a phone request through
   Remote Control first, then through Duet's local Claude Code session or
   Desktop-backed Cowork connector, and through a dot's connected computer. Verify
   permissions, interruptions and a result returned to the original thread.
4. **Remote connector if needed.** Add a separately authenticated device
   transport and cloud MCP entry point, then test device-offline and duplicate
   delivery behavior before publishing a connector.

The initial API rationale is in the
[external-session proposal](proposals/001-external-desktop-session.md);
[plan 002](plans/002-incur-desktop-jobs.md) records implementation and limits.
The [dated research report](research/2026-12-16-agent-surfaces.md) distinguishes
officially documented capabilities from observations and open questions.
