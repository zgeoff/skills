# Release

Set up releases for one package in `packages/<name>/`. Load
[npm-publish](../../npm-publish/SKILL.md) before you start: it covers the first publish and the
trusted publisher.

A release takes two runs of `main.yml`. The push run of a merged release pull request tags the
release, then dispatches a second run at the tag, which publishes. npm provenance names the run's
own commit, so only a run at the tag can publish.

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

Write `main.yml` in `.github/workflows/`, on a push to `main` and on `workflow_dispatch` with an
input that takes the package folders to publish. Model it on the `main.yml` of
[zgeoff/tools](https://github.com/zgeoff/tools/blob/main/.github/workflows/main.yml), which runs the
same flow, and change these:

- In `checks`, call
  [`bun-checks.yml`](https://github.com/zgeoff/tools/blob/main/.github/workflows/bun-checks.yml) at
  a pinned commit of zgeoff/tools, on both events.
- In `release`, call
  [`release-please.yml`](https://github.com/zgeoff/tools/blob/main/.github/workflows/release-please.yml)
  at a pinned commit, with the `RELEASE_APP_ID` variable and the `RELEASE_APP_PRIVATE_KEY` secret.
  Run it only when the `RELEASE_ENABLED` repo variable is `true`, so no release opens before the
  first publish. Pass `merge` as [Release and publish](../SKILL.md#release-and-publish) says, which
  is `merge: true` for a package that starts at `0.0.1`. With `merge: true`, pass
  `release-branch: release-please--branches--main--components--@<scope>/<name>` too. release-please
  names the release pull request's branch after the package's component, and the job merges only the
  pull request on the branch you pass.
- In `dispatch-publish`, run a step script, `ci:dispatch-publish`, that reads the release's tag and
  starts `main.yml` at that tag with `gh workflow run`, passing `["packages/<name>"]`. The tools
  script
  [`dispatch-tag-publish.sh`](https://github.com/zgeoff/tools/blob/main/scripts/src/release/dispatch-tag-publish.sh)
  does the same for many packages.
- In `publish`, on `workflow_dispatch` only and after `checks`, call
  [`npm-publish.yml`](https://github.com/zgeoff/tools/blob/main/.github/workflows/npm-publish.yml)
  at a pinned commit with the folders from the input. Grant the job `id-token: write`: npm checks
  the caller's workflow file.

Load [ci-design](../../ci-design/SKILL.md) before you write the file, for the concurrency groups,
timeouts and step scripts. Then run `bun x @zgeoff/chex workflows`.

## The first release

npm expires an unused trusted publisher after 2 days, so do steps 3 to 6 within 2 days.

1. Install the release GitHub App on the repo. Every repo uses the same App, whose client ID and
   private key are in the `release-github-app` item of the `agents` 1Password vault. Set them as the
   `RELEASE_APP_ID` variable and the `RELEASE_APP_PRIVATE_KEY` secret. Each command sets nothing
   when its read fails:

   ```bash
   id=$(op read 'op://agents/release-github-app/client-id') && gh variable set RELEASE_APP_ID -R <owner>/<repo> --body "$id"
   key=$(op read 'op://agents/release-github-app/private-key') && gh secret set RELEASE_APP_PRIVATE_KEY -R <owner>/<repo> --body "$key"
   ```

   Expect `gh variable list -R <owner>/<repo>` to list `RELEASE_APP_ID`, and
   `gh secret list -R <owner>/<repo>` to list `RELEASE_APP_PRIVATE_KEY`. For what the App needs,
   read the
   [GitHub App section](https://github.com/zgeoff/tools/blob/main/RELEASING.md#github-app-required-for-the-automated-chain)
   of the tools release doc.

2. Merge the release config and `main.yml` in a pull request.
3. Publish `0.0.1` by hand with a trusted publisher for `main.yml`, as npm-publish says. Expect
   `npm view @<scope>/<name> version` to print `0.0.1`.
4. Turn the release job on with `gh variable set RELEASE_ENABLED -R <owner>/<repo> --body true`.
5. Merge a `feat` or `fix` pull request that changes a file in `packages/<name>/`, as the owner's
   instructions allow. Expect the release job to open a release pull request. With `merge: true`,
   expect `gh pr list -R <owner>/<repo> --state all --json headRefName` to list the branch you
   passed as `release-branch`.
6. Wait for the release job to merge the release pull request once its checks pass. With
   `merge: false`, merge it yourself, as the owner's instructions allow. Expect
   `npm view @<scope>/<name> version` to print the new version, which CI published with provenance.

When the release pull request's checks outlast the release job's wait, the job leaves it open, and
the next push run tries the merge again.

When the publish fails, follow [What goes wrong](../../npm-publish/SKILL.md#what-goes-wrong) in
npm-publish. When the release pull request stays open or a merged one stays untagged, use
[Troubleshooting](https://github.com/zgeoff/tools/blob/main/RELEASING.md#troubleshooting) in the
tools release doc.
