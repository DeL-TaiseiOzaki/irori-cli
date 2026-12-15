# Desktop and Personal-agent integration

Status: researched on 2026-12-16. The persistent local connection, native jobs,
incur CLI and stdio MCP entry point are implemented in CLI 0.2 with irori
0.3.54 preview 1 or later. The older CLI 0.1 uses an active irori run.
Local package generation is described in [DESKTOP-PACKAGES](DESKTOP-PACKAGES.md).
Vendor desktop/mobile installation remains unverified.
See the [implementation plan](plans/002-incur-desktop-jobs.md) and [README](../README.md).

## The intended experience

At the desk, the person connects a tool to irori once and chooses the workspace
and vaults it can address. They can then ask Claude or ChatGPT to put a
conversation's conclusion into the appropriate vault, or hand a task to the
vault's native agent. The result is visible in irori and returned to the tool.

Away from the desk, they can tell Duet or a dot: “Use the decision we just made
to update the project plan in irori, and send me the result.” The Personal
agent delegates a local step to the connected computer. That step uses the
same irori connection and job API as the desktop tools.

The computer and irori must be running for local work. A vendor's cloud
computer is a different machine; installing irori-cli there does not connect
it to the person's desktop. An offline device is reported as unavailable;
offline delivery is not implied by a persistent connection.

## Choose the entry point for each surface

| Surface | Documented integration mechanism | irori route | Evidence still needed |
| --- | --- | --- | --- |
| Claude Desktop chat | A local MCP desktop extension, installable as `.mcpb` | Built MCPB → bundled incur MCP → desktop session | Real desktop installation and file-picker/runtime behavior |
| ChatGPT Desktop local work | A plugin with local skills/programs or a local stdio MCP server | Built local plugin ZIP → bundled incur MCP → desktop session | Real local thread, GUI PATH and marketplace caching; public submission eligibility |
| Claude Duet | Connected apps/plugins, and delegation to Claude Code/Cowork sessions | Duet → a permitted local Claude Code session → CLI | That session's machine, local tools and permissions; direct local-MCP inheritance is unverified |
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

Duet can address Claude Code sessions and may require trusted-device access
for a session on the person's computer. Its Mac app also has a separate
computer-access feature; folder reading or screen control does not establish
that an arbitrary local MCP tool is available. [Duet session delegation](https://support.claude.com/en/articles/17631495-get-started-with-claude-duet),
[Duet for Mac](https://support.claude.com/en/articles/18942477-install-and-use-claude-duet-for-mac).

Dots documents connecting a computer from its profile, then coordinating local
ChatGPT/Codex tasks from other devices. The connection requires the computer
online with ChatGPT open. Access to plugins depends on the execution environment;
the local-task route must be tested separately from cloud connector access.
[Dots computers and apps](https://learn.chatgpt.com/docs/dots/computers-and-apps).

## First-time local setup

1. Install irori 0.3.54 preview 1 or later and irori-cli 0.2.0.
2. In irori Settings → External tools, create a connection and select its
   workspace and explicit local vaults. Enable jobs and choose a native CLI
   and access mode if work is wanted. Metadata-only is the default.
3. On this same computer run `irori-cli --connection <name> info --json`.
   For a custom app profile, use the absolute descriptor path shown in
   settings with `--connection-file`. No token is pasted into chat.
4. Configure a local stdio MCP client with the installed absolute Node/CLI
   paths and `--connection <name> --mcp`, or let a local task call the CLI.
   The README contains the exact configuration shape. incur offers explicit
   `mcp add` / `skills add` helpers for supported clients, but no settings
   are changed automatically. The [package builder](DESKTOP-PACKAGES.md) supplies a Claude `.mcpb` and
   a generic ChatGPT ZIP; installation is still a real-device acceptance step.
5. Inspect granted metadata first, then submit a small disposable-vault task
   with a stable request key. Review its dedicated conversation and any
   permissions in irori. Revoke access from the same settings screen.
6. For mobile use, separately connect the vendor's computer/session and ask
   the Personal agent to use a local task on the irori computer. The vendor's
   device permission and the irori grant are separate controls. Test actual
   delegated-tool availability on that device; local MCP inheritance is not implied.

The local desktop UI/HTTP and CLI/MCP paths are covered by disposable tests.
This does not establish actual Claude Desktop, ChatGPT Desktop, Duet or Dots
installation. Those are the next environment-dependent acceptance steps.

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
    Local->>CLI: Submit task with a stable request key
    CLI->>Desktop: Authenticated job submission
    Desktop-->>CLI: Job ID and accepted state
    Desktop->>Agent: Start a dedicated vault conversation
    Local->>CLI: Get job status
    CLI->>Desktop: Read this connection's job
    Desktop-->>CLI: Progress, result, or human attention needed
    CLI-->>Local: Structured job snapshot
    Local-->>Personal: Report result or the required decision
    Personal-->>Person: Confirmation with the job reference
```

The diagram's vendor delegation is supported at the product-mechanism level;
the vendor-delegated irori route still needs real-device acceptance. Tool-call
disconnects do not become job cancellation. A request key prevents a repeated
submission from creating duplicate work after a lost response.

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

1. **Persistent local session and dedicated jobs in irori.** Pair, enumerate
   granted vault metadata, submit/get/cancel a job, and revoke a connection.
   Prove operation with no internal agent request in progress and enforce job
   ownership. Define how app shutdown, reload and restart affect jobs.
2. **CLI client plus one real local surface.** Add structured session/job
   commands and a thin MCP adapter over the same API. Test a desktop extension
   or local plugin with a disposable vault; label stand-in provider tests
   separately from real native-agent acceptance.
3. **Native Personal-agent delegation.** Test a phone request through Duet's
   local Claude Code session and through a dot's connected computer. Verify
   permissions, interruptions and a result returned to the original thread.
4. **Remote connector if needed.** Add a separately authenticated device
   transport and cloud MCP entry point, then test device-offline and duplicate
   delivery behavior before publishing a connector.

The initial API rationale is in the
[external-session proposal](proposals/001-external-desktop-session.md);
[plan 002](plans/002-incur-desktop-jobs.md) records implementation and limits.
The [dated research report](research/2026-12-16-agent-surfaces.md) distinguishes
officially documented capabilities from observations and open questions.
