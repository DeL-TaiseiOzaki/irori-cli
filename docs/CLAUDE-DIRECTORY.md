# Claude directory plugin

The Claude plugin in `integrations/claude-plugin/` is the source package for
searchable distribution of irori's local vault tools. It contains a Claude
manifest, MCP entry, `/irori:vaults` skill, setup/privacy documentation,
license and a generated JavaScript server. It is **not yet a directory
listing**. No publisher account, name availability or portal approval is
implied by the files in this repository.

## Source and artifact

The directory reads a plugin folder from a public tracked GitHub repository.
It does not install the GitHub Release's MCPB or reach into this repository's
ignored `dist/` and `node_modules/`. The committed server payload must be
regenerated from the exact release source and lockfile when it changes.
Everything the MCP entry runs stays within the plugin folder. Generated code
is auditable JavaScript; startup performs no dependency installation.
The generated `server/runtime/BUILD.json` records input hashes using canonical
UTF-8/LF text, making source verification independent of checkout line endings.

The integration builder also packages that folder as a Claude plugin ZIP for
testing and release artifacts. Testing the ZIP and installing from the
directory are different acceptance checks. Existing Claude Desktop MCPB and
ChatGPT ZIP artifacts remain available for their own entry points. See
[desktop packages](DESKTOP-PACKAGES.md) for the artifact command and filenames.

## First connection

The `.mcp.json` entry runs `node` with
`${CLAUDE_PLUGIN_ROOT}/server/main.mjs`. A compatible Node executable must be
available to the local MCP host on `PATH`: `^24.15.0 || >=26.0.0`.

The server is bound to the existing named desktop connection **`irori-claude`**.
The person creates it in irori **Settings → Agents → External tools**, choosing
the workspace, local vaults, file permission and optional native jobs. The
plugin creates no grant and scans no credentials. Tool arguments cannot switch
connections. For custom device profiles, explicitly set
`IRORI_CLI_CONFIG_DIR` in the local MCP host's environment; no descriptor or
secret belongs in the plugin source, archive or conversation.

The manifest declares only the network host `127.0.0.1`. This describes the
plugin's intended loopback connection; it does not enforce a network sandbox
or create reachability to another computer.

The skill uses the same ten typed tools as the CLI. It teaches vault discovery
and source references, saved reads, Knowledge-only search, hash-checked
Knowledge Markdown writes, draft preservation and optional jobs whose native
permissions/questions remain in irori. See the
[plugin README](../integrations/claude-plugin/README.md) for setup, examples,
troubleshooting and the Privacy Policy.

## Execution support

Claude's documented loader starts plugin command-based MCP servers in Claude
Code and in Cowork sessions running on the person's computer. Ordinary chat
does not start that server. A synced skill may therefore appear without its
local tools. The actual process also needs the filesystem/network access to
that computer's descriptor and loopback service; a cloud or sandbox computer
does not inherit them from the plugin.
[Platform support](https://claude.com/docs/plugins/platform-support).

For Duet or direct cloud use, verify a supported vendor Desktop/delegation
route or implement a separately authorized remote connector/device transport.
Directory installation alone is not that transport. This plugin does not add
a relay, remote listener, OAuth service or offline delivery.

## Publication and remaining acceptance

New MCPB desktop-extension listings are no longer accepted by Claude's
directory. The relevant submission is **Plugin bundle**, from
[the developer portal](https://claude.ai/directory/manage), using this
repository and `integrations/claude-plugin` as the plugin path after the
reviewed source is merged. Confirm the long-term publisher organization and
repository write access before making that submission.
[Publication overview](https://claude.com/docs/directory/publish).

Before submission:

1. Regenerate the committed runtime from the exact source/lockfile; check
   its reproducibility, contained files, licenses and size limits. Build and
   inspect the release ZIP from that same source.
2. Validate the plugin locally with `claude plugin validate` and in the portal.
   The local validator is a schema check, while portal validation adds
   directory requirements, name checks and subsequent security scanning.
3. Install in each advertised real Claude surface using disposable vaults.
   Check the ten tools, their titles/hints, discovery/read/search, authorized
   create/update, stale hashes, unsaved drafts, missing/readonly grants and
   revocation. Native-provider execution is a separate authorized check.
4. Prepare a public privacy-policy URL and verified contact/support details,
   review the actual data handling answers and test access, and submit three
   working examples. The plugin README supplies local setup/privacy text and
   synthetic examples, not completed publisher verification or approval.
5. Submit the final commit for review and confirm that the listing's supported
   surfaces match actual tool execution. Keep subsequent versions aligned with
   the tracked source and the directory's validation process.

[Submission checklist](https://claude.com/docs/plugins/pre-submission-checklist),
[plugin submission](https://claude.com/docs/plugins/submit), and the
[dated research](research/2026-12-17-claude-directory.md) give the detailed
requirements and the distinction between local and cloud routes.
