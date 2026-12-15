# Vendored Agent Plugins schemas

These unmodified Agent Plugins 1.0.0 schemas were retrieved on 2026-12-16:

- `plugin-1.0.0.json`: https://agent-plugins.org/schemas/1.0.0/plugin.schema.json
- `mcp-1.0.0.json`: https://agent-plugins.org/schemas/1.0.0/mcp.schema.json

Upstream: https://github.com/agentplugins/agent-plugins-spec. Its
[licensing notice](https://github.com/agentplugins/agent-plugins-spec/blob/01193ad39587f071ecb811f0b472c8a22c0fb840/LICENSE.md)
assigns schemas and software material to Apache License 2.0. The unchanged
license is included in [LICENSE](LICENSE). No upstream root NOTICE file was
present at retrieval. These schemas are build-time validation inputs and are
not bundled with the desktop runtime payload.

The packager validates them offline with the pinned `@cfworker/json-schema`
development dependency. The specification's additional command/path rules are
validated separately: https://agent-plugins.org/specification#stdio.

MCPB validation uses the pinned official `@anthropic-ai/mcpb` development tool
and its versioned 0.3 schema, rather than another copied schema. Runtime and
user-configuration fields follow https://github.com/modelcontextprotocol/mcpb/blob/main/MANIFEST.md.
