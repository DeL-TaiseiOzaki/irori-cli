# Plan 002: incur CLI and desktop-owned jobs

Date: 2026-12-16. Status: implemented; review and CI tracked by the paired PRs.
Repositories: `irori` and `irori-cli`, with independent
feature branches and pull requests. This plan implements the local boundary
from [proposal 001](../proposals/001-external-desktop-session.md).

## Observable result

A person creates an external-tool connection in irori, chooses a workspace,
local vaults and whether native-agent work is allowed. An external local tool
can inspect that grant, submit a task while no internal irori agent is
running, retrieve its result and cancel its own job. irori shows the origin
and uses the usual native agent, Schema, configuration review and permissions.

Use [wevm/incur](https://github.com/wevm/incur) as the CLI framework, pinned to
`0.12.1`. Its typed commands provide help, JSON schemas, `--llms`, stdio MCP
and installation helpers. Transport and job authorization remain explicit
irori code. Keep v0.1 run-bridge commands working for existing scripts.

## Implementation sequence

1. **Desktop contract and persistence (irori).** Define strict connection/job
   inputs and a versioned metadata/job HTTP API on `127.0.0.1`. Persist
   server-owned grants, tokens, idempotency keys and bounded results in
   private device data. Export private connection descriptors for local
   clients. Validate grant ownership on every request; reject browser origins.
2. **Native conversation adapter (irori).** Reuse `AgentService` under the
   selected workspace and normal start guard. Bind a new conversation before
   starting its provider so early events cannot be lost. Attribute its title
   to the external connection. Return submission acceptance promptly;
   permission waits must not block polling or cancellation. Cancel late
   starts after revocation and isolate a previous app-service generation.
3. **Settings and visibility (irori).** Add Settings → External tools, explicit
   local-vault selection, opt-in job permission, native CLI/access selection,
   revocation and recent job outcomes. Never send tokens to the renderer.
4. **Typed clients (irori-cli).** Migrate command discovery/output/MCP to incur;
   implement `info` and `jobs start/get/wait/cancel`. Require a stable request
   key, support named or absolute private descriptors, bound reply sizes and
   deadlines, and bind each MCP process to its startup connection. Preserve
   legacy argv forwarding separately from the MCP tool set.
5. **Verify integration and document deployment.** Test auth, grant scope,
   duplicate/conflicting requests, early completion, cancellation, persistence
   failure, restart recovery and capacity. Exercise a real `AgentService`
   using a protocol stand-in and disposable vault; exercise actual incur MCP
   over stdio. Run both repositories' required build/tests and the affected
   Electron settings smokes. Open one feature PR in each repository.

Steps 1–3 and 4 can be developed independently against the fixed wire contract.
Step 5 verifies their joined behavior. The implementation is ready for review
only after those checks; a successful wrapper invocation alone is insufficient.

## Lifetime and limits

The desktop, rather than an internal agent run, owns the grant. Its descriptor
is refreshed on app restart, so clients reread it for each operation. Accepted
work outlives a CLI/MCP disconnect; cancellation is a separate operation.
Completed results survive restart. Shutdown/recovery marks unfinished work
`interrupted` and never resumes it automatically. Existing window reload
cancellation still applies to native runs.

This slice starts dedicated local-vault jobs directly, with at most eight
active external jobs and 2,000 retained records. It has no scheduler or offline
queue. A result is bounded to 65,536 characters; the normal native conversation
holds the fuller history. The grant narrows the API target, while the native
CLI retains its usual OS permissions. Human questions and permissions are
answered in irori.

## Desktop and Personal-agent rollout

- Local shell/agent: install this CLI build, create a connection, run `info`,
  then submit/get/wait a disposable task.
- Local MCP-capable desktop: configure the installed Node executable and
  `dist/main.js --connection <name> --mcp`. Verify the five typed tools before
  attempting real work. No unpublished npm package is required.
- Claude Desktop and ChatGPT Desktop: use that stdio MCP entry point where
  supported; packaged `.mcpb` and ChatGPT plugin installers are separate
  distribution work. This implementation does not change either app's settings.
- Duet/Dots: a vendor-connected local task can invoke this same CLI on the
  irori computer. Confirm delegated-task tool availability on a real device;
  desktop-local MCP does not establish mobile/cloud availability.
- A cloud-only connector, remote transport, public listener and offline
  delivery remain subsequent work. See [INTEGRATIONS](../INTEGRATIONS.md).

Real provider execution and vendor-client installation are separate acceptance
checks requiring the person's environment and authorization. Fixture checks
must be described as fixture checks, never as proof of those integrations.
