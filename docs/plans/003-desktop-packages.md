# Plan 003: self-contained local desktop packages

Date: 2026-12-16. Owning repository: irori-cli. This is the next local
installation slice after [plan 002](002-incur-desktop-jobs.md), implemented
on `feat/desktop-integration-bundles` with the earlier CLI feature as a
dependency. It does not broaden the desktop HTTP API or its grants.

## Intended result

Build a Claude Desktop MCP bundle and a generic ChatGPT local plugin ZIP
using the existing incur server. Include compiled CLI code and exact locked
production dependencies. The MCP entry point performs no install/download
and exposes the same five tools under its configured desktop grant.

## Sequence

1. Add a shared CJS launcher that checks Node `^24.15.0 || >=26.0.0` before
   importing the existing CLI. Unsupported Node versions fail on stderr.
2. Add the MCPB 0.3 manifest with required Node-executable and connection-file
   settings. Select a supported local Node rather than assuming the host's
   bundled runtime is suitable.
3. Add Agent Plugins 1.0 plugin/MCP manifests and a small usage skill. Use a
   portable bare `node` command, plugin-root argument/cwd placeholders and
   the fixed private connection name `irori-chatgpt`. A standard irori profile
   can discover that descriptor without embedding a local path.
4. Build from compiled source and `npm ci --omit=dev --ignore-scripts` in an
   owned staging folder. Keep staging/cache/temp below the selected task
   output. Validate official schemas and portable-command semantics; preserve
   unrelated output files and refuse replacing existing named artifacts.
5. Extract generated artifacts and exercise their actual stdio entry points:
   initialize, list five tools and call info against a disposable loopback
   descriptor. Check the runtime guard, invalid output/manifest paths, archive
   contents and failure cleanup. Run the CLI build/tests and open a feature PR.

## Distribution and acceptance

The source package still has version 0.2.0 while it remains unpublished.
Coordinate the two CLI PRs before its first release, attach the two installer
artifacts beside the CLI tarball, and include all digests in SHA256SUMS. Build
release assets again from the exact clean merged source; task artifacts from
a dirty feature checkout are candidates only.

This builder creates files; it never installs into a person's desktop client.
Actual Claude file selection/launch, ChatGPT GUI PATH and marketplace caching
remain real-device checks. So do native-provider execution and Duet/Dots
connected-computer delegation. Remote connectivity and offline delivery remain
outside this slice. Custom-profile ChatGPT setup uses manual MCP configuration
with an explicit connection-file path.

See [desktop packages](../DESKTOP-PACKAGES.md) for the setup flow and primary
format references.
