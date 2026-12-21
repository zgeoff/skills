# Agent Guidelines

This repo holds every agent skill of the zgeoff GitHub account. Write each skill for a reader in
another repo: invent each example, and never use a term that only one repo uses. Hand back a pull
request into `main` with green CI. When it changes a skill, a README or a file under `docs/`, fill
in the `## Checks` section of the PR description, as [Skill pull requests](#skill-pull-requests)
says.

Never open a pull request in another repo to deliver your change: this rule covers each agent that
works in this repo. No repo of the owner keeps a copy of these skills. The owner installs them on
each machine, and boxxy installs the skills each job needs, at the commit that its rules pin. Anyone
else installs them with `npx skills add zgeoff/skills`.

## Required reading

Read the copies in this repo, never an installed copy. An installed copy may be out of date, and the
file you edit may be the one that changes the rules.

- Before you write or edit any prose, read [docs-writing](skills/docs-writing/SKILL.md).
- Before you write or edit a skill, also read [skill-writing](skills/skill-writing/SKILL.md).
- Before you check a skill change, read [deslop](skills/deslop/SKILL.md) and
  [cold-read](skills/cold-read/SKILL.md). You run both in the "Check it" section of skill-writing.

## Repo structure

```text
skills/<name>/      one skill per folder: SKILL.md, plus any references/ and helper scripts/ it uses
scripts/            the repo's own checks and CI step scripts, each with its test
```

A Claude Code hook refuses an edit of a skill's `SKILL.md`, or of a file under its `references/`,
until the session loads `skill-writing`, `docs-writing` and `deslop`. `.claude/skill-gate.json`
holds that rule, and `.claude/skills` links to `skills/`, so the hook finds the three skills. Run
`bun install` before you edit a skill: while the hook's package, `@zgeoff/skill-gate`, is missing,
the hook refuses every edit.

Name each skill's folder after the `name` in its frontmatter: the skills CLI, `npx skills`, finds a
skill at `skills/<name>/SKILL.md`. Keep `SKILL.md` out of the repo root, because the CLI reads a
root `SKILL.md` as the repo's only skill.

Run `bun x @zgeoff/chex skill skills/<skill>` to check one skill. A repo that installs the skills
keeps them under `.agents/skills/`, and the skills give paths there. This repo keeps the same files
under `skills/`.

## Local and CI runs

Work in a git worktree, and run `bun install` once in it. That installs the pre-commit hook, which
runs oxfmt on the staged files and rewraps each Markdown paragraph at 100 columns. Write each
paragraph as one line, and let the hook wrap it.

Run these from the repo root. The scripts that [.github/ci.yml](.github/ci.yml) lists, the first
three, run on each pull request and each push to `main`:

```bash
bun run format:check
bun run check
bun run test
bun run check:docs
```

`bun run check` runs the search-scope check. `bun run check:docs` runs the
[`@zgeoff/chex`](https://github.com/zgeoff/tools/tree/main/packages/chex) docs checks, which the
shared `checks` job of [zgeoff/tools](https://github.com/zgeoff/tools) runs on its own, so
`.github/ci.yml` never lists it. `bun run test` runs the test beside each script in a skill's
`scripts/` folder and in the root `scripts/` folder.

`.github/workflows/pr.yml` and `main.yml` call the shared workflows of zgeoff/tools, each pinned to
a commit. This repo takes no repo sync, so bump those pins by hand.

The search-scope check fails each GitHub search that filters by a person, such as with `author:`,
`--involves` or `commenter:`, and names no owner. That person's login also opens PRs in other orgs,
so such a search returns them. Add an `owner:`, `user:`, `org:` or `repo:` qualifier, or the
`--owner`, `--repo` or `-R` flag, to the same command. The check skips `gh pr list` and
`gh issue list`, because each searches only the current repo. In a skill, take the owner from the
caller, such as `owner:<owner>`, where `<owner>` is the account or org the caller names. Any repo
can install a skill, so a skill never writes in an owner of its own.

## Skill pull requests

When your pull request changes a skill's `SKILL.md`, or a file under its `references/`, do every
step in the "Check it" section of [skill-writing](skills/skill-writing/SKILL.md). Run
`bun run check:docs` in place of the chex command in step 1 of "Check it". Build the PR description
from [the PR template](.github/PULL_REQUEST_TEMPLATE.md), and fill in its Checks section as step 4
of "Check it" says.

Give the whole pull request one cold read, across the files the `cold-read` skill names, and one
deslop, across every skill and doc it changes. When it changes a skill, the steps of "Check it"
cover its READMEs and docs too. When it changes a README or a file under `docs/` and no skill, run
the checks, the cold read and the deslop that [docs-writing](skills/docs-writing/SKILL.md) asks for,
and fill in the Checks section the same way.

A pull request that changes no skill, no README and no file under `docs/` needs only green CI:
delete the template's Checks section.

## Commits and pull requests

Work on a branch, and open a pull request into `main`.

Write each commit message and each PR title as a Conventional Commit in the imperative mood, such as
"add X", never "added X". Use the skill's folder name as the scope, or `skills` for a change to
several skills. Write `chore(deps)` for a dependency update. For any other change outside a skill,
such as to CI or AGENTS.md, leave the scope out. Never add attribution lines.
