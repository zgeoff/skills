---
name: repo-standard
description:
  "Sets up a repo the way the zgeoff repos are set up: a Bun workspace on the shared configs from
  zgeoff/tools, the checks and hooks, the agent files, the GitHub settings and ruleset, repo-sync,
  Renovate, and an npm release through OIDC, in the order you do them, with a check after each step.
  Load it before you create a repo for the owner, before you bring an existing repo up to the
  standard, and for 'set up a new repo' or 'scaffold a CLI'."
---

# Repo standard

Set up a repo the way every repo of the owner is set up, or bring an existing repo up to it. Copy
only from this skill and the files it links. Copy no other file from an older repo: each older repo
carries leftovers that aren't part of the standard. Do the steps in order, because a later step
needs what an earlier one made, and run each step's check before a step that depends on it. When a
check fails, fix the cause and run the check again. When only the owner can do a step, such as the
Renovate App install, ask them, go on with the steps that don't depend on it, and list it in your
reply.

The owner reads your reply to see what's done and what waits on them. Hand back the repo's URL, the
pull requests you opened, the result of each check, and each step you skipped or left to the owner,
with its reason.

When a step sends you to another skill or doc, follow it for that step, then come back here for the
next step.

## Key rules

- [Start the repo](#start-the-repo): a public MIT repo, scaffolded on your machine, with its first
  commit straight to `main`.
- [Workspace and package](#workspace-and-package): Bun pinned twice, the gates in `bunfig.toml`, and
  a workspace with one catalog, even for one package.
- [Checks and hooks](#checks-and-hooks): the shared configs from zgeoff/tools, the six scripts CI
  runs, and the chex baseline.
- [Agent files and docs](#agent-files-and-docs): `AGENTS.md` and `CLAUDE.md` from the template, and
  a README by the docs-writing rules.
- [Push the first commit](#push-the-first-commit): every check passes on your machine first.
- [GitHub settings](#github-settings): squash merges only, auto-merge on, merged branches deleted.
- [Sync and updates](#sync-and-updates): wire repo-sync with the tools runbook, then add Renovate.
- [The ruleset](#the-ruleset): require `pr / checks` once the synced `pr.yml` is on `main`.
- [Release and publish](#release-and-publish): release-please, a release pull request that the
  release job merges below 1.0.0 and you merge at 1.0.0 or above, and an OIDC publish.

## References

- [Files](./references/files.md): the content of each config file the first three steps write.
- [AGENTS.md template](./references/agents-md.md): writing `AGENTS.md` and `CLAUDE.md`.
- [GitHub](./references/github.md): the settings commands and the ruleset.
- [Release](./references/release.md): the release config, the `main.yml` jobs and the order of the
  first publish.

## Start the repo

1. Pick the repo's name, `<repo>`, and the package's npm name, `@<scope>/<name>`. Ask the owner when
   either isn't given.
2. Create the repo as public, with no template, README or licence from GitHub. You add each file
   yourself:

   ```bash
   gh repo create <owner>/<repo> --public --clone
   ```

   Expect: an empty clone in `<repo>/`.

3. Add the MIT licence as `LICENSE` at the root, and the `.gitignore` that
   [Files](./references/files.md#root-files) gives.

An empty repo has no `main` to branch from and no ruleset yet, so build the first commit in the
clone and push it straight to `main`. Every later change goes through a pull request.

To bring an existing repo up to the standard, skip both Start the repo and
[Push the first commit](#push-the-first-commit). Run each other step's check, and fix what fails in
a pull request.

## Workspace and package

Make the repo a Bun workspace, even when it holds one package. Every repo of the owner is a
workspace with one version catalog in the root `package.json`, so a second package costs no change
of shape. Put the package in `packages/<name>/`.

1. Pin Bun in `.bun-version` and in `packageManager` in the root `package.json`, to the same
   version.
2. Write `bunfig.toml` with the content in [Files](./references/files.md#bunfigtoml): the isolated
   linker, exact versions, a 7-day `minimumReleaseAge`, and the first-party excludes, which you list
   by hand. `chex dependency-gates` reads `bun.lock`, so it lists nothing until the first install.
3. Write the root `package.json` and the package's `package.json` with the fields in
   [Files](./references/files.md#packagejson). Put each dependency's version in the catalog, and
   write `catalog:` in the package.
4. Ship the CLI as TypeScript source: point `bin` at `src/cli.ts`, and start that file with
   `#!/usr/bin/env bun`. Build to `dist` only when the CLI must run under Node, with a `build`
   script that bundles with `--target node`.
5. Write `tsconfig.base.json`, the root `tsconfig.json` and the package's `tsconfig.json` with the
   content in [Files](./references/files.md#tsconfig). Define `typecheck` only in the root
   `package.json`: it checks the whole repo in one run of `tsrs --fast`.
6. Write `lefthook.yml` as [Files](./references/files.md#lefthookyml) gives, before the first
   `bun install`. The install runs lefthook, which writes a sample `lefthook.yml` when the repo has
   none.
7. Run `bun install`, then `bun x @zgeoff/chex dependency-gates`, and add each package it lists, as
   [First-party packages](../ci-design/references/dependency-exceptions.md#first-party-packages) in
   ci-design says.

Check: `bun x @zgeoff/chex dependency-gates` passes, and `bun packages/<name>/src/cli.ts --help`
runs.

## Checks and hooks

Install each shared config with the line in its README in zgeoff/tools, and write its config file as
[Files](./references/files.md#tool-configs) gives:

- [`@zgeoff/oxfmt-config`](https://github.com/zgeoff/tools/blob/main/packages/oxfmt-config/README.md),
  in an `oxfmt.config.ts` that spreads it;
- [`@zgeoff/format-codemod`](https://github.com/zgeoff/tools/blob/main/packages/format-codemod/README.md),
  which runs after oxfmt;
- [`@zgeoff/oxlint-config`](https://github.com/zgeoff/tools/blob/main/packages/oxlint-config/README.md),
  extended from `.oxlintrc.json`. Its install line adds `@stylistic/eslint-plugin`, which the shared
  config loads;
- [`@zgeoff/commitlint-config`](https://github.com/zgeoff/tools/blob/main/packages/commitlint-config/README.md),
  extended from `commitlint.config.js`.

Then:

1. Define the scripts that CI runs: `audit`, `deadcode`, `format:check`, `lint:full`, `typecheck`
   and `test`. Define `lint` too, for a quick lint with no type check. CI runs `lint:full`, the
   type-aware lint, once `.github/ci.yml` lists it, in [Sync and updates](#sync-and-updates). Take
   each command from [Files](./references/files.md#packagejson).
2. Take the pre-push baseline from chex with
   [Taking the baseline from chex](https://github.com/zgeoff/tools/blob/main/docs/runbooks/downstream-repo-setup.md#take-the-chex-baseline)
   in the tools runbook. It adds the baseline to your `lefthook.yml`, and adds `check:docs`. The
   baseline holds no commit-msg hook and no pre-commit fixer, so keep the ones your `lefthook.yml`
   already runs.
3. Set up the tests with `bun x rig init`, as the [testing](../testing/SKILL.md) skill says.
4. Load testing, write the package's first unit test, and `git add` it. `bun run test` fails until
   git tracks a unit test, so commit this one with the scaffold.

Check: `bun run format:check`, `bun run lint:full`, `bun run typecheck`, `bun run deadcode` and
`bun run test <file>` pass. Pass the first test's path as `<file>`, because rig refuses to run the
whole suite outside CI, where it can be slow. `bun run test` passes in CI once the repo's CI
workflow runs it.

## Agent files and docs

1. Load [docs-writing](../docs-writing/SKILL.md). Copy the template in
   [AGENTS.md template](./references/agents-md.md) into `AGENTS.md`, fill in each placeholder that
   the template says to fill, and write the one-line `CLAUDE.md` it gives.
2. Write the root README and the package's README by its README rules. When the repo publishes one
   package, add the published-package sections to both. Copy `LICENSE` into the package folder: npm
   packs only the files in that folder.

Check: `bun run check:docs` passes, and `bun x @zgeoff/chex prose AGENTS.md` passes.

## Push the first commit

Commit the scaffold as `chore: set up the workspace`. The commit-msg hook runs commitlint.

The pre-push hook can't pass on an empty remote: `chex commits` and `chex local-paths` find no
branch on the remote to compare with. Run each check from [Checks and hooks](#checks-and-hooks) and
[Agent files and docs](#agent-files-and-docs) by hand, then push with the hooks off:

```bash
LEFTHOOK=0 git push -u origin main
```

Check: `git log origin/main --oneline` shows the one commit.

## GitHub settings

Allow squash merges only, turn on auto-merge, and delete each branch on merge, with the commands in
[GitHub](./references/github.md#repo-settings). Allow no other merge type: a squash makes the pull
request title the commit subject, and CI checks that title as a Conventional Commit.

Check: the command's output shows each setting.

## Sync and updates

1. Follow
   [Setting up a downstream repo](https://github.com/zgeoff/tools/blob/main/docs/runbooks/downstream-repo-setup.md)
   in the tools runbook, on the path the owner chose: central sync, or a caller workflow in the
   repo. For a caller workflow, set the repo's two secrets with the guarded commands in
   [GitHub](./references/github.md#repo-sync-secrets). In the `include` list of that path, opt in to
   `workflow-pr`, `workflow-audit-fix`, `knip-runner` and `hook-start`. The sync pull request brings
   `pr.yml`, the PR template, `socket.yml` and `.editorconfig`. Add `.github/ci.yml` holding
   `scripts: [deadcode, format:check, lint:full, typecheck, test]`.

2. Opt in to the agent hooks and the knip runner with the runbook's "Enable agent hooks" and "Enable
   the knip runner" sections.
3. Add `renovate.json` with only `{ "extends": ["github>zgeoff/tools"] }`, and ask the owner to
   install the Renovate GitHub App on the repo. Renovate skips a repo without both.

An open pull request that predates `pr.yml` on `main` can lack `pr / checks`. Run
`gh pr update-branch <number> -R <owner>/<repo>` on each one that does.

Check: the sync pull request merged, and `pr / checks` passed on it.

## The ruleset

Add the ruleset in [GitHub](./references/github.md#the-ruleset) only after the synced `pr.yml` is on
`main`. A ruleset that requires `pr / checks` before then blocks every pull request, because nothing
reports that check.

Require a pull request and the check `pr / checks`. Also require `breaking-change / breaking-change`
when the repo publishes an API, and `verify / gate` when it uses feature verdicts, as
[ci-design](../ci-design/SKILL.md#jobs) says. Do not require an up-to-date branch, and give nobody a
bypass.

Check: `gh api repos/<owner>/<repo>/rulesets` lists one active ruleset.

## Release and publish

Load [npm-publish](../npm-publish/SKILL.md) before this step: it owns the first publish and trusted
publishing. Then follow [Release](./references/release.md) to add the release config and the release
and publish jobs in `main.yml`, in the order that keeps the trusted publisher from expiring.

Set the release job's `merge` input by the repo's version, and set `merge: false` before you release
1.0.0. Below 1.0.0, set `merge: true`, and the release job merges each release pull request once its
checks pass. With `bump-minor-pre-major`, a breaking change below 1.0.0 bumps only the minor
version, so no release there needs to collect breaking changes. At 1.0.0 or above, set
`merge: false` and merge each release pull request yourself, as the owner's instructions allow, so
one major release can hold several breaking changes.

Check: `npm view @<scope>/<name> version` prints the version CI released.

**Reply:** the repo's URL; each pull request you opened; each step's check and its result; each step
you skipped or left to the owner, with its reason.
