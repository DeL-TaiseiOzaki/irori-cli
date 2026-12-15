# irori-cli contributor contract

irori-cli is an independent TypeScript repository. It is a client of irori's
desktop job service and existing run-scoped command bridge; irori owns command
parsing, host operations, vault scope, confirmations and agent execution. Do not duplicate those operations
or import irori's Electron application into the distributed CLI.

When working inside dev-irori, follow its workspace AGENTS.md and shared agent
configuration. Create a feature branch before implementation, run `npm run
build` and `npm test`, then push and open a pull request against `main`. Leave
the pull request open unless merging is authorized. This repository has no
automatic npm publication.

Keep bridge URLs and connection files out of Git, logs and reports. Tests use
disposable fixtures, never the person's vaults or provider accounts. Set
`IRORI_CLI_TEST_ROOT` to the task's work folder when the containing workspace
provides one; the standalone fallback is `contents/work/tests/`. No fixtures
go in the system temporary folder. `npm run test:irori` needs a local irori
checkout and tests its bridge with disposable data; it never runs a model.

Read `docs/ARCHITECTURE.md` before changing transport or connection storage.
Use [PROGRESS.md](PROGRESS.md) for the latest session checkpoint and remaining work.
Update the README when changing the CLI contract. Communicate in Japanese;
write code, technical documents and commit messages in English.
