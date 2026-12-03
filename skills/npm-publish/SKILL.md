---
name: npm-publish
description:
  Gets a package that is new to npm ready for its first publish, hands the publisher one line to
  run, then sets up trusted publishing (OIDC) so CI publishes every later version with provenance,
  and moves a trusted publisher to another workflow file or environment. Load it before the first
  publish of any package, when a new npm scope or org is needed, when the release job moves to
  another file or environment, and when a CI publish fails with ENEEDAUTH, 404 or 403.
---

# First publish to npm

The publisher publishes each package's first version from their own machine, and CI publishes the
rest through OIDC. npm adds a trusted publisher only to a package already on the registry. The
publisher is the user, or another person the user names, with 2FA on npm. You do the prep. The
publisher runs `npm-first-publish` and answers npm's prompts. To add the trusted publisher later, or
to move it to another workflow file or environment, they run `npm-first-publish trust`. You never
see a token or a one-time code.

You're done when `npm view` finds each package, or you've said which ones still 404, and you've
cleaned up. After a move, you're done when the publisher says `trust --replace` ran without an
error.

Every local check passes, and the first CI release still fails, when someone else owns the scope,
the trusted publisher allows only `npm stage publish`, or the trusted publisher expired before CI
used it.

## Key rules

- [Prep, then hand off one line](#prep-then-hand-off-one-line): you run `check`; the publisher runs
  `npm-first-publish` in their own terminal.
- [Scope and org](#scope-and-org): the publisher creates a free org for a scope nobody holds.
- [Trusted publishing](#trusted-publishing): pass `--trust` only when the first CI release is less
  than 2 days away.
- [Move a publisher](#move-a-publisher): a package has one GitHub publisher, so give the publisher
  one `trust --replace` line to swap it; never run it yourself.
- [Provenance](#provenance): publish a placeholder first, and let CI publish the first real version.
- [Check the publish](#check-the-publish): the `+ <name>@<version>` line proves the publish; never
  publish that package again.
- [Clean up](#clean-up): remove the worktree, and offer `npm logout`.
- [What goes wrong](#what-goes-wrong): each CI publish error and its fix.

## Prep, then hand off one line

[`scripts/first-publish.sh`](./scripts/first-publish.sh) does every step, run as `npm-first-publish`
from `~/.local/bin`. If the link is missing:
`ln -s <skill_dir>/scripts/first-publish.sh ~/.local/bin/npm-first-publish`.

| Command                                                                    | Who runs it                 | What it does                                             |
| -------------------------------------------------------------------------- | --------------------------- | -------------------------------------------------------- |
| `npm-first-publish check <pkg-dir>... [workflow] [--trust] [--env name]`   | you, at the repo root       | Checks, builds, packs, dry-runs. No login. Saves a plan. |
| `npm-first-publish`                                                        | publisher, in a terminal    | Shows the plan, asks once, logs in, publishes, verifies. |
| `npm-first-publish trust <pkg-dir>... [workflow] [--env name] [--replace]` | publisher, at the repo root | Adds the trusted publisher to packages already on npm.   |

`workflow` is the file in `.github/workflows/` whose run starts the publish (for a reusable
workflow, the caller's file); it defaults to `main.yml`. `--env` names the GitHub environment that
the publish job runs in; `check --trust` saves it in the plan. Pass `--trust` only when the first CI
release is less than 2 days away; ask the user when that is.

1. Find each package: every `package.json` under the workspaces without `"private": true`, and the
   release workflow that starts the publish job. `check` stops on a package already on npm.
2. If the code isn't on `main` yet, run from a detached worktree:
   `git worktree add --detach .worktrees/<branch> origin/<branch>`.
3. Run `check` with every package in one call. When it fails, fix the cause through a PR, never by
   editing the package locally. A new commit after `check` stops the publisher's run: check again.
4. Tell the publisher to type `npm-first-publish` in their own terminal. Never run it through your
   shell tool: npm prompts for login and 2FA only on a terminal.
5. When they're done, check the publish and clean up, below.

The script packs with `bun pm pack`, which rewrites `workspace:` and `catalog:` ranges that
`npm pack` ships raw, then publishes the tarball with npm.

## Scope and org

A scope is a user name or an org. `check` reports a 404 when nobody holds it: ask the publisher to
create a free org with that name at <https://www.npmjs.com/org/create>. The publisher's run stops
unless `npm org ls` shows them as a member. A free org publishes public packages only, so the CI
publish needs `"publishConfig": { "access": "public" }`.

## Trusted publishing

- A trusted publisher made after 3 Sep 2026 allows only `npm stage publish` unless made with
  `--allow-publish`; without it CI's `npm publish` fails with ENEEDAUTH. The script passes it.
- An unused trusted publisher expires after 2 days and can't be edited. If the release pipeline
  isn't ready, publish without `--trust` and run `trust` when the first release PR is ready.
- For a reusable workflow, npm checks the caller's file, and both need `id-token: write`.
- `npm trust` needs npm 11.15.0 or later; the script runs it through `npx`. If it fails, add the
  publisher by hand at `https://www.npmjs.com/package/<name>/access`.

## Move a publisher

A package has one GitHub publisher, set to one workflow file and, optionally, one environment. When
the release job moves to another file or into an environment, the old publisher no longer matches
and CI fails with ENEEDAUTH. Hand the publisher this line, to run at the repo root, with the new
file and environment. Name each package folder that npm holds, and leave out each private or
unpublished one, because the script stops at a package npm doesn't know:

```bash
npm-first-publish trust packages/core packages/cli main.yml --env release --replace
```

For each package, the script revokes its other GitHub publishers, then adds the new one. When a step
fails, the script stops, names the package, and prints the line to run again. A rerun skips each
package that already matches, so the line names every package. Without `--replace`, the script stops
and names the publisher that differs.

The script keeps a publisher that matches and can publish. It revokes and adds again one that
matches but can't publish, and it leaves publishers for other providers alone. When the registry
asks for a one-time password to list the publishers, the script asks the publisher to type it.

## Provenance

npm adds provenance to an OIDC publish from a public repo on GitHub-hosted runners. The manual first
version has none, so publish a placeholder such as `0.0.1` and let CI publish the first real one.

## Check the publish

Ask the publisher to paste the `+ <name>@<version>` line and the list under Done. That line proves
the publish. A new package's `npm view` and page can 404 for minutes after the publish. Don't wait
for them, and never publish a package again once it has that line. Run `npm view <name>` before you
hand back, and say so if it still 404s.

## Clean up

The script removes its temporary files whether the run succeeds or fails. When the publisher's run
fails partway, ask them to run `npm-first-publish` again. The script keeps the plan, and publishes
only the packages that aren't on npm yet. After the last publish (and `trust`, if it ran):

1. `git worktree remove .worktrees/<branch>`. If `git -C .worktrees/<branch> status` shows a change,
   it isn't yours: stop and ask.
2. Offer `npm logout`, which revokes the token `npm login` saved, unless more first publishes are
   planned.

## What goes wrong

- **`ENEEDAUTH` in CI:** the trusted publisher is set to another file, environment or repo, or lacks
  `--allow-publish`. The publisher runs `npm-first-publish trust <pkg-dir>... <workflow> --replace`,
  with `--env <name>` when the job uses an environment. When the publisher expired, `trust list`
  shows no expiry, so `trust` finds it matching and leaves it. The publisher runs
  `npx -y npm@latest trust list <name>`, revokes it with
  `npx -y npm@latest trust revoke <name> --id=<id>`, and then runs `npm-first-publish trust`.
- **`E404` or `E403` on the first CI publish:** `npm view <name>`. A 404 means the manual publish
  never happened; otherwise no trusted publisher exists, so run `trust`.
- **`E402 Payment Required`:** a scoped publish without public access; add `publishConfig` through a
  PR.
- **`check` stops on `repository.url`:** it must name the GitHub repo the workflow runs in.
- **`bun publish` in the workflow:** no OIDC support. Publish with npm from Node 24.

**Reply:** each package and version, whether trusted publishing is on, and what's left after the
first CI release: lock the package ("Require two-factor authentication and disallow tokens"; trusted
publishing still works), check the provenance badge, and run `npm audit signatures` in a project
that installs it.
