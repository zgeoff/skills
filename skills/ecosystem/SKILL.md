---
name: ecosystem
description:
  "Maps the owner's projects: which repos are in scope, what each one is, where its docs start, and
  how the projects work together around him, from a request he makes to a merged change. Agents load
  it before they decide which repo owns a piece of work, when a request names a machine, a service
  or a tool that the current repo doesn't hold, when they triage or design work that crosses repos,
  and before they explain how his tools fit together."
---

# Ecosystem

Use this map to find which of the owner's projects holds a thing before you decide where work goes,
and before you ask him. Once you've found the project, read its own docs for the detail.

You're done when you know which project owns the thing and you've read its docs, or when you've
asked the owner where it lives.

## Key rules

- [The projects](#the-projects): the repos boxxy manages, one line each, with the doc to start from.
- [How the projects work together](#how-the-projects-work-together): the path a request takes, and
  the project that owns each step.
- [Find what owns a thing](#find-what-owns-a-thing): match the request's words to a project, then
  read that project's docs before you decide.
- [Keep the map true](#keep-the-map-true): when a project's job changes, change its line here in a
  zgeoff/skills pull request.

## The projects

Each project is a public repo at `github.com/zgeoff/<name>`. boxxy builds and merges in each one,
and in no other repo. To check which repos boxxy manages, read `managedRepos` in
[`constants.ts`](https://github.com/zgeoff/hq/blob/main/deployment/src/policy/constants.ts).

| Project    | What it is                                                                                                                                                                               | Start reading                                                                                        |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| atc        | A daemon that runs coding agents, such as Claude Code and Codex, in terminals or as headless turns, on a local machine or on an imp. Its TUI, MCP server and gateway drive the sessions. | [overview](https://github.com/zgeoff/atc/blob/main/docs/architecture/overview.md)                    |
| auto-mode  | A permission classifier and Claude Code mod that allows or denies tool calls when a model other than Claude drives Claude Code.                                                          | [overview](https://github.com/zgeoff/auto-mode/blob/main/docs/architecture/overview.md)              |
| boxxy      | The workflow engine. It decides which work item an agent works on next, runs each step on a worker, and records each attempt.                                                            | [overview](https://github.com/zgeoff/boxxy/blob/main/docs/architecture/overview.md)                  |
| cloud      | The owner's private cloud as code: a NixOS host that runs k3s and impz, and the servers of boxxy, pepys, nixie and the atc gateway.                                                      | [overview](https://github.com/zgeoff/cloud/blob/main/docs/architecture/overview.md)                  |
| dotfiles   | The chezmoi config of the owner's Arch and macOS machines, his local atc config included.                                                                                                | [docs](https://github.com/zgeoff/dotfiles/blob/main/docs/README.md)                                  |
| hq         | The owner's deployment of boxxy: the item types, flows, recipes, prompts and policy, and the boxxy plug-ins for his own tools.                                                           | [overview](https://github.com/zgeoff/hq/blob/main/docs/architecture/overview.md)                     |
| impz       | Imps: small Linux microVMs that sleep when idle and wake on use, and the broker that adds the host's credentials to an imp's outbound requests.                                          | [overview](https://github.com/zgeoff/impz/blob/main/docs/architecture/overview.md)                   |
| mindbutter | A Claude Code mod that hands the agent back what the owner typed earlier in the session, after each compaction.                                                                          | [session memory](https://github.com/zgeoff/mindbutter/blob/main/docs/architecture/session-memory.md) |
| nixie      | A self-hosted personal assistant that runs tasks in the background, on its own imps.                                                                                                     | [overview](https://github.com/zgeoff/nixie/blob/main/docs/architecture/overview.md)                  |
| noslop     | Reviews the pull requests that agents write.                                                                                                                                             | [overview](https://github.com/zgeoff/noslop/blob/main/docs/architecture/overview.md)                 |
| pepys      | The owner's data hub. It keeps his work as facts, links them into one graph, and answers queries, boxxy's cost and history included.                                                     | [overview](https://github.com/zgeoff/pepys/blob/main/docs/architecture/overview.md)                  |
| skills     | Every shared agent skill, this one included. boxxy's agents load the skills at the commit hq pins.                                                                                       | [README](https://github.com/zgeoff/skills/blob/main/README.md)                                       |
| stu        | The watcher that tells Stu about faults and recoveries on the owner's PC and services. Stu is the owner's one conversation with his agents.                                              | [overview](https://github.com/zgeoff/stu/blob/main/docs/architecture/overview.md)                    |
| tools      | The shared tooling: the `@zgeoff/*` npm packages, the shared CI workflows, and repo-sync, which proposes shared-file updates in the repos that take part.                                | [overview](https://github.com/zgeoff/tools/blob/main/docs/architecture/overview.md)                  |
| vers       | A browser idle RPG whose server replays each player's progress before it accepts it.                                                                                                     | [overview](https://github.com/zgeoff/vers/blob/main/docs/architecture/overview.md)                   |
| wringer    | A framework for building a repo's own `verify` CLI.                                                                                                                                      | [docs](https://github.com/zgeoff/wringer/blob/main/docs/README.md)                                   |

## How the projects work together

Work the owner asks for takes this path to a merged change:

1. The owner asks Stu for the work. Stu files it as an item in boxxy, or starts a side session that
   shapes the item and files it.
2. boxxy runs the item through hq's flows. An idea runs triage, which files the item it becomes,
   ends it as a duplicate, or asks the owner. A feature gets a design first, and a build item runs
   rounds of build and review until a merge lands it. A design or an investigation ends with its
   design and builds nothing. For each flow, read
   [hq's flows doc](https://github.com/zgeoff/hq/blob/main/docs/architecture/flows.md).
3. For each agent step, hq's atc plug-in runs a headless Claude Code turn through atc, on an imp on
   the cloud host. Triage can read every repo the GitHub App covers, and the other steps can write
   only to the item's repo. The impz broker adds those credentials to the session's requests. Read
   [hq's atc doc](https://github.com/zgeoff/hq/blob/main/docs/architecture/atc.md) for the roles.
4. noslop reviews the pull request the build opens. boxxy merges the head that noslop and
   changed-paths passed, once the repo's required checks pass. Before it merges a change to a file
   the owner holds, such as a skill or a README, or a change whose list of changed paths GitHub cut
   short, boxxy also waits for his go-ahead, which holds for that pull request and head only. Most
   repos take their CI from the shared workflows in tools, and many prove a change with a `verify`
   CLI built on wringer.
5. hq sends each attempt's facts to pepys, which answers queries on boxxy's history and the costs it
   knows.

Work also starts from a broken main. When a managed repo's `main.yml` fails on its default branch,
hq's
[red-main source](https://github.com/zgeoff/hq/blob/main/docs/architecture/flows.md#the-red-main-source)
reads it from pepys's feed, and boxxy files a bug for it. Work also waits: when a running item needs
the owner, for a question, a design or a go-ahead, boxxy sends a report and waits. Stu sees the wait
and brings it to him. For a design, Stu starts one design session at a time, which does its
research, asks the owner its own questions and sends boxxy the design with its acceptance lines. The
[stu skill](https://github.com/zgeoff/skills/blob/main/skills/stu/SKILL.md) holds the rest.

cloud installs the servers of boxxy, pepys, nixie and the atc gateway, so make a change to their
deployment or infrastructure in cloud. hq holds the flows, recipes and policy that the boxxy server
runs, so make a change to how boxxy works for the owner in hq.

## Find what owns a thing

- When a request names a thing the current repo doesn't hold, such as an imp, a session or a report,
  find it in a project's line in the table or in a step of the path. Read that project's docs before
  you decide where the work goes. Each repo is public, so read its docs on GitHub when you have no
  checkout.
- When a request spans several projects, find each project's part. Keep one outcome in one item, as
  the `work-items` skill says, and name each project's part in it.
- When a thing matches no project here, say so, and ask the owner where it lives. boxxy can't build
  in a repo the table leaves out, so hand that work to the owner with what you found.

## Keep the map true

When a change in a project alters what it does or how it joins the path, open a pull request to
zgeoff/skills that changes its line or its step here, so the next agent reads a true map. When boxxy
gains or loses a repo, add or remove its line. The owner holds this file, so the pull request waits
for his go-ahead.
