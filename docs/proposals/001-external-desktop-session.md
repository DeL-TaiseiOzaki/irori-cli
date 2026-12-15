# Proposal 001: a desktop-owned external session and native-agent jobs

Status: accepted design, 2026-12-16; implemented on the matching irori and
irori-cli feature branches in [plan 002](../plans/002-incur-desktop-jobs.md).
This proposal preserves the original rationale and preliminary choices below.
The actual first implementation creates the grant directly in desktop settings
and writes a private authenticated descriptor (not a public discovery file).
The grant has `agent`, `access` and `allowJobs` instead of arbitrary operations.
There is no separate pairing handshake or artifact-reference API yet. incur
provides the typed CLI/MCP entry point. See the current README and desktop
external-tools documentation for the exact shipped contract. Published 0.1.0
still contains only the older run bridge.

## Decision to implement next

Create an opt-in external session whose lifetime belongs to the desktop, with
a narrowly defined metadata/job API. Reuse the normal native vault-agent
conversation path. CLI, stdio MCP and provider plugins should be clients of
this common service. A vendor's connected-computer feature can carry a mobile
request to one of those local clients before an irori-operated relay is needed.

## Connection and authorization

The person creates a connection in irori and selects a workspace, explicit
vault IDs, operations and permitted native-agent access. A server-owned grant
contains `id`, `label`, `workspaceId`, `scopeIds`, `operations`, creation time
and revocation state. A label such as “Claude Desktop” is an installation label,
not proof of the calling vendor's identity.

Pairing is initiated through the desktop's own UI and completed by a local
adapter. The desktop confirms the request and writes the resulting capability
to private user state. Grant creation, scope changes and revocation belong to
HostAPI operations reachable by the desktop UI, not the external HTTP API.

Use a versioned, loopback-only transport with a non-secret discovery descriptor
containing protocol version, address and instance ID. Authenticate subsequent
requests with a credential outside the URL. Keep the current `IRORI_COMMAND`
run bridge separate. Do not enable browser-origin access as a side effect of
adding local HTTP, and do not create a public listener for local integration.

The grant constrains API targets and requested operations. It does not create
an OS sandbox for a native CLI agent: that process retains irori's existing
provider permission model and user-account boundary. The connection UI must
make the selected agent access meaningful to the person.

## Initial API

All routes below are proposed. The first service exposes no arbitrary argv,
HostAPI dispatcher, shell command, provider credential or global conversation
history endpoint.

| Route | Meaning |
| --- | --- |
| `GET /v1/info` | Negotiated version, this grant's capabilities, selected workspace and vault metadata |
| `POST /v1/jobs` | Accept a task for an explicitly granted local vault and return a job ID promptly |
| `GET /v1/jobs/<id>` | Get an owned job's state and retained result |
| `POST /v1/jobs/<id>/cancel` | Accept a cancellation request for an owned job |

Submission takes `scopeId`, `task` and `requestKey`. The server chooses the
workspace, provider settings, access mode and a new dedicated conversation
from the grant and irori's configuration. A caller cannot select an existing
conversation or add a more privileged role to its request.

For example, the proposed request body is:

```json
{
  "scopeId": "selected-vault-id",
  "task": "Update the project plan with the decision supplied in this task.",
  "requestKey": "caller-generated-key-for-this-intent"
}
```

The normal reply is an accepted job snapshot, not the completed agent answer:

```json
{
  "version": 1,
  "job": {
    "id": "server-generated-job-id",
    "state": "accepted",
    "scopeId": "selected-vault-id"
  }
}
```

Use a durable `(grantId, requestKey)` mapping and a fingerprint of the accepted
input. Repeating the same input returns the original job; reusing a key with
different input is a conflict. Once a request may have been accepted, the
client resolves that intent rather than blindly submitting a new task.

## Job lifetime and results

Persist the job record and ownership before scheduling the provider start.
Dispatch asynchronously so configuration review does not hold the submission
response open. Record `conversationId` and `runId` when available and finalize
the result on the run's terminal event.

States include `accepted`, `starting`, `running`, `awaiting_user`, `succeeded`,
`failed`, `cancel_requested`, `cancelled` and `interrupted`. Mark `awaiting_user`
only from an observed approval/question or an instrumented native review
dialog; an unexplained delay is not proof of a permission prompt.

Disconnecting a CLI/MCP request leaves accepted work running. Cancellation
returns acceptance promptly and settles asynchronously through `cancelRun`.
Do not put status/cancel requests behind a queue blocked by job completion or
a confirmation dialog. First-party desktop controls can inspect all jobs;
external clients can inspect or cancel only their grant's jobs.

Keep a bounded final answer, outcome and selected-vault artifact references
in the job record. A conversation's window of events is not a complete durable
result store. Do not send provider transcripts or account state as a status
response. Questions needing a person initially point them to irori's existing
approval UI; answering those prompts remotely is a subsequent capability.

The initial service needs irori running. On restart, recover ownership and
completed results, and mark unfinished work `interrupted`; do not silently
rerun it. Window reload and shutdown currently cancel native runs, so either
preserve that behavior with an explicit interrupted result or add tested
origin-aware lifecycle handling before claiming survival across reload.

## Reuse the existing application services

Inspected irori revision:
`40f478193111c13484a195f1ba0cf1962cd210ee`.

- `src/agents/service.ts`: `createConversation`, `startAccepted`,
  `conversation`, `cancelRun` and the event callback provide the ordinary
  native-agent path. `startHanded` can run without an internal holder too, but
  brings hand-off semantics rather than an ordinary external conversation.
- `src/host/main.ts`: preserve `canStartAgent`, provider/configuration review,
  normal workspace context and native permission handling when constructing
  an external job. Add visible external origin to the conversation metadata.
- `src/host/agent-setup.ts`: existing setup mutations remain useful for later
  explicitly scoped operations, not as a blanket initial external API.
- `src/domain/types.ts` and `src/domain/host-requests.ts`: add the small desktop
  UI boundary for creating/listing/revoking grants; filesystem/process work
  remains behind HostAPI.

Two existing contexts are particularly unsuitable as external authorization:
`handedScopes` does not filter every setup read/mutation, while `context.vault`
enables an idle-check exception intended for the vault agent's own run. Global
`list`/`sessions`, vault removal and workspace/routine operations need individual
scope handling before being offered externally. The first API therefore uses
filtered metadata and dedicated jobs rather than forwarding every command.

Also, `queueMessage` stores messages while the renderer normally calls
`startNextQueued`. It does not by itself provide a background executor. Start
a dedicated conversation directly for the first job service; add a scheduler
only when queuing is implemented and verified.

## Implementation acceptance

- With no internal agent request active, a paired client receives only the
  granted metadata and can submit, inspect and cancel its native vault job.
- Cross-grant jobs and unselected vaults are inaccessible; request fields
  cannot broaden scope or change the provider access mode.
- A lost submission response followed by the same request key produces one
  conversation/run. A mismatched retry is rejected.
- Start/configuration review, permission waits and cancellation cannot block
  status polling. Existing desktop approval behavior remains observable.
- Provider completion, startup failure, cancellation, reload and restart all
  produce retained, honest outcomes rather than a permanently running job.
- A stand-in provider verifies protocol/state behavior in disposable vaults.
  Real provider execution and vendor-client installation are reported as
  separate acceptance checks with their actual authorization and environment.
