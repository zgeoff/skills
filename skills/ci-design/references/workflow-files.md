# Workflow files

Copy these when you write a `pr.yml` with jobs of your own, a `main.yml`, or a release job. Pin each
`zgeoff/tools` call as [Reusable workflows](#reusable-workflows) says. The job names and the made-up
`rust`, `e2e` and `image` jobs are examples: keep the shape, and use your own jobs.

- [A `pr.yml` with jobs of its own](#a-pryml-with-jobs-of-its-own)
- [A `main.yml`](#a-mainyml)
- [The release job](#the-release-job)
- [The release environment](#the-release-environment)
- [Reusable workflows](#reusable-workflows)
- [`workflow_run` triggers](#workflow_run-triggers)

## A `pr.yml` with jobs of its own

```yaml
name: PR
on:
  pull_request:
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true
permissions: { contents: read }
jobs:
  checks:
    uses: zgeoff/tools/.github/workflows/checks.yml@<commit> # main
  changes:
    uses: zgeoff/tools/.github/workflows/paths-changed.yml@<commit> # main
    with:
      paths: |
        Cargo.lock
        crates/**
        .github/workflows/pr.yml
  rust:
    needs: changes
    if: ${{ !cancelled() && needs.changes.outputs.changed != 'false' }}
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps: [...]
  pr:
    needs: [checks, changes, rust] # every other job in the file
    if: always() # the gate must run after a failed or skipped job
    permissions: { contents: read, pull-requests: write, actions: read }
    uses: zgeoff/tools/.github/workflows/pr-gate.yml@<commit> # main
    with: { needs: '${{ toJSON(needs) }}' }
```

- Name the gate's job `pr`: GitHub names the required check `pr / checks` after it.
- List every other job in its `needs`. `pr-gate` judges only the jobs it gets.
- Give only the `pr` job write access. The other jobs run the pull request's code, and keep the
  read-only token.
- List `pr.yml` itself in each `changes` job's paths, so a change to the job reruns it.
- Write `!= 'false'` in the filtered job's `if:`, so a failed `changes` job still runs the job.
  `pr-gate` counts a job skipped for its paths as passed.

## A `main.yml`

```yaml
name: Main # repo sync and audit-fix find the workflow by this name
on:
  push: { branches: [main] }
  schedule: [{ cron: '41 4 * * *' }] # pick your own minute
  workflow_dispatch:
    inputs:
      tests: { type: string, default: '' } # space-separated slow-test job names
concurrency:
  group:
    ${{ github.event_name == 'push' && 'main-run-push' || format('main-run-{0}', github.run_id) }}
  cancel-in-progress: false
permissions: { contents: read }
jobs:
  pick-tests:
    permissions: { contents: read, actions: read } # reads past runs to find the base
    uses: zgeoff/tools/.github/workflows/pick-tests.yml@<commit> # main
    with: { only: '${{ inputs.tests }}' }
  checks:
    uses: zgeoff/tools/.github/workflows/checks.yml@<commit> # main
  e2e:
    needs: [pick-tests, checks]
    if: fromJSON(needs.pick-tests.outputs.runs)['e2e']
    runs-on: ubuntu-latest
    timeout-minutes: 20
    steps: [...]
```

`pick-tests` decides each slow test from its `slow-tests` entry in `.github/ci.yml`:

| Run                                                                                            | A `run-when-changed` test | An `always` test     | A `daily` test       |
| ---------------------------------------------------------------------------------------------- | ------------------------- | -------------------- | -------------------- |
| Push, with a file it names changed                                                             | runs                      | runs                 | skips                |
| Push, with no file it names changed                                                            | skips                     | runs                 | skips                |
| Push that changes a lockfile or a toolchain file, or a workflow beyond its `zgeoff/tools` pins | runs                      | runs                 | skips                |
| Push with no passed push run to compare with, or one that isn't an ancestor of the commit      | runs                      | runs                 | skips                |
| Daily schedule                                                                                 | runs                      | runs                 | runs                 |
| Dispatch with no `tests`                                                                       | runs                      | runs                 | skips                |
| Dispatch with `tests` set                                                                      | runs only when named      | runs only when named | runs only when named |

A push compares with the newest commit whose push run of `Main` on `main` passed, so a test that
failed runs again on the next merge. A name in `tests` that `slow-tests` lacks fails the run.

## The release job

```yaml
release:
  needs: [pick-tests, checks, e2e, image] # every other job in the file
  if: >-
    ${{ !cancelled() && github.event_name == 'push' && !contains(needs.*.result, 'failure') &&
    !contains(needs.*.result, 'cancelled') }}
  environment: release
  concurrency: { group: release, queue: max }
  permissions: { contents: write, pull-requests: write, id-token: write }
  runs-on: ubuntu-latest
  timeout-minutes: 15
  steps: [...]
```

- List every other job in `needs`. A job left out gives no result, so the release can start before
  it ends. A test skipped for its files counts as passed.
- Ship `github.sha`, the commit the run tested.
- Ship what a slow-test job built, and never build it again. Tag an image by the digest its build
  job outputs. Attach a binary after you check the SHA-256 its build job outputs.
- Pack an npm package in a slow-test job with no credentials, and upload the tarball with its
  SHA-256. In the release job, check the SHA-256, then run `npm publish <tarball> --ignore-scripts`.
  Install nothing in the release job.
- Publish every package version that npm lacks, so the next passed run retries a failed publish.
- Skip a deploy when the tested commit is the deployed commit or an ancestor of it. Move a floating
  tag, such as `latest`, only to a commit that descends from the one it names. A rerun of an old run
  then moves nothing backwards.
- Run release-please on every passed push run, so the release PR stays current. Pass
  `skip-github-release: true` unless the newest merged release PR that has no tag merged at
  `github.sha` or an ancestor of it, so a tag never names a commit the run didn't test.
- When the job calls a shared release workflow, set `environment: release` in that workflow's job:
  GitHub refuses `environment` on a job that calls a workflow.

## The release environment

Create the environment with a rule that admits `main` alone, then put each production credential in
it, never in the repo's secrets:

```bash
gh api -X PUT repos/<owner>/<repo>/environments/release --input - <<'JSON'
{ "deployment_branch_policy": { "protected_branches": false, "custom_branch_policies": true } }
JSON
gh api -X POST repos/<owner>/<repo>/environments/release/deployment-branch-policies -f name=main -f type=branch
gh secret set DEPLOY_TOKEN -R <owner>/<repo> --env release
```

Expect:
`gh api repos/<owner>/<repo>/environments/release/deployment-branch-policies --jq '[.branch_policies[].name]'`
prints `["main"]`.

Never delete the environment. GitHub recreates a deleted environment on its next use, with no branch
rule. Name the environment in the package's npm trusted publisher too, as the
[npm-publish](../../npm-publish/SKILL.md) skill says.

## Reusable workflows

- Share steps as a reusable workflow. A composite action fails as one red line, with no step to
  point at.

- In a workflow you write, pin each call of a zgeoff/tools workflow to the commit that the repo's
  other calls pin, with the `# main` comment. Repo-sync pins each call to the newest tools commit
  whose main run passed:

  ```yaml
  uses: zgeoff/tools/.github/workflows/<name>.yml@<commit> # main
  ```

- After you write the call, never move its pin by hand. Repo-sync moves each pin in
  `.github/workflows/`, yours included.

## `workflow_run` triggers

When a job that `workflow_run` starts holds a secret or write access, give the job this `if:`. A
`pull_request` run can hold a fork's code, and a fork's `main` passes a `branches: [main]` filter on
the trigger.

```yaml
if: >-
  contains(fromJSON('["push","schedule"]'), github.event.workflow_run.event) &&
  github.event.workflow_run.head_repository.full_name == github.repository
```
