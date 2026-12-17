# Install irori in Claude

## Add the irori-tools marketplace

1. Open **Customize → Plugins → Add → Add marketplace** in Claude.
2. Choose **Add from a repository** and enter `DeL-TaiseiOzaki/irori-cli`.
   Use the repository root. Claude reads the [marketplace catalog](../.claude-plugin/marketplace.json)
   there and finds the plugin folder itself.
3. Select `irori` in **irori-tools**. If your organization restricts
   marketplaces or local servers, check its policy with the owner.
4. Set up the connection below, then open a local Cowork task or a Claude
   Code session. Ask which irori vaults are available. Confirm only the
   selected vaults appear, then search and read a saved test note.

Claude Code also supports a one-step install from the repository:

```text
/plugin install irori --marketplace DeL-TaiseiOzaki/irori-cli
```

Users first add this source to browse the plugin. Searching Anthropic's
default directory alone will not find it. See [Use plugins in Claude](https://support.claude.com/en/articles/13837440-use-plugins-in-claude)
and [Create a marketplace](https://code.claude.com/docs/en/plugins/create-marketplace).

## Source and artifact

The catalog points to `./integrations/claude-plugin`, which contains the
manifest, local MCP entry, `/irori:vaults` skill and server. Regenerate the
committed server from the exact release source and lockfile when it changes.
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

A plugin installed on the claude.ai account syncs into Cowork, cloud and
terminal Claude Code sessions as `irori@synced`. In a cloud session the
command server starts on the cloud computer. It finds no descriptor there
and cannot reach the person's loopback service. On 2026-12-17 an
account-uploaded 0.3.0 copy behaved this way in an Anthropic-hosted cloud
session: the skill loaded, and the server exited at the Node version check
under the image's default Node 22. Started with the image's Node 24, it
listed all ten tools and `irori_info` reported a missing connection.
[Synced plugins](https://code.claude.com/docs/en/plugins/loading#plugins-synced-from-claude-ai).

[Remote Control](https://code.claude.com/docs/en/remote-control) is the
documented way to use a session on the person's computer from claude.ai/code
or the Claude mobile app. The session keeps running locally with its MCP
servers, so the plugin can reach irori through it. The computer must stay
awake with Claude Code running; Team and Enterprise owners must enable the
feature. This route has not yet been tested with irori.

For Duet, its help says it can message a Claude Code session on the
person's computer, possibly after limiting the chat to trusted devices. It
does not say whether that session's plugin tools are available. Verify that
route, or implement a separately authorized remote connector/device
transport. Directory installation alone is not that transport. This plugin
does not add a relay, remote listener, OAuth service or offline delivery.
[Duet delegation](https://support.claude.com/en/articles/17631495-get-started-with-claude-duet).

## Public directory eligibility

Portal validation of `integrations/claude-plugin` at `6d44958` reported
**3 blocking findings, 6 marked Will be refused and 7 warnings** for a
publisher without Verified organization status. Local validation had passed.
The portal blocked the local MCP server, restricted files and fields outside
the permitted lists. The server uses a Node command in `.mcp.json` and
requires the bundled JavaScript in `server/`. The original folder also
contains about 2.5 MB of non-image files, above the reported 500 KiB
community limit. Removing the server would remove all ten vault and job
tools. The icon notice needs no action.

Pause that submission. A paid account can open the form. The local server
requires **Verified organization** status. In the [developer portal](https://claude.ai/directory/manage)
go to **Submissions → Help and appeals → Request verified**. A request needs
a paid plan and a proven domain. Anthropic reviews the request. This is
separate from the badge on a connector. See [Publish to the directory](https://claude.com/docs/directory/publish).

If the organization is verified, revalidate the plugin folder against the
intended commit. Review any remaining command, credential or download
findings by file and line. The original report excerpt did not identify all
six refusal locations. The bundled CLI includes general package management
helpers. Their presence alone does not establish what the scanner flagged.
Keep the private desktop descriptor and its token on the device. Never paste
them into the application form, chat or plugin configuration. The project
marketplace does not clear portal findings or confer verification.

For a public cloud connector, design a separately authorized HTTPS service,
authentication and device transport. The local endpoint cannot serve as
the public URL. A standalone skill can help draft text but cannot supply
irori vault access on its own. New MCPB directory submissions are closed.

## Checks before a public submission

After establishing eligibility, use **Plugin bundle** and select
`integrations/claude-plugin` in the portal. Check the publisher and
repository write access.

1. Regenerate the committed runtime from the exact source/lockfile; check
   its reproducibility, contained files, licenses and size limits. Build and
   inspect the release ZIP from that same source.
2. Run `claude plugin validate` on the repository and the plugin folder.
   Test installation in a separate Claude Code profile. In the portal,
   resolve blocking and refusal findings and select **Re-validate** after
   each source revision. The portal has additional checks and runs a
   security scan after submission.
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
