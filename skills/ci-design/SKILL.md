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
- [Workflow files](./references/workflow-files.md): writing a `pr.yml` with jobs of its own, a
  `main.yml`, a release job or the `release` environment; calling a reusable workflow; giving a
  `workflow_run` job a secret or write access.

## Principles

Judge every workflow, job, step and check against these. Record each departure, with its reason, in
the repo's project-ci-design skill.

1. Add a job, a step, a script, a test or a check only for a failure you can show: one that keeps
   happening in the run or release history, or one you can reproduce that would ship untested code,
   leak a credential or lose data.
2. Put the fast checks that catch most failures on the pull request, and the slow ones on `main`.
3. Ship the commit and the build that CI tested. Never rebuild for a release.
4. Fail a job only when its own work fails, so each failure points at the work that broke. A job
   never fails over another run's work, such as an older release.
5. Give each job only the access it uses, and keep credentials away from code that doesn't need
   them.
6. Never let a job delete or roll back what a person or another run published.
7. Build each repo's workflows and checks from the shared workflows, templates and checks, and never
   rewrite a shared check inside a repo.

## Workflow lint

- After you change a workflow, run `bun x @zgeoff/chex workflows` and fix every warning. CI stays
  green on a warning.

## Jobs

Each repo has two workflows: `pr.yml` runs on each pull request, and `main.yml` on each merge, once
a day and on dispatch. In a repo with no jobs of its own, never edit `pr.yml`:
[repo-sync](https://github.com/zgeoff/tools/blob/main/docs/architecture/repo-sync.md) copies it from
zgeoff/tools and overwrites your change. A repo that opts in to `workflow-pr` gets
[this template](https://github.com/zgeoff/tools/blob/main/sync/src/workflow-callers/pr-checks.yml),
which reads `.github/ci.yml`. For any other opt-in, find the template in the
[sync manifest](https://github.com/zgeoff/tools/blob/main/sync/manifest.json).

- Add CI work as a package script, and name it under `scripts` in `.github/ci.yml`. With no
  `scripts` key, the shared
  [`checks.yml`](https://github.com/zgeoff/tools/blob/main/.github/workflows/checks.yml) runs
  `format:check`, `lint`, `typecheck`, `deadcode` and `test`, each one `package.json` defines. An
  empty list runs none. A name that `package.json` lacks fails the run.
- List under `scripts` each package script that your pre-push hook runs, unless the script runs only
  shared checks, so CI catches a push that skipped the hook.
- Leave out `audit`, any script that repeats a shared check, such as `prose`, and the slow-test
  scripts `test:e2e`, `test:browser`, `test:docker`, `test:host` and `test:agent-sdk`. `checks.yml`
  runs the shared checks in every repo, `audit` only when the repo has a `package.json`, and fails
  the run on any of these names.
- Put a job in `main.yml`, never in `pr.yml`, when it runs on a runner other than a GitHub-hosted
  `ubuntu-*` x64, needs KVM or a VM, builds an image or a binary that ships, runs an end-to-end
  matrix, or would push the pull request past 5 minutes. Keep such a job on the pull request, as a
  job of its own, only when its history shows failures that no other job caught. See
  [Where each test runs](../testing/references/slow-tests.md#where-each-test-runs) for what each
  test script runs.
- In a repo with jobs of its own, such as a Rust build, write `pr.yml` from
  [Workflow files](./references/workflow-files.md#a-pryml-with-jobs-of-its-own). Use one job per
  kind of setup, such as Bun, Go or a browser, never one per check: every job shares the account's
  runner pool.
- Require `pr / checks` in the `main` ruleset. Also require `breaking-change / breaking-change` in a
  repo that publishes an API, and `verify / gate` in a repo that uses feature verdicts. Require no
  job of `main.yml`.
- Never require a branch to be up to date before merge. The main run tests the merged tree.

Find the repo's test budget, the cap on the median time of the scripts step in `checks`, in the
Facts table of its project-ci-design skill. With none, skip the rules that use it. Measure times as
[Run times](./references/run-times.md) says. `pr-gate` warns when a pull request's jobs run past 5
minutes. Shard tests only when the repo is over its test budget.

## The main run

Write `main.yml` from [Workflow files](./references/workflow-files.md#a-mainyml). It runs
[`pick-tests.yml`](https://github.com/zgeoff/tools/blob/main/.github/workflows/pick-tests.yml),
`checks.yml`, the repo's slow tests, and on a push, the `release` job.

- Give each slow-test job an entry under `slow-tests` in `.github/ci.yml`: `run-when-changed:` with
  every path the test reads, `always`, or `daily`. See the table in
  [Workflow files](./references/workflow-files.md#a-mainyml) for when each runs.
- Make each job that builds an image or a binary that ships `always`.
- To see slow-test results before a merge, run `gh workflow run main.yml --ref <branch>`. A dispatch
  with no `tests` skips the `daily` tests: name a daily test with `-f tests='<job>'` to run it.

```yaml
# .github/ci.yml
slow-tests:
  e2e:
    run-when-changed: [src/**, e2e/**]
  image: always
  live-api: daily
```

## Releases

- Publish and deploy only in the `release` job at the end of `main.yml`, in the `release`
  environment, which admits `main` alone. Keep every production credential in that environment.
  Write the job and the environment from
  [Workflow files](./references/workflow-files.md#the-release-job). Call a reusable workflow that
  publishes from a job of its own, because GitHub runs it only as a whole job, and set the
  environment inside it.
- Ship the current version from any push run that passes, when it isn't out yet. Never ship it only
  from the run of the release commit: GitHub can replace that run in the queue, and one failure then
  blocks every later release.
- Ship the bytes a slow-test job built and the run tested. Never build them again in the release.
- Never restore a cache in a release job: a branch can write the cache it would read.

## Timeouts

- Set `timeout-minutes` on every job that runs steps. GitHub refuses it on a job that calls a
  reusable workflow.
- Give each slow-test job 20 minutes. Once its tests have stayed within the job's own budget, from
  the project-ci-design skill, for a week of main runs, give it twice that budget plus the job's
  median time outside its tests.
- Set `timeout-minutes` in `.github/ci.yml`, the limit on the scripts step, to twice the test budget
  plus the scripts' median time outside the tests. Keep it under 25: `checks.yml` stops the whole
  job at 30 minutes. With no budget, leave it out, for the default of 20.
- On a job you write that runs no tests, set twice its median time, and at least 5 minutes.

## Step scripts

- Keep each `run:` to one plain command, with no shell `if`, loop, `&&`, `||`, `;`, pipe or
  `${{ }}`. Pass an expression's value through `env:`.
- Write the script in TypeScript under `scripts/<job>/`. Run it as `bun run --silent ci:<name>`,
  from a package script such as `"ci:tag-release": "bun scripts/release/tag-release.ts"`.
- Keep step scripts out of `.github/`: `bun test` skips hidden folders.

## Path filters

Filter a pull-request job only when you can list every path it reads, shared packages, `bun.lock`
and `pr.yml` included. Filter it with a `changes` job, as
[Workflow files](./references/workflow-files.md#a-pryml-with-jobs-of-its-own) shows. Leave `paths`
and `paths-ignore` off the trigger: a workflow that never starts reports no checks, so a required
check in it blocks the merge. In `main.yml`, skip a slow test through `slow-tests`.

## Cancelling runs

- In each pull-request workflow, cancel the older run, and name the workflow in the group so two
  workflows never cancel each other:

  ```yaml
  concurrency:
    group: ${{ github.workflow }}-${{ github.ref }}
    cancel-in-progress: true
  ```

- In a workflow that an edit of a pull request also starts, such as `pr-body.yml`, give the edit
  runs and the push runs groups of their own in place of the group above, as the
  [template](https://github.com/zgeoff/tools/blob/main/sync/src/workflow-callers/pr-body.yml) does,
  so an edit right after a push never cancels the push's run.

- Never cancel a running main run, because a cancelled run leaves that merged commit untested. Queue
  the pushes in one group: GitHub keeps one waiting run per group, and a newer push replaces the
  waiting one, whose commit the newer run then tests too. Give the schedule and each dispatch a
  group of their own, so neither replaces a waiting push run:

  ```yaml
  concurrency:
    group:
      ${{ github.event_name == 'push' && 'main-run-push' || format('main-run-{0}', github.run_id) }}
    cancel-in-progress: false
  ```

- Never cancel a release, deploy or migrate job, because a deploy cut off halfway leaves its target
  half changed. Give it its own group, such as `release`, with `queue: max`.

## Builds

- Build each artifact once per run, and pass it on: an image through the registry, a file through
  `actions/upload-artifact`.
- Never cache a package install, such as `~/.bun/install/cache` or `node_modules`.
  `bun install --frozen-lockfile` is faster than the restore.
- Cache what a compiler or build tool produces, such as Rust's `target/`, through the tool's own
  action. Save it only on `main`. On a pull request or a branch, restore it with the restore-only
  action, so branches never push `main`'s entries out of the 10 GB per repo.
- When a job reads git history, such as tags, check out with `fetch-depth: 0` and
  `filter: blob:none`. When it reads many old files, use `filter: ''` in place of `blob:none`. For a
  diff against the base branch, use `fetch-depth: 2`.

## Dependency exceptions

- When `bunfig.toml` sets `minimumReleaseAge`, give each first-party package an exclude, as
  [First-party packages](./references/dependency-exceptions.md#first-party-packages) says.
- Add a release-age exclude, an override or an audit ignore for a third-party package only for a
  named reason, such as a fix the repo needs. Add it as
  [Dependency exceptions](./references/dependency-exceptions.md) says.
- When a release older than `minimumReleaseAge` holds the fix, lock it as step 2 of
  [Release-age excludes](./references/dependency-exceptions.md#release-age-excludes) says, and add
  no exclude.
- Remove each exclude, override or ignore once it guards nothing. `chex dependency-gates` fails the
  run on an expired exclude, an override that every `bun.lock` range admits, and an ignore that no
  locked package needs.
