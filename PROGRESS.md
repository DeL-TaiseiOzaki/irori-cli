# Progress

## [2026-12-17-164515](.local/agents/checkpoints/2026-12-17-164515.md)

## Cloud-session guidance merged; local and phone trials remain

The owner asked to resume irori-cli work from a cloud Claude Code session,
then to merge PR #11 and its workspace pin, then to checkpoint. The local
Claude trial still needs the computer that runs irori. Remote Control offered
this session no usable folder on that computer, so no step ran there.

- [CLI #11](https://github.com/DeL-TaiseiOzaki/irori-cli/pull/11) merged as
  `57804e1`. Its tree matches the tested head `c9698a3`. The entry below
  describes the change: cloud-session guidance in the `vaults` skill, errors
  that name "this computer", a regenerated plugin runtime and the Remote
  Control route in the docs.
- Post-merge CI [run 50088861918](https://github.com/DeL-TaiseiOzaki/irori-cli/actions/runs/50088861918)
  passed on Linux and Windows. No hosted macOS runner picked up the first
  attempt, so no steps ran. The single rerun passed.
- [dev-irori #119](https://github.com/DeL-TaiseiOzaki/dev-irori/pull/119)
  merged as `159cee6` and pins `57804e1`. Its main check passed.
- There is still no 0.3.0 release tag. The account-installed plugin copy and
  any marketplace installs still hold the runtime from before #11.

In this cloud container: build, the plugin reproducibility check, 59 CLI and
artifact tests, a dry-run pack, `claude plugin validate` (2.1.351) and stdio
probes of the plugin under Node 22 and 24 ran. The image defaults to Node
22; put its preinstalled Node 24 first on `PATH` for build and tests.
`npm run test:irori` was not run. No real irori desktop, vault, provider,
Remote Control session or Duet request was used.

Next steps:

1. Update the plugin on the person's side. Refresh the `irori-tools`
   marketplace install. Replace the account copy with a ZIP of
   `integrations/claude-plugin` at `57804e1`. `npm run build:integrations`
   produces `irori-claude-0.3.0.zip` for this.
2. On the irori computer, run the local Claude trial from the 2026-12-17
   personal-agent storage entry. Use a disposable Knowledge vault and the
   `irori-claude` connection, with file editing on and native jobs off.
3. Start a Claude Code session there with the plugin enabled and connect it
   with Remote Control. From the Claude mobile app, list vaults, read a saved
   note and save one. Check forwarded permission prompts and the failure
   message while irori is stopped.
4. Send the same request through Duet to that session. Record whether the
   plugin tools are available and whether the result returns to Duet.
5. Keep the directory submission on hold until the organization is
   verified. See [the directory guide](docs/CLAUDE-DIRECTORY.md).

For a cloud session to run commands on the irori computer, the owner must
offer a folder there through Remote Control. The folder must not be hidden
or inside a hidden directory. No merge, release, provider run, account
change or external submission is authorized beyond what the owner requested.

## 2026-12-17 — Cloud sessions cannot reach irori; Remote Control is the phone route to try

This session ran in an Anthropic-hosted cloud Claude Code session. The local
Claude trial below needs the computer that runs irori. Remote Control offered
no usable folder on that computer, so the trial remains open.

The account-installed 0.3.0 plugin was synced into this cloud session. Its
`/irori:vaults` skill loaded. The server started on the cloud computer and
exited at the Node check under the image's default Node 22.23.5. The client
reported only a closed MCP connection. Under the image's Node 24.22.3 it
listed ten tools. `irori_info` then reported a missing `irori-claude`
connection, which told the agent to create the connection. That advice is
wrong for a cloud computer, which has no irori and no descriptor.

Branch `fix/cloud-synced-plugin-guidance` changes the following:

- The skill tells the agent that a failure in a cloud session means the
  session is on the wrong computer. It stops asking for a new connection and
  suggests a session on the irori computer, which can be driven through
  Remote Control.
- Missing-connection errors now say "on this computer". The plugin runtime
  was regenerated. Only that message and the hashed chunk names changed.
- The plugin README, [directory guide](docs/CLAUDE-DIRECTORY.md) and
  [integration routes](docs/INTEGRATIONS.md) cover account sync into cloud
  sessions. They add [Remote Control](https://code.claude.com/docs/en/remote-control)
  as the documented route from a phone or browser to a local Claude Code
  session. Its MCP servers stay available there. Duet's help says it can
  message a session on the person's computer, but not whether that session's
  plugin tools are available.

Build, the plugin reproducibility check, 59 CLI and artifact tests, a dry-run
pack, and `claude plugin validate` (2.1.351) on the marketplace and plugin
folder all passed. The regenerated server was probed in the cloud container
under Node 22 and Node 24. `npm run test:irori` was not run because the
transport did not change. No real irori, vault, provider or Remote Control
session was used.

1. After this merges, update the marketplace install and the account copy.
   The account copy still holds the earlier 0.3.0 runtime. Then run the
   local Claude trial from the entry below.
2. On the irori computer, start a Claude Code session in a folder with the
   plugin enabled and connect it with Remote Control. From the Claude mobile
   app's Code tab, list vaults, read a saved disposable note and save one.
   Check forwarded permission prompts, then stop irori and check that the
   failure is reported clearly.
3. Then send the same request through Duet to that session. Record whether
   the plugin tools are available and whether the result returns to Duet.
4. Keep the directory submission on hold, as described below.

## 2026-12-17 — Personal-agent storage merged. Next step is a local Claude trial

A personal agent can use one irori connection to work across separately
managed vaults. Keep the vault ID and path with each source. File access and
native jobs are independent grants. Search and direct Markdown edits are
limited to Knowledge. Updates require the saved hash and preserve divergent
editor drafts.

[CLI #8](https://github.com/DeL-TaiseiOzaki/irori-cli/pull/8) merged as
`6d44958` with the 0.3.0 source and ten MCP tools. There is no CLI 0.3.0
release tag. [Desktop #483](https://github.com/DeL-TaiseiOzaki/irori/pull/483)
merged as `bc65bb6`. [Desktop 0.3.56 preview 1](https://github.com/DeL-TaiseiOzaki/irori/releases/tag/v0.3.56-preview.1)
is available. Both post-merge checks passed
([CLI](https://github.com/DeL-TaiseiOzaki/irori-cli/actions/runs/49978284289),
[desktop](https://github.com/DeL-TaiseiOzaki/irori/actions/runs/49978263234)).

The CLI build, plugin reproduction check, 58 CLI and archive tests, three
desktop-source compatibility tests and local Claude plugin validation passed.
The extracted bundles used disposable test data. No real Claude session or
native provider run has been verified.

[CLI #10](https://github.com/DeL-TaiseiOzaki/irori-cli/pull/10) added the
`irori-tools` marketplace. Claude Code installed the plugin from GitHub in
an isolated profile. The installed server passed read, search, write, draft
protection and revocation checks with the desktop services and test vaults.
The directory portal blocked `6d44958` for an unverified publisher with
three blocking findings, six marked for refusal and seven warnings.

1. Add `DeL-TaiseiOzaki/irori-cli` in local Cowork with irori running on the
   same computer and a supported Node on PATH. Create `irori-claude` in
   External tools with a disposable local Knowledge vault, file editing
   enabled and native jobs off. List vaults, search and read a saved note,
   save a new note and verify it in irori. Check draft conflicts and
   revocation. Repeat in Claude Code. See the [setup guide](integrations/claude-plugin/README.md).
2. Keep the public submission on hold. The owner can request Verified
   organization status in the [developer portal](https://claude.ai/directory/manage).
   If approved, revalidate `integrations/claude-plugin` and resolve remaining
   findings before submission. See the [directory guide](docs/CLAUDE-DIRECTORY.md).
3. Duet and Dots remain the priority for personal agents. Verify a supported
   route to the user's computer before promising cloud or mobile access.
   The local plugin alone does not provide that route.

## 2026-12-17: Claude source plugin implemented; directory acceptance remains

This resumes and supersedes the implementation status in the checkpoint below.
CLI 0.3.0 remains unpublished on `feat/personal-agent-storage`;
[PR #8](https://github.com/DeL-TaiseiOzaki/irori-cli/pull/8) remains open. The
paired desktop [PR #483](https://github.com/DeL-TaiseiOzaki/irori/pull/483) also
remains open. Its run `49906156715` is now fully green, including macOS
packaging after retry and the aggregate Desktop CI gate.

The tracked `integrations/claude-plugin/` folder now contains the Claude
manifest, local MCP entry, `/irori:vaults` skill, setup/privacy text, MIT
license, existing irori icon and generated JavaScript runtime. It binds to
the explicitly created `irori-claude` grant, with file access and native jobs
selected independently. All ten MCP tools now have titles. The integration
builder preserves the MCPB/ChatGPT packages and adds `irori-claude-0.3.0.zip`
for testing; directory distribution reads the tracked GitHub folder instead.
See [the directory guide](docs/CLAUDE-DIRECTORY.md).

Verification in this resumed session:

- CLI build and reproducible plugin check passed. The full CLI/artifact suite
  passed 58/58 with no skips on the final rerun, including all three extracted
  clients; actual-irori compatibility passed 3/3 with disposable fixtures and
  no provider execution.
- Claude 2.1.348's local plugin validator passed with no warnings. Its advice
  about a marketplace install line remains inapplicable until a real route
  exists; no install URL has been invented.
- A CRLF checkout fixture with 465 converted text files passed the plugin
  reproducibility check. Input hashes use canonical UTF-8/LF text. The plugin
  folder has 448 files, about 4.21 MB including the existing 1.7 MB brand PNG;
  the largest code file is about 230 KiB.
- The prior Windows deadline test now deterministically separates a stalled
  metadata preflight (zero accepted POSTs) from an accepted mutation with an
  incomplete reply (exactly one POST). It retains the 50 ms shared deadline,
  exact no-retry counts, cancellation and token-redaction assertions. CLI CI
  checks the generated plugin and suites on Linux, macOS and Windows.
- Disposable build probes confirmed that source drift fails check mode without
  repairing files, and symlinked build directories are refused before writing.

This is local source/package validation, not a directory listing or actual
Claude Code/Cowork installation. Public privacy-policy/contact verification,
portal review and real-client acceptance remain open. The local MCP route
does not establish ordinary cloud-chat or Duet/Dots reachability. No native
provider, mobile/cloud delegation, merge, release or external submission was
performed.

## [2026-12-17-064603](.local/agents/checkpoints/2026-12-17-064603.md)

## Personal-agent storage and Claude directory checkpoint

The owner requested a checkpoint. Prioritize Duet/Dots and let personal agents
use irori as one connection to separately managed second-brain vaults. The next
distribution goal is discovery inside Claude's application directory.

- CLI branch `feat/personal-agent-storage`: implementation `30ad797`, directory
  research `1e7ed63`; [PR #8](https://github.com/DeL-TaiseiOzaki/irori-cli/pull/8)
  remains open. Source version 0.3.0 is unpublished.
- Paired desktop `a16b5b3`, version 0.3.56, [PR #483](https://github.com/DeL-TaiseiOzaki/irori/pull/483)
  remains open. File grants, scoped catalog/list/read/search/write, saved-only
  reads and draft-preserving CAS writes are implemented. Search/write scope is
  Knowledge; visible Schema/verified Contents text is readable. Jobs remain
  optional. New grants default to metadata-only.
- CLI build, 54 local tests, three actual-source compatibility cases and both
  extracted desktop bundles passed. Desktop build, relevant Electron smoke
  and the full two-worker suite passed (967 pass, five skips). The initial
  eight-worker run had four Git/routine failures; tests/timeouts were unchanged.
- Fresh CI at 2026-12-16 21:46 UTC: desktop run `49906156715` has verification,
  all three UI groups, Linux and Windows packaging passed, but macOS packaging
  was cancelled before any steps and the aggregate gate failed. Reason not
  established. CLI run `49911474624` passed Linux/macOS but Windows failed one
  existing stalled-mutation test: `tests/desktop.test.mjs:425`, POST count 0
  versus expected 1 with a 50 ms shared info/submission deadline. Diagnose this
  timing issue without weakening no-retry/acceptance coverage. Earlier CLI
  implementation run `49906205249` passed all three OS checks.

[Directory research](https://github.com/DeL-TaiseiOzaki/irori-cli/blob/feat/personal-agent-storage/docs/research/2026-12-17-claude-directory.md) is the current
publication reference: new MCPB listings are no longer accepted; a Claude
plugin bundle must come from public tracked GitHub source. There is no Claude
plugin folder/runtime yet. All ten actual MCP tools lack per-tool titles.
The current MCPB contains 1,145 files, unsuitable for a simple unchanged wrap.
Local plugin MCP execution is Code/local Cowork, not ordinary cloud chat;
cloud reachability needs a verified vendor route or remote MCP/OAuth/device
transport. The portal, publisher organization/name, privacy/support materials
and actual vendor installation remain unverified. No listing was submitted.

Resume with the two CI gates, then design the auditable Claude plugin runtime,
initial grant setup and target-surface acceptance. No new merge, release,
provider execution, account change or external submission is authorized by
this checkpoint. Do not commit workspace pins before the module changes merge.

## 2026-12-17: storage-first Personal-agent connection (0.3 source)

The current feature branch adds direct access to the separate second brains
managed by irori, paired with desktop 0.3.56. CLI 0.3.0 and that desktop change
are not yet published; the published 0.2.0 assets below remain metadata/job
clients.

`vaults list` discovers the granted local vaults and relative layer roots.
`files list/read/search/write` browse saved visible files, search Knowledge and
create/update Knowledge Markdown with version checks. File permission is
independent of native jobs and defaults to none, including for older grants.
Writes preserve divergent editor drafts, and read replies never return draft
text. The original job lifecycle and legacy run bridge remain available.

The same operations are exposed as ten typed MCP tools. Shared instructions
and the packaged skill guide Personal agents through choosing a vault,
retaining source IDs/paths/hashes, saving an authorized conclusion and using a
native job when the vault's agent should perform the work. Search is
Knowledge-only; containers without Knowledge can still be browsed/read.

Build, all 54 CLI/artifact tests and all three actual-irori compatibility
cases passed. Disposable coverage includes CLI/MCP storage operations against
the actual desktop file service, conflict/draft/grant/restart/revocation
behavior, and extracted desktop bundles calling vault discovery, read and
compare-and-save. Native execution in these tests uses protocol stand-ins.
Real vendor installation, native-provider execution and Duet/Dots delegation
remain unverified and require their separate acceptance. There is no new
remote relay, public endpoint, mobile installation or offline queue.

[Claude directory research](docs/research/2026-12-17-claude-directory.md)
records the current publication path: new MCPB listings are no longer
accepted, so searchable distribution needs a Claude plugin bundle. Runtime
source packaging, setup on each surface, per-tool titles and real-client
acceptance remain work before submission. No developer-portal submission has
been made.

## 2026-12-16: irori-cli 0.2.0 and irori 0.3.54 previews published

[CLI PR #5](https://github.com/DeL-TaiseiOzaki/irori-cli/pull/5) and
[PR #6](https://github.com/DeL-TaiseiOzaki/irori-cli/pull/6) merged to `main`
(`746bf1f`), and GitHub prerelease
[v0.2.0](https://github.com/DeL-TaiseiOzaki/irori-cli/releases/tag/v0.2.0) is
published with `irori-cli-0.2.0.tgz`, `irori-jobs-0.2.0.mcpb`,
`irori-chatgpt-0.2.0.zip`, and `SHA256SUMS` (all three OS CI checks, 44
CLI/artifact tests, both actual-irori compatibility cases, and anonymous
download checks passed).

The paired desktop [irori PR #480](https://github.com/DeL-TaiseiOzaki/irori/pull/480)
passed all CI checks including `package (macos-latest, darwin, arm64)` (run
`49658748094`) and merged to `irori` `main`
(`9066cb202d428c329637f8f52893d55fe6142fa3`). Automatic publication run
`49727340536` (`decide`, `release`, `website`, `drift`) published
[v0.3.54-preview.1](https://github.com/DeL-TaiseiOzaki/irori/releases/tag/v0.3.54-preview.1).
Anonymous download verification matched `SHA256SUMS.txt` for
`irori-0.3.54-full.nupkg`, `irori-0.3.54-macos-arm64.dmg`, and
`irori-0.3.54-windows-x64-Setup.exe`, and
`https://del-taiseiozaki.github.io/irori/` serves `v0.3.54-preview.1`.

Updated the `v0.2.0` release notes to link to the published
`v0.3.54-preview.1` desktop preview. Workspace pins updated via
[dev-irori PR #112](https://github.com/DeL-TaiseiOzaki/dev-irori/pull/112)
(`irori-cli` `746bf1f`) and
[dev-irori PR #113](https://github.com/DeL-TaiseiOzaki/dev-irori/pull/113)
(`irori` `9066cb2`).

Remaining work: real-device installation and acceptance (Claude Desktop `.mcpb`,
ChatGPT Desktop local plugin ZIP, GUI `PATH`/file-picker behavior, Windows 11 /
macOS arm64 installers), real native-provider execution (requires separate
authorization), Duet/Dots connected-computer delegation, and future remote
MCP/relay transport or formal distribution channels (npm, vendor marketplaces,
signed/notarized releases).

## 2026-12-16: local desktop package implementation

`feat/desktop-integration-bundles` adds self-contained Claude MCPB and ChatGPT
local-plugin ZIP generation on top of the incur CLI. See
[plan 003](docs/plans/003-desktop-packages.md) and
[desktop package setup](docs/DESKTOP-PACKAGES.md). It also distinguishes a
stopped desktop descriptor from an incompatible run bridge, retaining the
grant for restart instead of suggesting a new connection.

Build, all 44 CLI/artifact tests and both actual-irori compatibility cases
passed. Extracted archives initialize stdio MCP, list five tools and call
info using a disposable descriptor. Schema/portable-command validation, exact
production dependencies, Node-version handling and output preservation passed.
No real providers or vendor clients were run. The first 0.2.0 release remains
unpublished; coordinate both CLI PRs before building final release artifacts.

The desktop feature passed its full verification, all three UI groups and
Linux/Windows packaging. Its Mac arm64 package job twice failed to acquire a
hosted runner and was cancelled without executing code. Another rerun is
queued. The CLI checkpoint head has the same Mac capacity blocker; Linux and
Windows checks passed. Do not merge/publish past these missing gates or alter
platform/runtime versions to hide them.


## [2026-12-15-205638](.local/agents/checkpoints/2026-12-15-205638.md)

## Desktop jobs and incur checkpoint

The owner requested a checkpoint and continuation toward external-agent use
of irori. irori-cli remains an independent submodule, with its own release.
Use incur 0.12.1 as the CLI foundation and preserve the v0.1 run bridge.

Completed on `feat/incur-desktop-jobs` (`8e97578`): typed info and native-job
start/get/wait/cancel, JSON/schema/LLM discovery, five stdio MCP tools, private
desktop descriptors, startup-bound MCP authorization, and legacy compatibility.
The matching irori branch `feat/external-desktop-jobs` (`f217f5a`) adds explicit
workspace/local-vault grants, settings create/revoke/recent results, durable
idempotent jobs and dedicated normal AgentService conversations. See
[plan 002](docs/plans/002-incur-desktop-jobs.md) and
[the integration guide](docs/INTEGRATIONS.md).

- [CLI PR #5](https://github.com/DeL-TaiseiOzaki/irori-cli/pull/5) is open;
  Linux, macOS and Windows CI all passed. Design-only PR #4 is superseded.
- [Desktop PR #480](https://github.com/DeL-TaiseiOzaki/irori/pull/480) is open;
  full verification, all three UI groups, Linux and Windows packaging passed.
  Its macOS package job was cancelled and the aggregate is failed. Inspect
  the runner evidence and rerun it before integration.
- Local CLI build and 35 tests, both real-source compatibility cases, MCP
  doctor, package installation and real disposable Electron metadata access
  passed. Twelve new desktop/native fixture tests and three local UI smokes
  passed. No real model, provider account or vendor app was exercised.
- Full local desktop tests: 951 total, 919 pass, 28 fail, 4 skip. Nineteen
  SSH socket-length failures, seven task Git-boundary/config failures and
  two timeouts remain in this environment; normal-runner CI passed its full
  suite. Do not weaken tests or claim the local full run passed.

At this checkpoint the public CLI is still v0.1.0. Next: finish the desktop
macOS gate, keep the two feature PRs and versions coordinated, then complete
integration/distribution under the owner's existing merge/publication intent.
Update dev-irori pins in its own PR only after module merges. The primary
workspace has an older root checkout with unrelated irori pin drift: use the
existing integration worktree for a clean root pin PR and preserve that drift.

Claude/ChatGPT can use the new local stdio MCP entry point where supported.
Packaged vendor installers, real Duet/Dots connected-computer delegation,
remote transport and offline delivery remain separate work. Do not run
real-provider acceptance or change personal client/account settings without
separate authorization.

## 2026-12-16: incur and desktop-owned job implementation

The next feature is implemented on `feat/incur-desktop-jobs`, paired with
irori `feat/external-desktop-jobs`. See [plan 002](docs/plans/002-incur-desktop-jobs.md).
incur 0.12.1 now owns typed command discovery, output and stdio MCP. `info` and
`jobs start/get/wait/cancel` use explicit desktop grants; the legacy run bridge
remains compatible. The desktop settings create/revoke connections and show
job outcomes; native work uses ordinary dedicated vault conversations.

Verified: build and all 35 CLI tests; both actual-irori compatibility cases
(legacy bridge and desktop/native/MCP); MCP doctor with five tools and no
warnings; and installation of the packed tarball followed by metadata access
to a real disposable Electron desktop grant. All native-agent checks use a
protocol stand-in. No model or vendor desktop/mobile app was exercised.

These source changes are not yet a published 0.2 release. The public 0.1.0
assets remain unchanged. Real provider execution, vendor desktop installations,
Duet/Dots device delegation and a remote connector remain unverified or future
work. Fixture/protocol checks must not be presented as those acceptances.


## 2026-12-16: desktop and Personal-agent integration design

Resumed from the published 0.1.0 checkpoint. The released-source macOS CI was
rerun successfully; [attempt 2](https://github.com/DeL-TaiseiOzaki/irori-cli/actions/runs/49505669168)
now reports success, closing the previous runner-capacity follow-up.

Current research, target setup flows and the first implementation boundary are
in [INTEGRATIONS](docs/INTEGRATIONS.md), the
[dated report](docs/research/2026-12-16-agent-surfaces.md), and the
[external-session proposal](docs/proposals/001-external-desktop-session.md).
Native connected-computer delegation is a candidate first mobile route;
desktop-only plugins do not automatically become mobile/cloud tools.

A disposable probe of real irori `AgentService` confirmed idle vault-job
start, prompt acceptance, polling, permission/question waits, independent
cancellation and completion with a provider protocol stand-in. This does not
verify a production session service, real provider execution or vendor-client
installation. The next change is the explicitly granted desktop session and
dedicated-job service in irori, followed by its CLI/MCP clients.

## [2026-12-15-095025](.local/agents/checkpoints/2026-12-15-095025.md)

## irori-cli 0.1.0 published

The owner wants irori to be usable from external agent tools, eventually from
a Personal agent while away from the computer. The first implementation reuses
irori's existing agent command bridge. Keep command parsing, host operations,
scope and approvals in irori rather than duplicating them in this repository.

### Completed and published

- [Implementation PR #1](https://github.com/DeL-TaiseiOzaki/irori-cli/pull/1)
  and [distribution documentation PR #2](https://github.com/DeL-TaiseiOzaki/irori-cli/pull/2)
  are merged.
- [v0.1.0](https://github.com/DeL-TaiseiOzaki/irori-cli/releases/tag/v0.1.0)
  is public, with `irori-cli-0.1.0.tgz` and `SHA256SUMS`. Its source is
  `d10707aaefce24a99fad96a6b0c8342700a89910`.
- The package SHA-256 is
  `85fe98e2b82ce44017ee5fb3bf2f753cc8063985fe4a56908886c644fa34afe9`.
- [Workspace PR #110](https://github.com/DeL-TaiseiOzaki/dev-irori/pull/110)
  is merged. dev-irori registers `irori-cli/` at its root as an independent
  submodule, tracks `main`, and pins the released source. The root contract
  and repository checker include all four modules.
- Distribution is a GitHub Release tarball, installable with npm from its
  release asset URL. There is no npm registry publication or automatic
  publication workflow. See [DISTRIBUTION](docs/DISTRIBUTION.md).

### Current behavior and limits

The CLI forwards existing irori command arguments and working folder. It
supports named private connections, text/JSON-envelope output, piped hand-off
tasks, deadlines and cancellation, without automatic mutation retries.

`bridge save` explicitly shares an active source run's `IRORI_COMMAND`
capability with another local tool of the same user. The source run's scope,
approvals, working folder and attribution remain in effect. The connection
expires when that run ends; keeping the desktop open does not keep it alive.

There is no idle-desktop session, automatic discovery, remote/mobile access,
Personal-agent connector or MCP server yet. JSON wraps a text report rather
than providing typed vault/session data. See [ARCHITECTURE](docs/ARCHITECTURE.md).

### Verification and current CI state

- Build and all 25 unit/CLI tests passed on Linux. Actual `iroriBridge`
  transport compatibility passed using a disposable handler; no provider
  model execution or user-vault mutation was performed.
- The [implementation CI](https://github.com/DeL-TaiseiOzaki/irori-cli/actions/runs/49494077282)
  passed Linux, macOS and Windows; Windows skips POSIX-specific tests.
- Both draft-uploaded and anonymously downloaded public assets matched the
  verified checksum. Installation from the public URL reported `0.1.0` and
  displayed help. The release tag resolves to the source commit above.
- The [release-source main CI](https://github.com/DeL-TaiseiOzaki/irori-cli/actions/runs/49505669168)
  passed Linux and Windows. Its macOS job did not execute: GitHub cancelled it
  after 15 minutes because a hosted runner was not acquired. The workflow is
  therefore marked failed. This supersedes the earlier report of a queued
  macOS job; it is not evidence of a failing application test.
- [Workspace main CI](https://github.com/DeL-TaiseiOzaki/dev-irori/actions/runs/49505916529)
  and the local workspace configuration checks passed. Disposable checks also
  confirmed that a missing CLI Git entry or contributor contract is rejected.

### Resume here

1. Recheck or rerun the unexecuted macOS job for the released source. Record
   its actual result; do not weaken tests or treat initial implementation CI
   as a successful run of the later release-source job.
2. For further functionality, design an explicit external desktop session in
   irori: user-controlled enable/pair/revoke, workspace/vault scope and visible
   external attribution, reusing the existing guarded operation handlers.
3. Give agent work an explicit job/conversation lifecycle. `call` currently
   depends on an active run holder; wiring an external server only to
   `AgentSetup.run` would not support hand-offs.
4. Add authenticated remote connectivity and durable jobs after that session
   boundary is settled. Do not expose the current loopback bridge publicly.

The owner requested a checkpoint here. Publishing 0.1.0 does not authorize
provider-account changes, real model trials or new remote network exposure.
