# External-agent surfaces and idle-job feasibility

Date: 2026-12-16. Status: research complete for the first architectural slice;
vendor-client installation and production session implementation remain open.

## Question and recommendation

How should irori-cli connect Claude/ChatGPT desktop conversations and mobile
Duet/Dots conversations to the person's local irori without reproducing irori's
operations or depending on another agent request staying active?

Implement a desktop-owned, explicitly granted local session and independent
native vault jobs first. Put CLI/MCP/plugin adapters over that common API.
For mobile workflows, first test the products' connected-computer or local
session delegation. Build an irori-operated authenticated remote relay when
the selected workflow actually requires a cloud-side MCP entry point.

This is a deployment recommendation, not a claim that every local plugin is
available to every Personal-agent surface. The
[integration flows](../INTEGRATIONS.md) and
[session proposal](../proposals/001-external-desktop-session.md) define the
planned implementation and the unverified boundaries.

## Evidence from the current products

The reviewed primary sources distinguish three mechanisms:

1. **Local desktop execution:** Claude Desktop extensions and ChatGPT local
   plugins can expose a process running on the user's computer. Packaging,
   runtime requirements and product-specific availability still differ.
2. **Native delegation to a connected computer/session:** a Personal agent can
   coordinate local work through the vendor's supported device or coding
   session feature. The local task, rather than the phone/cloud filesystem,
   must have the irori client and authorization available.
3. **Remote MCP:** the provider's cloud reaches an authenticated server. This
   requires an additional device connection if operations ultimately run on a
   private desktop. Adding a local extension is not sufficient for that route.

Primary sources inspected:

- [Claude desktop extensions](https://support.claude.com/en/articles/10949351-getting-started-with-local-mcp-servers-on-claude-desktop):
  local installation, MCPB packaging and runtime support.
- [Claude connector surfaces](https://support.claude.com/en/articles/11725091-when-to-use-desktop-and-web-connectors):
  the distinction between a desktop extension, a plugin and a remote connector.
- [Claude remote MCP](https://support.claude.com/en/articles/11175166-get-started-with-custom-connectors-using-remote-mcp):
  remote connections originate in Anthropic's cloud.
- [Duet](https://support.claude.com/en/articles/17631495-get-started-with-claude-duet)
  and [Duet for Mac](https://support.claude.com/en/articles/18942477-install-and-use-claude-duet-for-mac):
  connected Claude sessions and separate local-computer access controls.
- [OpenAI desktop-only plugins](https://developers.openai.com/plugins/deploy/desktop-only)
  and [plugin packaging](https://developers.openai.com/plugins/build/plugins):
  local execution, authoring/distribution and public submission constraints.
- [Dots computer connections](https://learn.chatgpt.com/docs/dots/computers-and-apps)
  and [local access for Work/Dots](https://learn.chatgpt.com/docs/enterprise/cloud-local-access):
  explicit computer permission and execution on the connected device.
- [ChatGPT custom MCP](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt):
  HTTPS/tunnel connection setup rather than a generic local stdio attachment.

These pages are mutable; the review date matters. No account plan, device
configuration, store eligibility or integration availability was verified for
the owner's accounts. No settings or credentials were changed.

## Existing irori seams

The source investigation used irori commit
`40f478193111c13484a195f1ba0cf1962cd210ee`.

| Needed behavior | Existing seam | New responsibility |
| --- | --- | --- |
| Native job start | `AgentService.createConversation` and `startAccepted` | Grant checks, dedicated conversation, external attribution and main-process start guards |
| Progress/questions | `AgentService.conversation` and agent events | Job state projection and an explicit human-attention state |
| Individual cancellation | `AgentService.cancelRun` | Client ownership and an asynchronous cancellation acknowledgement |
| Final outcome | Terminal agent events and conversation text | Retained job result and restart reconciliation |
| Existing setup/file operations | `AgentSetup.run` and injected host callbacks | Per-operation external authorization before any wider command exposure |

Source references: [agent service](https://github.com/DeL-TaiseiOzaki/irori/blob/40f478193111c13484a195f1ba0cf1962cd210ee/src/agents/service.ts),
[main-process wiring](https://github.com/DeL-TaiseiOzaki/irori/blob/40f478193111c13484a195f1ba0cf1962cd210ee/src/host/main.ts),
and [setup operations](https://github.com/DeL-TaiseiOzaki/irori/blob/40f478193111c13484a195f1ba0cf1962cd210ee/src/host/agent-setup.ts).

Important limits found in the source:

- `handedScopes` does not authorize/filter every setup command. Metadata reads
  such as vault/session listing and some workspace/removal/routine operations
  can address more than a proposed external grant.
- `context.vault` enables an exception intended for the vault agent's own
  active run; it is not an external-client identity or scope wrapper.
- `queueMessage` does not independently execute a background job; renderer
  logic normally advances the queue.
- `conversation.events` is a bounded history view, not a complete retained
  job-result store.
- Native configuration review can occur outside ordinary live request events.
  `cancelRun` can wait for run closure, so an HTTP cancel endpoint must not
  require synchronous completion before acknowledging the request.
- Window reload/close paths currently cancel native sessions. External jobs
  need an honest interrupted outcome or explicit lifecycle changes.

The public proposal therefore starts with filtered metadata plus jobs, not a
generic “execute any irori argv” endpoint. Its selected vault IDs constrain API
selection, not the OS rights of a spawned native CLI.

## Isolated execution probe

An execution probe used the real `FileService` and `AgentService` from that
revision, with the repository's Codex protocol stand-in. It created a disposable
vault and started from an idle service without `YourAiService`, an irori-agent
run or a hand-off holder.

Observed results:

| Case | Observation |
| --- | --- |
| Idle start | `createConversation` → `startAccepted` started a vault run independently |
| Acceptance | Returned before completion; one sample took 57 ms, not a performance guarantee |
| Polling | The native conversation exposed the active run and its live permission request |
| Run isolation | Cancelling a second run preserved the first run and its unanswered permission |
| Questions | After an explicit fixture permission response, a follow-up question became visible |
| Completion | An explicit fixture question answer allowed completion; reply text was visible, requests cleared and the service returned idle |

The sanitized output is recorded in [job-probe.json](2026-12-16-job-probe.json).
Task-local reproduction artifacts are under the workspace-relative folder
`contents/work/irori-cli/desktop-personal-agent-integration/job-probe/`. From the
workspace root, the existing local probe can be rerun with:

```sh
bash contents/work/irori-cli/desktop-personal-agent-integration/job-probe/run-probe.sh
```

The launcher extracts only the pinned source/fixture paths, uses installed
development dependencies, intercepts provider names with disposable fixture
executables, and places temporary data under that task folder. Scratch
artifacts are local and are not a portable acceptance suite in a fresh clone.

This probe verifies service behavior, not the future external endpoint. It did
not exercise Electron, `canStartAgent` in main, grant authentication, native
configuration dialogs, restart persistence, an actual provider binary/model,
or any Claude/ChatGPT/Duet/Dots installation. Direct fixture approval responses
are not evidence of remote human approval support.

## Released-source CI follow-up

The macOS job of the 0.1.0 source workflow had previously ended without a
runner. On resumption, attempt 2 reran the failed job successfully. The
[released-source workflow](https://github.com/DeL-TaiseiOzaki/irori-cli/actions/runs/49505669168)
now reports success, including Linux, macOS and Windows. This closes the CI
follow-up recorded in the previous checkpoint; it adds no new release.

## Next concrete change

Implement the proposed grant/session and dedicated-job service in irori, with
attribution, ownership, idempotent acceptance and retained outcomes. Connect a
CLI client to it and verify a disposable job while no internal agent request is
active. Then test one actual desktop installer and the native Personal-agent
delegation route chosen by the owner. Package availability in a cloud thread
and a mobile-to-local result round trip remain explicit acceptance items.
