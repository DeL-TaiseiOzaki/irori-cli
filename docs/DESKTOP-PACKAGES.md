# Local desktop packages

The 0.3 source installer packages wrap the same incur CLI and its ten stdio
MCP tools for vault discovery, saved files and optional native-agent jobs.
They contain compiled JavaScript and locked production dependencies, but no
Node executable, connection descriptor, token or developer-specific path.
Nothing is downloaded when the MCP server starts.

File tools require irori 0.3.56 preview 1 or later, running on the same computer, and
Node `^24.15.0 || >=26.0.0`. Node 25 is outside that baseline. These packages
do not establish mobile access or replace a vendor's connected-computer setup.
The 0.3 packages are not yet published. Published 0.2.0 packages contain five
metadata/job tools and require irori 0.3.54 preview 1 or later.

These artifacts are for local installation. Anthropic's current directory no
longer accepts new MCPB desktop-extension listings; searchable distribution
requires a Claude plugin bundle, with a separately submitted remote connector
if used. See [the directory publication research](research/2026-12-17-claude-directory.md)
for requirements and the current implementation gaps.

## Build the artifacts

From a checkout with development dependencies installed:

```sh
npm run build
npm run build:integrations -- --out /absolute/path/to/task-work/bundles
```

The builder's default output is `contents/work/integrations/` in this
repository. In a containing workspace, use its task-specific work directory.
It installs production dependencies from the lockfile with install scripts
disabled, keeping staging files, npm cache and temporary files in the selected
output directory. `--offline` reuses a populated build cache; a fresh cache
needs network access during the build.

Existing named archives are refused. Use a new task directory for a new
release build, or remove only the two earlier archives before reusing its
cache. Unrelated files in the output folder are preserved.

Outputs:

| Artifact | Purpose |
| --- | --- |
| `irori-jobs-0.3.0.mcpb` | Claude Desktop local extension |
| `irori-chatgpt-0.3.0.zip` | Generic local ChatGPT/Agent Plugins package |

Build these from the exact release source when distributing them. Do not put
connection files into either artifact. Packaging is independent of installing
into a person's desktop client: the builder does not change client settings.

## Claude Desktop

1. Install a supported Node version and the matching irori desktop.
2. In irori **Settings → External tools**, create a connection. Select its
   workspace and local vaults, explicitly choose file access, and optionally
   enable native-agent jobs. Existing connections retain no file permission. Note
   the private connection file location shown in settings.
3. Import the `.mcpb` using Claude Desktop's local extension installation
   workflow. Select the compatible Node executable and that connection file
   in the extension's required settings. The file stays on this computer;
   neither its contents nor its token belongs in a chat.
4. Enable the extension, inspect `irori_info` and `irori_vaults_list`, and read
   a saved file in a disposable vault. Test an authorized Knowledge note write
   with its read hash or create mode. For a native job, review its dedicated
   conversation in irori.

The manifest uses version 0.3, `${user_config.node_path}` as its command, and
`${__dirname}/server/start.cjs` with `--connection-file` and `--mcp` as its
arguments. It does not assume Claude's bundled Node meets irori-cli's baseline.
See the [MCPB manifest specification](https://github.com/modelcontextprotocol/mcpb/blob/main/MANIFEST.md)
and [Claude local extension setup](https://support.claude.com/en/articles/10949351-getting-started-with-local-mcp-servers-on-claude-desktop).

## ChatGPT Desktop local work

1. Install a supported Node version that the desktop's local execution
   environment can find on `PATH`. A successful terminal check alone does not
   establish the GUI client's environment.
2. In irori's standard desktop profile create a connection with the exact ID
   **`irori-chatgpt`**. Choose its local vaults, file access and whether jobs are
   permitted separately.
3. Extract the ZIP and register the package using the host's documented local
   marketplace workflow. Follow the current [plugin packaging instructions](https://developers.openai.com/plugins/build/plugins)
   for installation into that host; this repository does not edit its settings.
4. In a local desktop task, inspect `irori_info` and `irori_vaults_list`, then
   search/read a disposable Knowledge note and try an authorized write.
   Native-job permissions and questions are answered in irori.

The Agent Plugins 1.0 package declares that it needs a local executor. Its MCP
entry uses bare `node`, `${PLUGIN_ROOT}/server/start.cjs`,
`--connection irori-chatgpt --mcp`, and `${PLUGIN_ROOT}` as its working folder.
The private descriptor is found by the CLI's existing storage rules. The
package carries no machine-specific path or credential.

Portable MCP configuration permits a bare executable or a plugin-relative
command; an absolute Node path or `${PLUGIN_ROOT}` in `command` is not portable.
The argument and working-folder placeholders are supported. See the
[Agent Plugins stdio specification](https://agent-plugins.org/specification#stdio).

For a custom irori data profile whose descriptors are elsewhere, use the
[manual local MCP configuration](../README.md#mcp-and-agent-discovery) with an
explicit `--connection-file`. This generic ZIP does not provide a file picker.
Public local-MCP submissions have separate eligibility requirements; building
this ZIP does not publish or approve a plugin. See
[desktop-only distribution](https://developers.openai.com/plugins/deploy/desktop-only).

## What validation establishes

Manifest/schema validation, archive inspection and stdio MCP fixture checks
establish package structure, the Node guard and the bundled execution path.
They do not establish Claude's real file-picker behavior, ChatGPT Desktop's
GUI `PATH`, marketplace installation/caching, or a real provider task.

Before claiming vendor acceptance, install each package in the actual desktop,
check all ten tools, search/read and save a disposable Knowledge note, then
submit a disposable-vault job if enabled, answer any native question in irori
and retrieve the result in the originating thread. Duet/Dots delegation
to that computer is another check; a desktop-only plugin is not automatically
available to mobile/cloud threads. See [INTEGRATIONS](INTEGRATIONS.md).
