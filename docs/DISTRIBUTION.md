# Distribution

irori-cli is distributed as a compiled npm tarball attached to a GitHub
Release in this repository. The package requires Node.js. Version 0.1 has no
runtime dependencies; the 0.2 and 0.3 packages depend on pinned incur,
which npm resolves during installation. Installing a release tarball does not
require an npm registry account.
There is no automatic release or registry publication workflow.

Claude users can add this repository as the **irori-tools** marketplace.
Its catalog at `.claude-plugin/marketplace.json` points to
`integrations/claude-plugin/`. The plugin version comes from that folder's
manifest. A marketplace update can reach users independently of a CLI release,
so raise the plugin version when releasing an update.

The default directory blocked this local plugin at validation for an
unverified publisher. A ZIP, an MCPB or a marketplace catalog does not
change that decision. Check [directory eligibility](CLAUDE-DIRECTORY.md)
before planning a submission.

## Prepare a release

1. Merge the reviewed changes into `main` after the Linux, macOS and Windows
   checks pass. Leave feature branches on GitHub.
2. Check out the exact merged commit with a clean worktree. Confirm that
   `package.json` and `package-lock.json` declare the intended version. A
   subsequent release needs a new version committed through a pull request;
   do not replace an existing tag or asset.
3. Install development dependencies with `npm ci`. Run `npm pack
   --pack-destination <task-work-folder>`; its `prepack` script compiles the
   distributable. Run `npm test` against that build. When a local irori
   checkout is available, run `IRORI_SOURCE=<checkout> npm run test:irori` for
   real bridge transport compatibility with a disposable handler.
4. Install the tarball into a disposable prefix with `npm install --prefix
   <fixture> --omit=dev <tarball>`. Run the installed executable's `--version`
   and `--help` commands. Inspect the archive to ensure it includes `dist/`
   and excludes credentials, connection files, fixtures and dependencies.
5. Regenerate the committed Claude plugin server with
   `npm run build:claude-plugin` and check it with `npm run check:claude-plugin`.
   Include any reviewed runtime change in the release source before tagging;
   the directory source must be runnable without ignored build files.
   Build all three integration artifacts from that same exact source with
   `npm run build:integrations -- --out <task-work-folder>/desktop`. See
   [DESKTOP-PACKAGES](DESKTOP-PACKAGES.md) for requirements and real-device gates.
   Inspect/verify the generated MCPB, ChatGPT ZIP and Claude plugin ZIP; exclude staging,
   cache, descriptors or credentials in a release.
6. Create `SHA256SUMS` beside the assets with the tarball, MCPB and both ZIP
   hashes and filenames. Attach all four artifacts and that checksum file.
   Prepare release notes stating what works, required desktop compatibility and connection scope,
   the exact source commit, verification performed and the install command.

Keep generated files and release trials in the containing workspace's task
work folder, or `contents/work/release/` in a standalone checkout. Never use
user vaults or real provider runs for these package checks.

## Publish and verify

Create `v<version>` at the exact verified commit, attach the tarball, local
desktop artifacts and `SHA256SUMS`, then publish the release. For example, from this repository:

```sh
gh release create v<version> <tarball> <mcpb> <chatgpt-zip> <claude-plugin-zip> <SHA256SUMS> \
  --target <full-commit-sha> --title 'irori-cli <version>' \
  --notes-file <release-notes-file>
```

Download the published assets into another disposable folder, verify their
checksum against the locally tested tarball, and install the downloaded
tarball. Confirm the installed version and help again. Confirm the release
tag resolves to the verified source commit and that `main` checks passed.

The published install command for 0.2.0 (metadata and native jobs only) is:

```sh
npm install --global https://github.com/DeL-TaiseiOzaki/irori-cli/releases/download/v0.2.0/irori-cli-0.2.0.tgz
```

The 0.3 source adds file tools paired with irori 0.3.56 or later. Do not replace
this install URL with a 0.3 URL until that release and its assets exist.

When the workspace pin needs updating after a merge, do it in dev-irori's own
pull request with `git submodule update --remote irori-cli`. Package releases
belong here; dev-irori itself publishes nothing.

## Future registry publication

Publishing the unscoped `irori-cli` name to npm requires confirming the name
and the publishing account's ownership or access. Use an existing authorized
account or trusted-publishing setup; do not change accounts or credentials
incidentally. GitHub Release publication does not imply npm registry
publication, and the README should identify the actual available route.
