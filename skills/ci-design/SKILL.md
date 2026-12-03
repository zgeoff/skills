---
name: ci-design
description:
  "Rules for CI in a zgeoff repo: workflows, jobs, test budgets, timeouts, triggers, builds and the
  dependency gates. Load it before you add, change or review a workflow, a job or a trigger, or a
  release-age exclude, override or audit ignore. For how to write tests, load the testing skill.
  Load the repo's project-ci-design skill beside it; where they disagree, the project skill wins."
metadata:
  kind: rule-set
---

# CI design

## References

- [Dependency exceptions](./references/dependency-exceptions.md): adding a release-age exclude, an
  override or an audit ignore for a third-party package.
- [Run times](./references/run-times.md): measuring a median time for the test budget or a timeout.

## Workflow lint

- After you change a workflow, run `bun x @zgeoff/chex workflows` and fix every warning. CI stays
  green on a warning.

## Jobs

Each repo has two workflows: `pr.yml` runs on each pull request, and `main.yml` on each merge, once
a day and on dispatch. In a repo with no jobs of its own, never edit
[`pr.yml`](https://github.com/zgeoff/tools/blob/main/sync/src/workflow-callers/pr.yml):
[repo-sync](https://github.com/zgeoff/tools/blob/main/docs/architecture/repo-sync.md) copies it from
zgeoff/tools and overwrites your change.

- Add CI work as a package script, and name it under `scripts` in `.github/ci.yml`. With no list,
  the shared [`checks.yml`](https://github.com/zgeoff/tools/blob/main/.github/workflows/checks.yml)
  runs `format:check`, `lint`, `typecheck`, `deadcode` and `test`, each one `package.json` defines.
  A name that `package.json` lacks fails the run.
- Leave `audit` and the docs checks out of the list: `checks.yml` runs them in every repo.
- Run each slow test, such as `test:e2e`, `test:browser`, `test:docker`, `test:host` or
  `test:agent-sdk`, as a job of its own in `main.yml`, never in `pr.yml`.
  [Where each test runs](../testing/references/slow-tests.md#where-each-test-runs) says what each
  test script runs.
- In a repo with jobs of its own, such as a Rust build, write `pr.yml` yourself. Call `checks.yml`,
  add your jobs, and end with a job named `pr` that calls `pr-gate.yml` and needs every other job.
  GitHub names the required check `pr / checks` after that job.
- Require `pr / checks` in the `main` ruleset, and no other check from `pr.yml`. `pr-gate` fails
  when a job it needs failed or was cancelled.
- Never require a branch to be up to date before merge. The main run tests the merged tree.

Find the repo's test budget, the cap on the median time of the scripts step in `checks`, in the
Facts table of its project-ci-design skill. With none, skip the rules that use it. Measure times as
[Run times](./references/run-times.md) says. `pr-gate` warns when a pull request's jobs run past 5
minutes.

- Move a script out of `.github/ci.yml` into a `pr.yml` job of its own only when it takes over 60 s
  longer than a job's setup, such as the checkout and `bun install`. Shard tests only when the repo
  is over its test budget.
- Run a heavy check, on a runner other than a GitHub-hosted `ubuntu-*` or with KVM, as a slow test
  in `main.yml`.

## The main run

`main.yml` runs
[`pick-tests.yml`](https://github.com/zgeoff/tools/blob/main/.github/workflows/pick-tests.yml),
`checks.yml`, the repo's slow tests, and on a push, the `release` job. Name it `Main`, the name repo
sync and `audit-fix` look for.

- Give each slow-test job an entry under `slow-tests` in `.github/ci.yml`. Write `run-when-changed:`
  with every path the test reads, `always`, or `daily`. `pick-tests` runs a `run-when-changed` test
  only when a file it names changed since the last passed push run, and runs every test after a
  lockfile, toolchain or workflow change.
- Make each job that builds an image or a binary that ships `always`.
- Give each slow-test job `needs: [pick-tests, checks]` and
  `if: fromJSON(needs.pick-tests.outputs.runs)['<job>']`.
- To see slow-test results before a merge, run `gh workflow run main.yml --ref <branch>`, with
  `-f tests='<job> <job>'` to pick tests.

```yaml
# .github/ci.yml
slow-tests:
  e2e:
    run-when-changed: [src/**, e2e/**]
  image: always
  live-api: daily
```

## Releases

- Publish and deploy only in the `release` job at the end of `main.yml`. Give it the `release`
  environment, which only `main` can use, and keep every production credential in that environment.
- Run the job only on a push, after every other job passed:

  ```yaml
  if:
    ${{ !cancelled() && github.event_name == 'push' && !contains(needs.*.result, 'failure') &&
    !contains(needs.*.result, 'cancelled') }}
  ```

- Ship what a slow-test job built: an image by its digest, a binary checked by its SHA-256. Pack an
  npm package in a job with no credentials, and publish the tarball with
  `npm publish <tarball> --ignore-scripts`.
- Never restore a cache in a release job: a branch can write the cache it would read.

## Timeouts

- Set `timeout-minutes` on every job that runs steps. GitHub refuses it on a job that calls a
  reusable workflow.
- Give each slow-test job 20 minutes. Once its tests have stayed within the test budget for a week
  of main runs, give it twice the budget plus the job's median time outside its tests. With no
  budget, keep the 20 minutes.
- Set `timeout-minutes` in `.github/ci.yml` the same way, for the step that runs the scripts. It is
  20 minutes when absent.
- Set twice the median time on a job you write that runs no tests, and never less than 5 minutes.

## Reusable workflows

- Share steps as a reusable workflow. A composite action fails as one red line, with no step to
  point at.

- In a workflow you write, pin each call of a zgeoff/tools workflow to the latest commit on `main`,
  with the `# main` comment:

  ```yaml
  uses: zgeoff/tools/.github/workflows/<name>.yml@<commit> # main
  ```

- After you write the call, never move its pin by hand. Repo-sync moves each pin in
  `.github/workflows/`, yours included.

## Step scripts

- Keep each `run:` to one plain command, with no shell `if`, loop, `&&`, `||`, `;`, pipe or
  `${{ }}`. Pass an expression's value through `env:`.
- Write the script in TypeScript under `scripts/<job>/`. Run it as `bun run --silent ci:<name>`,
  from a package script such as `"ci:tag-release": "bun scripts/release/tag-release.ts"`.
- Keep step scripts out of `.github/`: `bun test` skips hidden folders.

## Path filters

Filter a pull-request job only when you can list every path it reads, shared packages, `bun.lock`
and the workflow's own file included. Filter it with a `changes` job, and leave `paths` off the
trigger: a workflow that never starts reports no checks, so a required check in it blocks the merge.
In `main.yml`, skip a slow test through `slow-tests` instead.

```yaml
jobs:
  changes:
    uses: zgeoff/tools/.github/workflows/paths-changed.yml@<commit> # main
    with:
      paths: |
        services/api/**
        packages/shared/**
        bun.lock
        .github/workflows/image.yml
  image: # pr-gate counts a skipped job as passed
    needs: changes
    # != 'false', so a failed changes job still runs the image build
    if: ${{ !cancelled() && needs.changes.outputs.changed != 'false' }}
    timeout-minutes: 15
```

## Cancelling runs

- In each pull-request workflow, cancel the older run. Name the workflow in the group, so two
  workflows never cancel each other:

  ```yaml
  concurrency:
    group: ${{ github.workflow }}-${{ github.ref }}
    cancel-in-progress: true
  ```

- Never cancel a main run: a cancelled run leaves that merged commit untested. Queue the pushes in
  one group, and give the schedule and each dispatch a group of their own, so neither replaces a
  waiting push run:

  ```yaml
  concurrency:
    group:
      ${{ github.event_name == 'push' && 'main-run-push' || format('main-run-{0}', github.run_id) }}
    cancel-in-progress: false
  ```

- Never cancel a release, deploy or migrate job: a deploy cut off halfway leaves its target half
  changed. Give the job its own group, such as `release`, with `queue: max`.

## Builds

- Build each artifact once per run, and pass it on: an image through the registry, a file through
  `actions/upload-artifact`.
- Never cache `~/.bun/install/cache` or `node_modules`. `bun install --frozen-lockfile` is faster
  than the restore.
- When a job reads git history, such as tags, check out with `fetch-depth: 0` and
  `filter: blob:none`. When it reads many old files, use `filter: ''` in place of `blob:none`. For a
  diff against the base branch, use `fetch-depth: 2`.

## `workflow_run` triggers

When a job that `workflow_run` starts holds a secret or write access, give the job this `if:`. A
`pull_request` run can hold a fork's code, and a fork's `main` passes a `branches: [main]` filter on
the trigger.

```yaml
if: >-
  contains(fromJSON('["push","schedule"]'), github.event.workflow_run.event) &&
  github.event.workflow_run.head_repository.full_name == github.repository
```

## First-party packages

When `bunfig.toml` sets `minimumReleaseAge`, give each first-party package an exclude. Renovate
bumps each one as soon as it publishes, and `bun install` refuses a release younger than that age.

- Run `bun x @zgeoff/chex dependency-gates`, and add each first-party package it lists to
  `minimumReleaseAgeExcludes`, by its full name, such as `@zgeoff/std`.
- Never write a scope, such as `@zgeoff/*`. Bun accepts it with no warning and lets nothing through.
- Never write a [removal comment](./references/dependency-exceptions.md#release-age-excludes) for a
  first-party package. The
  [audit-fix workflow](https://github.com/zgeoff/tools/blob/main/docs/architecture/dependency-updates.md#the-audit-fix-workflow)
  deletes the exclude of each package a removal comment names, on its removal date.
- Add a missing exclude in a pull request of its own into `main`. Renovate drops a commit you push
  to its branch. Once yours merges, tick the rebase checkbox in each red Renovate pull request.

## Dependency exceptions

- Add a release-age exclude, an override or an audit ignore for a third-party package only for a
  named reason, such as a fix the repo needs. Add it as
  [Dependency exceptions](./references/dependency-exceptions.md) says.
- When a release older than `minimumReleaseAge` holds the fix, lock it as step 2 of
  [Release-age excludes](./references/dependency-exceptions.md#release-age-excludes) says, and add
  no exclude.
- Remove each exclude, override or ignore once it guards nothing. `chex dependency-gates` fails the
  run on an expired exclude, an override that every `bun.lock` range admits, and an ignore that no
  locked package needs.
