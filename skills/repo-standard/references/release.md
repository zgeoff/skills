# Release

Set up releases for one package in `packages/<name>/`. Load
[npm-publish](../../npm-publish/SKILL.md) before you start: it covers the first publish and the
trusted publisher.

A release takes two push runs of `main.yml`. The first opens or updates the release pull request,
and with `merge: true` and the release App's token, merges it once its checks pass. The push run of
that merge tags the release and publishes the tarball it packed. When GitHub replaces that run in
the queue, or it fails, the next push run that passes tags the merge commit, if no run has, and
publishes the version from the commit it runs on.

## The release config

Write `release-please-config.json` at the root:

```json
{
  "$schema": "https://raw.githubusercontent.com/googleapis/release-please/main/schemas/config.json",
  "release-type": "node",
  "bump-minor-pre-major": true,
  "include-component-in-tag": true,
  "include-v-in-tag": false,
  "tag-separator": "@",
  "packages": {
    "packages/<name>": { "component": "@<scope>/<name>" }
  }
}
```

Write `.release-please-manifest.json` as `{ "packages/<name>": "0.0.1" }`, the version you publish
by hand. Each tag then reads `@<scope>/<name>@<version>`.

## The main.yml jobs

Write `main.yml` as [ci-design](../../ci-design/references/workflow-files.md#a-mainyml) says, then
add three jobs. Model them on the `pack`, `release` and `publish` jobs of
[hq's `main.yml`](https://github.com/zgeoff/hq/blob/main/.github/workflows/main.yml), which calls
the shared workflows from another repo as yours does:

- In `pack`, build and pack the package with no credential, upload the tarball as an artifact, and
  output the JSON list that `npm-publish.yml` takes as `packed`. Run it on a push only, once
  `RELEASE_ENABLED` is `true`.
- In `release`, call
  [`release-please.yml`](https://github.com/zgeoff/tools/blob/main/.github/workflows/release-please.yml)
  at a pinned commit, with the `RELEASE_APP_ID` variable and the `RELEASE_APP_PRIVATE_KEY` secret.
  Run it only when the `RELEASE_ENABLED` repo variable is `true`, so no release opens before the
  first publish. Pass `merge` as [Release and publish](../SKILL.md#release-and-publish) says, which
  is `merge: true` for a package that starts at `0.0.1`. Pass
  `release-branch: release-please--branches--main--components--@<scope>/<name>` too. release-please
  names the release pull request's branch after the package's component, and the job repairs and
  merges only the pull request on the branch you pass. List every check and test job of the file in
  the job's `needs`.
- In `publish`, after `release` and `pack` succeed, call
  [`npm-publish.yml`](https://github.com/zgeoff/tools/blob/main/.github/workflows/npm-publish.yml)
  at a pinned commit, with the `artifact` name and the `packed` list from `pack`. Grant the job
  `id-token: write`. The job runs in the `release` environment, and publishes each version that npm
  lacks. Keep this job apart from `release`, where ci-design tells you to put every other publish,
  because GitHub runs a shared workflow only as a job of its own. Above each job, copy the
  `chex-allow` comment that hq's file has there. Each one exempts that job from one rule of
  `chex workflows`, with the reason.

Load [ci-design](../../ci-design/SKILL.md) before you write the file, for the concurrency groups,
timeouts and step scripts. Then run `bun x @zgeoff/chex workflows`.

## The first release

npm expires an unused trusted publisher after 2 days, so do steps 3 to 6 within 2 days.

1. Install the release GitHub App on the repo. Every repo uses the same App, whose client ID and
   private key are in the `release-github-app` item of the `agents` 1Password vault. Create the
   `release` environment as
   [ci-design](../../ci-design/references/workflow-files.md#the-release-environment) says. Then set
   the client ID as the repo's `RELEASE_APP_ID` variable and the private key as the environment's
   `RELEASE_APP_PRIVATE_KEY` secret. Each command sets nothing when its read fails:

   ```bash
   id=$(op read 'op://agents/release-github-app/client-id') && gh variable set RELEASE_APP_ID -R <owner>/<repo> --body "$id"
   key=$(op read 'op://agents/release-github-app/private-key') && gh secret set RELEASE_APP_PRIVATE_KEY -R <owner>/<repo> --env release --body "$key"
   ```

   Expect `gh variable list -R <owner>/<repo>` to list `RELEASE_APP_ID`, and
   `gh secret list -R <owner>/<repo> --env release` to list `RELEASE_APP_PRIVATE_KEY`.

2. Merge the release config and `main.yml` in a pull request.
3. Publish `0.0.1` by hand with a trusted publisher for `main.yml` and the `release` environment, as
   npm-publish says. Expect `npm view @<scope>/<name> version` to print `0.0.1`.
4. Turn the release job on with `gh variable set RELEASE_ENABLED -R <owner>/<repo> --body true`.
5. Merge a `feat` or `fix` pull request that changes a file in `packages/<name>/`, as the owner's
   instructions allow. Expect the release job to open a release pull request. With `merge: true`,
   expect `gh pr list -R <owner>/<repo> --state all --json headRefName` to list the branch you
   passed as `release-branch`.
6. Wait for the release job to merge the release pull request once its checks pass. With
   `merge: false`, merge it yourself, as the owner's instructions allow. Expect
   `npm view @<scope>/<name> version` to print the new version, which CI published with provenance.

When the release pull request's checks outlast the release job's wait, the job leaves it open. It
tries to turn on auto-merge when GitHub Actions has started its checks and a ruleset requires each
one still running. Without auto-merge, the next push run tries the merge again.

When the publish fails, fix the cause as
[What goes wrong](../../npm-publish/SKILL.md#what-goes-wrong) in npm-publish says, then rerun the
failed jobs of that run. The next push run that passes also publishes the version, unless a newer
release merged first.
