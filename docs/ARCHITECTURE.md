# Architecture

## Two connection lifetimes

The 0.2 development CLI uses incur 0.12.1 for typed command definitions,
help/output, agent discovery and stdio MCP. Application behavior remains in
irori. There are two deliberately separate connection kinds:

```text
external local agent / shell / stdio MCP client
  -> incur commands: info, jobs start/get/wait/cancel
  -> private desktop descriptor (version 2)
  -> authenticated loopback metadata/job API
  -> irori desktop grant + dedicated native vault conversation

existing local script
  -> legacy argv compatibility path
  -> private run descriptor (version 1) or inherited IRORI_COMMAND
  -> existing run-scoped command bridge
```

A desktop grant lasts across internal agent requests and app restarts. irori
owns its workspace, allowed local vaults, CLI, access and job permission.
Each operation rereads the descriptor, whose address refreshes after restart.
Only an owned job can be retrieved or cancelled. CLI/MCP disconnect leaves
accepted work running; explicit cancellation is independent of polling.

The desktop persists ownership, request-key/input mapping and bounded result
records before dispatch. Identical retries resolve the original job;
conflicting input with the same key is refused. Native `AgentService` runs
inside the selected workspace with the normal start guard, configuration
review and permission handling. A dedicated titled conversation attributes
its source. Human responses remain in irori. Recovery retains completed
results and marks unfinished jobs interrupted without automatic reruns.

The HTTP surface is only `GET /v1/info`, `POST /v1/jobs`,
`GET /v1/jobs/<id>` and `POST /v1/jobs/<id>/cancel`. Bearer authentication,
strict inputs, loopback Host checks and Origin refusal protect this boundary.
There is no arbitrary argv, HostAPI or shell endpoint. MCP exposes these same
typed operations and binds its process to the configured startup connection.
The legacy argv surface is not part of its tool list.

Descriptors contain credentials and require private user storage. No token is
returned to irori's renderer or supplied as an MCP tool argument. This is
capability sharing within the same OS account, not isolation from another
process with that user's filesystem rights. Selected vaults constrain API
targets, not a native CLI's OS permissions.

The implementation and acceptance sequence is in
[plan 002](plans/002-incur-desktop-jobs.md); the desktop owns the fuller
[protocol/lifecycle description](https://github.com/DeL-TaiseiOzaki/irori/blob/main/docs/EXTERNAL-TOOLS.md).
The original bridge boundary below was inspected at irori
`9c84c23aff0c47bfdd8407f7c7893044ab6ee742`; native integration uses the newer
`40f478193111c13484a195f1ba0cf1962cd210ee` base plus the external-tools change.

## Existing operation path

```text
external local agent / shell
  -> irori-cli
  -> existing run-scoped loopback command bridge
  -> the exporting run's command handler
     -> AgentSetup.run: the desktop's guarded setup and file operations
     -> AgentService.call: hand-offs of the irori agent's active request
     -> reachVault: files of a handed vault on an SSH host
```

In irori, `src/agents/command-bridge.ts` binds an ephemeral port on
`127.0.0.1` and creates a 24-byte random token. `src/agents/irori-bridge.ts`
exposes its URL as `IRORI_COMMAND` to each run. A command sends:

```text
POST http://127.0.0.1:<port>/<48 lowercase hexadecimal characters>
Content-Type: application/json

{"argv":["list"],"cwd":"/absolute/folder"}
```

A valid URL receives HTTP 200 and one of:

```json
{"ok":true,"report":"text"}
```

```json
{"ok":false,"error":"text"}
```

A wrong URL or method receives HTTP 404. The bridge sends headers before
the operation completes; the client must wait for the complete JSON body.
There is no negotiated version, structured domain payload, event stream or
request identifier. The CLI uses a bounded reply body and an overall request
deadline, accepts no redirects, and does not retry mutations.

The CLI knows the existing wire limits (20 arguments, normally 4096
characters each, and 30000 characters for a hand-off task); the desktop still
validates each command. Command grammar and help belong to the desktop and
are not copied here.

## Explicit sharing of a running capability

`bridge save` is an explicit action inside a source run. It probes `help`
and creates a private local connection file containing the URL, source
working folder and creation time. Another tool of the same local user can
load that file. It can act only as the source run can, using the same host
closure and attribution. A file cannot select a workspace, handed scopes,
provider identity or elevated role by adding request fields.

This is capability sharing for the lifetime of one run. It does not add a
new authenticated identity or stronger isolation among processes of the same
OS user. The saved name is a convenience, not a revocation mechanism. The
desktop closes the server at the end of the run. Saving cannot extend that
lifetime, and the CLI does not scan another process's environment or the
desktop's private data directory to discover a token.

Local paths in a saved connection are interpreted on the desktop computer.
Cross-device path translation is not part of this protocol. Local connection
storage is independent of the person's vaults and agent configuration.

## Deployment boundary

The new local job API is implemented on feature branches, alongside this
client, and requires both matching builds. Public 0.1.0 assets still provide
only the run bridge described above. Existing scripts keep that wire contract;
incur does not reinterpret arbitrary forwarded command arguments.

No vendor settings are installed automatically. incur's explicit `mcp add`
and `skills add` helpers generate commands for the installed Node and CLI
paths, retaining the selected connection. Packaged provider installers and
real-device acceptance are subsequent work.

## Later: a Personal agent away from the desktop

A remote Personal agent needs a way to execute this CLI on the local device,
or a separately authenticated connector to a local job service. A CLI on its
own cannot make a cloud chat access a person's computer. The integration
depends on the agent's supported tools and the user's chosen connectivity.

Before implementing a relay, decide device pairing and identity, allowed
operations/vaults, offline queuing, retries with deduplication, approval
delivery, revocation and how long results are kept. A remote request must
remain a request under that authorization, and captured conversation text
must not become development instructions or unrestricted shell execution.
Provider-specific connectors should use this common operation boundary.

The [2026-12-16 integration plan](INTEGRATIONS.md) also considers vendors'
native connected-computer/session delegation. That can carry a mobile request
to a local CLI task, so an irori-operated relay need not be the first remote
integration. Desktop-only plugin availability must not be assumed in a mobile
or cloud thread. The original local API design is preserved in the
[external-session proposal](proposals/001-external-desktop-session.md);
[plan 002](plans/002-incur-desktop-jobs.md) records the implementation.

No remote relay, network exposure, account change or provider execution is
included in this first implementation.
