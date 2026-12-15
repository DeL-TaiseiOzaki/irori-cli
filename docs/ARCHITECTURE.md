# Architecture and next steps

## Direction

irori-cli makes the desktop's capabilities usable by external agents. A
conversation with a Personal agent should eventually be able to submit work
to the person's local irori and retrieve the result. The first slice is a
client of the desktop's existing run-scoped command bridge. It deliberately
keeps application behavior in irori.

The current boundary was inspected at irori commit
`9c84c23aff0c47bfdd8407f7c7893044ab6ee742` (0.3.48 development).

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

## Next: an explicit desktop session

To work while internal agents are idle, irori needs a supported external
session API. That belongs in the irori repository and needs its own feature
branch and pull request. Build it around the same operation handlers, with:

- An explicit user-controlled enable/pair flow and revocation.
- A selected workspace and vault scope, and visible attribution for external
  actions, rather than borrowing an internal agent's identity.
- Discovery local to the user's device, a versioned protocol and capability
  reporting, while retaining existing host confirmations and routine review.
- An explicit job/conversation lifecycle for agent work, cancellation and
  results. `call` currently requires an active run holder; connecting only
  `AgentSetup.run` would not provide it.

Do not expose arbitrary HostAPI calls or the Electron IPC surface. Do not
modify the existing bridge to listen publicly, persist its run token as an
always-on credential or construct an empty setup context as a substitute for
scope selection.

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
or cloud thread. The next local API is detailed in the
[external-session proposal](proposals/001-external-desktop-session.md).

No remote relay, network exposure, account change or provider execution is
included in this first implementation.
