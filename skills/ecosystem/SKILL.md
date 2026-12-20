---
name: ecosystem
description:
  "Maps the owner's projects: which repos are in scope, what each one is, where its docs start, and
  how the projects work together around him, from a request he makes to a merged change. Load it
  before you decide which repo owns a piece of work, when a request names a machine, a service or a
  tool that the current repo doesn't hold, when you triage or design work that crosses repos, and
  before you explain how his tools fit together."
---

# Ecosystem

Use this map to find which of the owner's projects holds a thing before you decide where work goes,
and before you ask him. Once you've found the project, read its own docs for the detail. Only this
map shows how the projects work together around the owner.

You hand back nothing. You're done when you know which project owns the thing and you've read its
docs, or when you've asked the owner where it lives.

## Key rules

- [The projects](#the-projects): the repos boxxy manages, one line each, with the doc to start from.
- [How the projects work together](#how-the-projects-work-together): the path a request takes, and
  the project that owns each step.
- [Find what owns a thing](#find-what-owns-a-thing): match the request's words to a project, then
  read that project's docs before you decide.
- [Keep the map true](#keep-the-map-true): change a line in the pull request that changes what the
  project does.

## The projects

Each project is a public repo at `github.com/zgeoff/<name>`. boxxy builds and merges in each one,
and in no other repo. To check which repos boxxy manages, read `managedRepos` in
[`constants.ts`](https://github.com/zgeoff/hq/blob/main/deployment/src/flows/constants.ts).

| Project    | What it is                                                                                                                                                                               | Start reading                                                                           |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| atc        | A daemon that runs coding agents, such as Claude Code and Codex, in terminals or as headless turns, on a local machine or on an imp. Its TUI, MCP server and gateway drive the sessions. | [overview](https://github.com/zgeoff/atc/blob/main/docs/architecture/overview.md)       |
| auto-mode  | A permission classifier and Claude Code mod that allows or denies tool calls when a model other than Claude drives Claude Code.                                                          | [overview](https://github.com/zgeoff/auto-mode/blob/main/docs/architecture/overview.md) |
| boxxy      | The workflow engine. It decides which work item an agent works on next, runs each step on a worker, and records what each attempt cost.                                                  | [overview](https://github.com/zgeoff/boxxy/blob/main/docs/architecture/overview.md)     |
| cloud      | The owner's private cloud as code: a NixOS host that runs k3s and impz, and the servers of boxxy, pepys, nixie and the atc gateway.                                                      | [overview](https://github.com/zgeoff/cloud/blob/main/docs/architecture/overview.md)     |
| dotfiles   | The chezmoi config of the owner's Arch and macOS machines, his local atc config included.                                                                                                | [docs](https://github.com/zgeoff/dotfiles/blob/main/docs/README.md)                     |
| hq         | The owner's deployment of boxxy: the item types, flows, recipes, prompts and policy, and the boxxy plug-ins for his own tools.                                                           | [overview](https://github.com/zgeoff/hq/blob/main/docs/architecture/overview.md)        |
| impz       | Imps: small Linux microVMs that sleep when idle and wake on use, and the broker that hands each one its credentials.                                                                     | [overview](https://github.com/zgeoff/impz/blob/main/docs/architecture/overview.md)      |
| mindbutter | Remembers the owner's decisions, and hands each one to the agents it bears on.                                                                                                           | [docs](https://github.com/zgeoff/mindbutter/blob/main/docs/README.md)                   |
| nixie      | A self-hosted personal assistant that runs tasks in the background, on its own imps.                                                                                                     | [overview](https://github.com/zgeoff/nixie/blob/main/docs/architecture/overview.md)     |
| noslop     | Reviews the pull requests that agents write.                                                                                                                                             | [overview](https://github.com/zgeoff/noslop/blob/main/docs/architecture/overview.md)    |
| pepys      | The owner's data hub. It keeps his work as facts, links them into one graph, and answers queries, boxxy's cost and history included.                                                     | [overview](https://github.com/zgeoff/pepys/blob/main/docs/architecture/overview.md)     |
| skills     | Every shared agent skill, this one included. boxxy's agents load the skills at the commit hq pins.                                                                                       | [README](https://github.com/zgeoff/skills/blob/main/README.md)                          |
| stu        | What Stu needs to run. Stu is the owner's one conversation with his agents.                                                                                                              | [overview](https://github.com/zgeoff/stu/blob/main/docs/architecture/overview.md)       |
| tools      | The shared tooling: the `@zgeoff/*` npm packages, the shared CI workflows, and repo-sync, which copies shared files into each repo.                                                      | [overview](https://github.com/zgeoff/tools/blob/main/docs/architecture/overview.md)     |
| vers       | A browser idle RPG whose server replays each player's progress before it accepts it.                                                                                                     | [overview](https://github.com/zgeoff/vers/blob/main/docs/architecture/overview.md)      |
| wringer    | A verification framework that each repo wraps in its own `verify` CLI.                                                                                                                   | [docs](https://github.com/zgeoff/wringer/blob/main/docs/README.md)                      |

## How the projects work together

A request from the owner takes this path to a merged change:

1. The owner asks Stu for the work. Stu files it as an item in boxxy, or starts a side session that
   shapes the item and files it.
2. boxxy runs the item through hq's flows: triage, then a design when the item needs one, then
   rounds of build and review, then the merge. For each flow, read
   [hq's flows doc](https://github.com/zgeoff/hq/blob/main/docs/architecture/flows.md).
3. For each agent step, hq's atc plug-in asks atc for a headless Claude Code session. atc runs each
   session on an imp of its own, on the cloud host. The impz broker gives the session its
   credentials, such as a GitHub App token for the item's repo.
4. noslop reviews the pull request the build opens. boxxy merges it once noslop's check and the
   repo's required checks pass. Before it merges a change to a file the owner holds, such as a skill
   or a README, boxxy also waits for his go-ahead. Most repos take their CI from the shared
   workflows in tools, and many prove a change with a `verify` CLI built on wringer.
5. pepys records each attempt and what it cost. It also tells boxxy when a repo's main branch fails,
   and boxxy files a bug for it.
6. When an item needs the owner, for a question, a design or a go-ahead, boxxy sends a report and
   waits. Stu sees the wait, brings it to the owner, and sends his answer back. For a design, Stu
   starts a design session that the owner joins.

mindbutter and cloud serve every step. mindbutter holds the owner's decisions, so check it before
you ask him something or decide for him. cloud runs the servers of boxxy, pepys, nixie and the atc
gateway, so make a change to one of those servers' settings in cloud.

The other projects sit beside the path. nixie is a separate assistant on its own imps. auto-mode
guards Claude Code sessions that another model drives. dotfiles sets up the owner's own machines.
vers is a game, and boxxy builds it like any other repo.

## Find what owns a thing

- When a request names a thing the current repo doesn't hold, such as an imp, a session or a report,
  find it in a project's line in the table or in a step of the path. Read that project's docs before
  you decide where the work goes. Each repo is public, so read its docs on GitHub when you have no
  checkout.
- When a request spans several steps of the path, split the work by project: each project owns its
  own step.
- When a thing matches no project here, say so, and ask the owner where it lives. Never place work
  in a repo the table leaves out: boxxy can't build there.

## Keep the map true

When your pull request changes what a project does or how it joins the path, change its line or its
step here in the same pull request, so the next agent reads a true map. When boxxy gains or loses a
repo, add or remove its line. The owner holds this file, so your change waits for his go-ahead.
