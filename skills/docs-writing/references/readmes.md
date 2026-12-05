# READMEs

A repo has five kinds of README, and each is an index or a landing page. Keep each one short. Put
flags and edge cases in the code, `--help` or `docs/`. A copy in a README goes out of date.

Contents: [the five kinds](#the-five-kinds) · [root README](#root-readme) ·
[the header](#the-header) · [published package sections](#published-package-sections) ·
[snippets](#snippets) · [length](#length) · [what stays out](#what-stays-out) ·
[who reviews a README](#who-reviews-a-readme)

## The five kinds

1. **Root README:** `README.md` at the repo root, the repo's front page. It is always this kind,
   even when the root has a manifest.
2. **Package README:** in any other folder that holds one of these manifests, wherever the folder
   sits:

   - `package.json`
   - `go.mod`
   - `Cargo.toml`
   - `build.gradle.kts`, `build.gradle`, `settings.gradle.kts` or `settings.gradle`

   Give a published package the [published package sections](#published-package-sections), because a
   registry such as npm or crates.io shows its README on the package's page. Leave the header off an
   unpublished package's README, because no registry shows that README. Keep that README short, with
   a bold lead, one usage example and a link to the architecture doc that covers the package, when
   one exists. Write the lead as the package's name in bold and one sentence on what it does, such
   as "**importer** reads each order file and posts its lines to the ledger."

3. **Docs index:** the `README.md` in `docs/`, one line and a link for each doc.
4. **Design README:** `docs/design/<work>/README.md`, one line and a link for each doc and spike in
   the [design](./docs-tree.md#designs-and-decision-records). Give a design folder inside another
   design folder its own design README.
5. **Spike README:** the landing page of a spike, an experiment that answers one question for a
   design. [Spikes](./docs-tree.md#spikes) lists its sections. When spikes live outside
   `docs/design/`, give the folder that holds them a README too, as an index of the spikes.

Any other README is a mistake. Put its content in `docs/`, or in a code comment beside the code it
explains. `chex readmes` fails on a README that isn't one of these kinds.

## Root README

The root README takes one of three shapes:

- **The repo publishes one package:** the [published package sections](#published-package-sections).
- **The repo publishes several packages:** the header, one paragraph on what the repo is for, then a
  `## Packages` list with one line and a link to each published package's README. Then Quick start,
  Checks, Layout and Documentation, as for a repo that publishes nothing.
- **The repo publishes nothing:** the header, then:
  - one paragraph on what the repo is for;
  - `## Quick start`: the commands that set up the repo;
  - `## Checks`: the commands CI runs, and one line on what else CI checks;
  - `## Layout`: one line for each top-level folder, or group of folders, with its role;
  - `## Documentation`: one line that links `docs/`.

## The header

Open every root README and every published package README with this header. Replace each
placeholder. For a package on another registry, replace the npm version badge's `<a>` line with that
registry's own version badge. Keep the other HTML tags, and leave out only the tags that the bullets
below the template name.

```text
<div align="center">
  <h1><name></h1>

  <p>
    <a href="https://www.npmjs.com/package/<package>"><img src="https://img.shields.io/npm/v/<package>" alt="npm version"></a>
    <a href="./LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT license"></a>
  </p>

  <p>
    <a href="./docs/README.md">Documentation</a> •
    <a href="./docs/guides/<guide>.md"><Guide title></a>
  </p>
</div>

**<name>** <what it does for the reader, in one sentence>.
```

- Put the repo or package name in the `<h1>`, or a logo as an `<img>` with the name as its alt text.
- Put one badge on each line. Give a published package its registry's version badge, such as npm's
  or crates.io's. When the registry makes no version badge, as for a Go module, use a shields.io
  badge of the latest release tag. Give every README with a header a licence badge that matches
  `LICENSE`. Leave the version badge off the root README of a repo that publishes several packages
  or none: that repo has no one version to show.
- In the second `<p>`, link the docs index, then up to two guides a new user needs first, joined by
  `•`. When there are no docs, leave that `<p>` out.
- Below the `<div>`, write the bold lead in plain Markdown: the name in bold, then one sentence on
  what the package does for the reader, such as "**ledger** keeps every order line in one table you
  can query."

Link each file in the repo relative to the README's own folder. When a relative link doesn't resolve
on the registry's page, such as when the package's manifest has no `repository` field, link the file
by its full URL on the repo's host.

In a monorepo, a package README reaches the repo's docs and licence through the root, such as
`<a href="../../docs/README.md">`. Also set `directory`, in the `repository` field of each package's
`package.json`, to the package's folder. npm uses that field to rewrite a relative link so that it
points at the repo.

## Published package sections

1. The header, with its bold lead. Add one short paragraph after the lead only when the reader needs
   more before Install. Then add a demo, such as a short recording or a screenshot, when one exists.
2. `## Install`: one command and its prerequisites. Link a guide for any other way to install.
3. `## Usage`: examples, each with at most one line of prose before it. In a library, show every
   export a caller uses: each function and concrete class as a call, grouped by task, and each
   constant and type in use or in a comment beside the call that takes it. When the examples don't
   fit the length limit, show the common ones and link a guide that shows the rest. In a CLI, show
   the first 2 or 3 commands a new user runs. Follow the rules in [Snippets](#snippets) for each
   example.
4. `## Features`: one bullet per feature, written as `**[Label](<doc>):** one sentence.`, with the
   label linked to the doc or guide that covers the feature. Leave the link off when no doc covers
   it. When the package supports a list of tools or platforms, add a section for that list, such as
   `## Supported platforms`.
5. `## Configuration`: one paragraph, and a link to the config schema, or to the configuration guide
   when there's no schema. When the package has no configuration, leave the section out.
6. `## Documentation`: one line that links `docs/`, for the reader who reads to the end. When the
   repo has no `docs/`, leave the section out.

Move anything longer, such as a reference table or the detail behind a feature, into the doc that
the feature's label links.

## Snippets

Run the repo's own formatter and linter on each example, whichever of them covers the example's
language. A reader copies each example into their code, with any style fault in it. To check the
examples, copy each code block into a file inside the repo, run the tools on those files, and copy
the fixed code back. Put examples that build on each other into one file, in README order, so the
checks see the earlier setup.

Ignore the lint rules that can't apply to a snippet:

- a rule against side comments: a comment after a call, such as `// { rows, cursor }`, shows the
  reader what the call returns;
- a rule that names a file after its export;

- a rule against an unused variable, when the variable names the result of the call the example
  shows.

Check every call against the source: the export name, the argument shape and each option key.

## Length

`chex length` sets each README's target and limit from its kind. Run `bun x @zgeoff/chex length` to
print both for each README. Cut a README to its target. The check warns on a README over its target,
and fails the run on one over its limit.

## What stays out

Leave these out of a README, except as the paragraph below the list says, because they belong in the
code, `--help` or `docs/`, and a copy goes out of date:

- flags, exit codes and config keys;
- install steps for each tool or platform the package supports;
- edge cases inside table rows;
- tables of keys or states;
- a line that says when someone last checked the README, such as "Checked 2026-03-01";
- people's names.

When the README is the package's only doc, keep the package's table of states in the README: there
is no `docs/` to hold it. Describe config keys in the config schema, even then.

## Who reviews a README

The user owns what each README says about the project. The user reviews every README change in its
PR. Make the change without asking first, in the PR that each line below names:

- Add a new package's README in the PR that adds the package.
- Add a new feature's README line in the PR that adds the feature.
- Rewrite a sentence your change made false in the same PR.
- Make any other change to an existing README in a PR of its own, so the user reviews it apart from
  code. A PR that changes only docs counts as a PR of its own.
