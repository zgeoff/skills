# AGENTS.md template

Copy the template below into `AGENTS.md` at the repo root, and replace each placeholder but
`<goal>`, which waits for the owner as the note below the table says. Keep the headings, their order
and each line with no placeholder. Every repo of the owner shares them, so an agent finds the same
rule in the same place in each repo.

| Placeholder       | What goes there                                                                                            |
| ----------------- | ---------------------------------------------------------------------------------------------------------- |
| `<repo>`          | the repo's name                                                                                            |
| `<purpose>`       | what the repo is for, in one clause, such as "a CLI that renames photos by the date they were taken"       |
| `<overview>`      | a link to the doc that explains how the parts fit, such as `[the overview](docs/architecture/overview.md)` |
| `<project-skill>` | a `project-<name>` skill of the repo; give each its own row, or delete the row when it has none            |
| `<shared-skill>`  | the shared skill that the project skill sits beside, such as `testing`                                     |
| `<adds>`          | what the project skill adds or replaces, such as "the repo's test lanes and stand-ins"                     |
| `<goal>`          | one of the repo's 4 or 5 goals, each on its own line; see the note below the table                         |
| `<folder>`        | each folder at the top two levels, with a line on what it holds                                            |
| `<related-tests>` | the repo's command that runs the tests of a change, such as `bun run test:related`                         |

Write the goals with the owner, and commit only a goal the owner has agreed word for word. Every
agent that works in the repo steers by them. In each goal, say what someone can do with the project.
In the first goal, use the owner's own words for what the project is. Until the owner agrees the
goals, leave the `<goal>` line as it is.

When the repo has no `docs/` yet, delete the sentence that names `<overview>`. Put a rule of the
repo's own about code, tests, docs or CI in a `project-<name>` skill beside the shared skill on that
topic. Add a section after `## Commits and pull requests` only for a rule that fits no skill, such
as a rule about the repo's hosts.

````markdown
# Agent Guidelines

This repo is <repo>, <purpose>. Read <overview> to see how its parts fit. Hand back a pull request
into `main` with green CI.

## Vision

Aim every design, build and review decision at these goals:

- <goal>

## Required reading

The rules a task needs are not repeated here. Load the skill for the work before starting it. The
shared skills come from your agent's own install. This repo's project skills are in
`.agents/skills/`, and `.claude/skills` links to that folder.

| Skill             | Load before                                                                 |
| ----------------- | --------------------------------------------------------------------------- |
| `code-style`      | writing, reviewing, or renaming any TypeScript                              |
| `testing`         | designing, writing, or reviewing tests                                      |
| `docs-writing`    | writing or editing any committed prose: `docs/`, READMEs, this file, skills |
| `ci-design`       | adding, changing, or reviewing a workflow, a job or a step                  |
| `skill-writing`   | writing or editing a skill                                                  |
| `cold-read`       | checking a skill you wrote or changed, before its PR                        |
| `deslop`          | editing the prose of a skill you wrote or changed, before its PR            |
| `<project-skill>` | the same, beside `<shared-skill>`: <adds>                                   |

Change a shared skill in [zgeoff/skills](https://github.com/zgeoff/skills), never here. Put a rule
of this repo's own about code, tests, docs or CI in a `project-<name>` skill beside the shared skill
on that topic. Before you write a design or a decision record, load the `design-docs` skill.

When you write or edit a skill of this repo's own, such as a project skill:

1. Load the `skill-writing`, `cold-read` and `deslop` skills.
2. Do every step in the "Check it" section of the `skill-writing` skill. In its last step, tick the
   Deslop and Cold read lines of the PR template's `## Checks` section, each with the short hash of
   the commit you checked, and leave the chex line for CI.

## Repo structure

<repo> is one Bun workspace.

```text
<folder>/        <what it holds>
  <folder>/      <what it holds>
```

## Packages

- Every external version lives once, in the root `workspaces.catalog`. A package writes `"catalog:"`
  for an external dependency and `"workspace:*"` for an internal one.
- Pin exact versions, with no `^` or `~` ranges. `bun add` saves exact versions; apply the same rule
  to hand-written edits.

## Commands

- Rerun the test files you're working on by naming them. The pre-push hook runs the related tests of
  the files you push, so don't run `<related-tests>` by hand first. Leave folders, lanes and whole
  suites to CI, because on a small host they are slow and can time out tests your change didn't
  break.
- `bun run format` fixes formatting.
- lefthook fixes the staged files before a commit. Before a push, it runs the chex baseline, which
  lints the files you changed, typechecks the packages they change, runs their related tests and
  runs the docs checks. Fix what it reports. Run the docs checks when a skill you load says to.
- A bare `bun run lint` or `bun run typecheck` refuses outside CI. To check your work before a push,
  lint named files with `bun run lint <file>...`, or run `bun run typecheck` in one package's
  folder.
- Leave `bun run lint:full`, the type-aware lint, to CI. It can run out of memory on a small host.

## Commits and pull requests

- Every change reaches `main` through a pull request from its own branch. Open it with the repo's
  pull request template.
- Write each commit message and PR title as a Conventional Commit in the imperative mood, such as
  "add X". A squash merge makes the PR title the commit subject.
- Write the subject in lower case, file names included, such as `docs: update agents.md`. commitlint
  and the PR-title check reject a capital letter.
- Never add attribution lines, such as co-author trailers or generator notes.
````

Write `CLAUDE.md` beside it as one line:

```markdown
See @AGENTS.md for project guidelines.
```
