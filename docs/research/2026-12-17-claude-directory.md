# Claude directory publication for irori

**Later portal evidence.** The [installation and eligibility guide](../CLAUDE-DIRECTORY.md)
records the validation of `6d44958`. The portal requires a Verified
organization to list this local server. The research below predates that
validation and the repository marketplace.

Checked on 2026-12-17 JST against Anthropic's developer documentation. This
report targets discovery and installation inside Claude, rather than a file
the person imports manually. No portal draft, submission, account connection
or vendor installation was performed. The authenticated portal was not
inspected; its workflow below comes from the public specification.

## The publication route

The current directory accepts **plugin bundles** and **remote MCP connectors**.
New MCPB desktop-extension listings are no longer accepted. A local MCP server
must be part of a plugin bundle. A paid Claude account can submit without
joining a partner program; Team/Enterprise roles and the submitting
organization determine eligibility and listing ownership. The portal is
[claude.ai/directory/manage](https://claude.ai/directory/manage).
[Publication overview](https://claude.com/docs/directory/publish).

For a plugin, connect a GitHub account with repository write access, identify
the repository, plugin folder and tracked branch/tag, and validate that source
commit in the portal. The repository must be public before publication.
Listing details come from the manifest/README; submission also asks about data
handling, contact information and compliance acknowledgments. Each published
version is checked. GitHub webhooks or scheduled checks detect later source
updates. A custom marketplace is useful for testing but does not itself place
irori in the default searchable directory.
[Plugin submission](https://claude.com/docs/plugins/submit).

## Discovery and execution are separate

| Installed component | Documented execution | Consequence for irori |
| --- | --- | --- |
| Plugin skills | Chat, Cowork and Code | Teach the vault workflow; they need functioning tools |
| Plugin command-based local MCP | Code and Cowork sessions running on the person's computer; skipped by Chat | Reuse the local CLI where its filesystem/network namespace reaches the desktop descriptor and loopback service |
| Remote MCP connector | Connected through the supported connector surfaces | A public connection still needs a route to the person's authorized vault host |

Cowork skips a server that requires a `user_config` value with no default; it
does not show that setup prompt. Code can prompt. Account plugin sync does not
make the local machine or its credentials available to cloud conversations.
[Platform matrix](https://claude.com/docs/plugins/platform-support).

Separately, Cowork's help describes web/mobile access to local connectors
through an open Desktop app. This does not establish that a directory plugin's
command server automatically joins that bridge. Duet can delegate to Code or
Cowork, providing another route to test. Neither behavior is accepted as
working irori integration without a real-client check.
[Cowork across surfaces](https://support.claude.com/en/articles/15520349-use-claude-cowork-on-web-desktop-and-mobile),
[Duet delegation](https://support.claude.com/en/articles/17631495-get-started-with-claude-duet).

## What a public plugin needs

Use a dedicated folder with `.claude-plugin/plugin.json`, `.mcp.json`, skills,
README, license and every file needed to run its server. The directory obtains
that folder from GitHub, not the release's MCPB. Loaded symlinks, submodules
and LFS pointers are unsuitable. Use fixed, auditable execution paths and
dependencies. A README needs at least 40 prose words. More than 512 files,
non-media files over 256 KiB, or an embedded MCPB can trigger a policy hold;
these are distinct from blocking validation errors. Package launchers also
have exact-version, lockfile and publisher-verification constraints. Do not
assume an `npx ...@latest` bootstrap will pass.
[Plugin checklist](https://claude.com/docs/plugins/pre-submission-checklist).

The policy requires a clear privacy explanation for collected user data or
remote services, support contacts, documentation and three working examples.
Provide disposable sample data for review, never the person's actual vault.
Describe what reaches Claude and, for optional jobs, the selected native
provider. Avoid collecting unrelated Claude history or memory.
[Directory policy](https://support.claude.com/en/articles/13145358-anthropic-software-directory-policy).

## Current implementation and measured gaps

Snapshot: CLI `30ad797` (0.3.0, [PR #8](https://github.com/DeL-TaiseiOzaki/irori-cli/pull/8)),
paired desktop `a16b5b3` (0.3.56, [PR #483](https://github.com/DeL-TaiseiOzaki/irori/pull/483)).

- Existing typed CLI/MCP operations, grants, saved-text reads, CAS writes and
  native jobs can be reused. No new vault API is needed for local packaging.
- The builder produces an MCPB and a **ChatGPT** ZIP. There is no Claude
  plugin folder. Compiled `dist` and dependencies are ignored in Git and
  assembled only in task/release artifacts: adding a manifest alone leaves
  the directory's source checkout without a runnable server.
- The existing MCPB needs Node and connection-file pickers. A plugin needs a
  compatible runtime and deterministic, explicitly granted connection setup
  that actually works on each advertised surface.
- Archive inspection found 1,145 files and seven non-media files over
  256 KiB. This measures the current MCPB payload, **not** a submitted plugin;
  unpacking it wholesale would exceed the checklist's normal review limits.
- Actual `tools/list` showed no per-tool title on any of the ten tools.
  Read/write hints are already appropriate. Add individual `mcp.title`
  values and assertions on the wire output before a connector submission.
- No real Claude plugin installation, portal validation, reviewer access or
  cross-device acceptance is recorded. Names and publisher eligibility have
  not been checked inside the portal.

Evidence is in [the builder](../../scripts/package-integrations.mjs),
[Claude MCPB manifest](../../integrations/claude-desktop/manifest.json),
[typed tools](../../src/incur-cli.ts), [loopback client](../../src/desktop.ts),
and [package tests](../../tests/integration-packages.test.mjs).

## Delivery sequence

1. Add a Claude plugin source folder and reproducibly generated, auditable
   runtime that is present in the public tracked source. Keep desktop vault
   consent, default metadata-only grants and revocation. Review runtime size,
   Node availability and connection discovery before promising one-step use.
2. Add tool titles and validate the actual packaged tools. Test discovery,
   saved reads, an authorized Knowledge update, draft/version conflicts and
   revocation in the real advertised Claude surface with disposable vaults.
   `claude plugin validate` is a local check; the portal performs additional
   checks and remains an acceptance gate.
3. Prepare the listing, privacy/support material and three examples: discover
   granted vaults, find/read a sourced decision, and save an agreed Knowledge
   note. Confirm the long-term publisher organization before submission.
4. For direct cloud storage access, build a remote MCP connector with OAuth
   2.0 and a separately authorized device/host transport, or prove a supported
   vendor Desktop/delegation route. The existing loopback bearer API is not a
   public endpoint. A remote connector needs HTTPS, public documentation,
   privacy/support material and real Claude tool testing; submit it separately
   and pair the plugin if using that route.
   [Connector submission](https://claude.com/docs/connectors/building/submission),
   [tool review criteria](https://claude.com/docs/connectors/building/review-criteria).

Do not label a local-only listing as direct Duet/cloud access. Do not create a
token-discovery scan or publish the loopback descriptor to bridge the gap.
Public listing, account ownership and policy acknowledgments remain explicit
publication actions after the working package and listing are reviewable.
