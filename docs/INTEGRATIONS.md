# Desktop and Personal-agent integration

Status: proposed deployment and implementation plan, researched on 2026-12-16.
The published 0.1.0 CLI still uses an active irori agent run's connection.
The persistent connection, job commands, MCP adapter and plugin packages below
are planned interfaces, not features of 0.1.0.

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

| Surface | Documented integration mechanism | Proposed irori route | Evidence still needed |
| --- | --- | --- | --- |
| Claude Desktop chat | A local MCP desktop extension, installable as `.mcpb` | Extension → local MCP adapter → desktop session | Packaged extension and real desktop installation |
| ChatGPT Desktop local work | A plugin with local skills/programs or a local stdio MCP server | Plugin → CLI or MCP adapter → desktop session | Real local thread; public local-MCP submission eligibility |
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

## Proposed first-time setup

1. In irori, open the planned external-tools settings and add a named
   connection, such as “Claude Desktop” or “Dots local task.” Select its
   workspace, allowed vaults and whether it may request native-agent jobs.
2. Install the appropriate local adapter. The Claude route is a desktop
   extension; the ChatGPT route is a local plugin or a skill in the local
   task's environment. Bundled Node runtime compatibility must be checked
   against irori-cli's declared Node baseline, rather than assumed.
3. The adapter requests pairing locally. The person reviews its connection
   label and selected vaults in irori. The credential is stored privately on
   that computer; the person does not paste a bridge token into a chat.
4. Ask the tool to show the workspace it can address, then submit a small
   disposable-vault task. Review the resulting conversation in irori.
5. For mobile use, separately enable the vendor's computer/session connection
   and ask the Personal agent to use that computer's local task. The irori
   grant and the vendor's device permission are separate controls.

These are target product steps. The external-tools settings and adapter
installers have not been implemented or exercised on the person's device.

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
the complete irori route remains to be implemented and tested. Tool-call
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

The first API and implementation seams are in the
[external-session proposal](proposals/001-external-desktop-session.md).
The [dated research report](research/2026-12-16-agent-surfaces.md) distinguishes
officially documented capabilities from observations and open questions.
