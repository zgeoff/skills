---
name: why
description:
  "Finds out why code or a decision is the way it is, from what people wrote at the time: commits,
  PRs, tickets, decision records, boxxy items, the owner's recorded decisions, agent sessions, logs.
  Sends one investigator to each source, has a separate subagent weigh what they found, and returns
  a cited answer that keeps what was found apart from what was inferred. Load it for 'why does X
  work this way' or 'why did we pick Y', and before you remove or change code you don't understand."
---

# Why

Find out why code or a decision is the way it is, from what people wrote at the time: code comments,
commit messages, PRs, tickets, decision records, boxxy items, the owner's recorded decisions and
agent sessions. Each place that holds such writing is a source.

Trace past the latest commit. Code gets its shape from many decisions. Write "because" only for a
reason someone wrote down. Report a source you couldn't reach as a gap in the search, and say what
you did search. Never write "no reason exists": your caller would stop looking.

Hand one cited report back to your caller. Usually that's an agent about to change the code, such as
a refactor that wants to remove it. It uses the report to decide whether to keep or change the
target. When the user asked the question, give the report the form
[When the user asked the question](#when-the-user-asked-the-question) gives.

## Key rules

- [Anchor](#anchor): pin the target to its commits, PRs and tickets before the fan-out.
- [Sources](#sources): the same list for every repo, with each source you can't reach reported as a
  gap.
- [Fan out](#fan-out): one investigator per source, a reason for each gap and skip, and a short path
  when the anchor already states the reason and the caller plans no change.
- [Weigh](#weigh): a separate subagent sorts the reasons and writes the report.
- [Report](#report): check the weigher's report has its parts, and send it back when one is missing.
- [When the user asked the question](#when-the-user-asked-the-question): a timeline of the
  decisions, before Found.

## References

Give each subagent the absolute path of each file it needs, and tell it to read them first.

- [investigator.md](./references/investigator.md): every investigator, first.
- [weigher.md](./references/weigher.md): the weigher, with the report's full order.
- [git.md](./references/git.md): the investigator for commits and PRs.
- [linear.md](./references/linear.md): the investigator for tickets.
- [agent-sessions.md](./references/agent-sessions.md): the investigator for agent sessions.
- [logs-metrics.md](./references/logs-metrics.md): the investigator for logs and metrics.

A source with no file of its own, such as boxxy, still gets an investigator, with investigator.md
and the source's line from [Sources](#sources).

## Anchor

Name the target: files and lines, symbols, or a decision. When the question is vague, take your best
reading of it, and go on without waiting. Pass that reading to the weigher as the question, so the
report states it.

For code, find the commits that blame shows for the target's lines. `-w -C -C` makes blame look past
whitespace changes and code moved from another file. When blame shows a rename or a format commit,
run it again on that commit's parent, `<hash>^`. `git log --follow` shows where the file was
renamed:

```bash
git blame -w -C -C -L <start>,<end> <file>
git log --follow --oneline -- <file>
```

Find each commit's PR from the `(#123)` at the end of its subject, or with
`gh pr list --search <hash> --state merged`. Note the ticket IDs in each PR's body and branch name.
Stop there. The git investigator goes further back.

For a decision with no code, search the docs and the tickets for its name. Note the ticket, doc or
session where it was made, and the terms that name it.

The anchor is these commits, PRs and ticket IDs, and the terms: the names the code and the tickets
use for the target. Every investigator gets it.

When the question holds a guess, such as "I assume it's for speed", treat the guess as one
candidate, and check it like any other.

## Sources

Search each of these:

- **Commits, pull requests and code comments,** as [git.md](./references/git.md) says.
- **Decision records and docs,** in `docs/`. Search the current files, then the history with
  `git log --all --oneline -G '<term>' -- docs/`, because a design doc may have been deleted once
  its work was built. Read the whole old file with `git show <hash>:<path>`, or `<hash>^:<path>`
  when that commit deleted it.
- **Tickets in Linear,** as [linear.md](./references/linear.md) says.
- **boxxy items,** which hold what was asked for and how the work ended. Start from an item key in
  the anchor. With none, find likely titles with `boxxy item list`, which searches no text. Read
  each item with `boxxy item get <item>`. When how it ended matters, add `--result`, and read
  `boxxy history pull <item>`.
- **The owner's decisions in mindbutter,** each with its reason and the options turned down. Search
  with `mindbutter decisions search '<term>' --states current --states replaced`, because old code
  can follow a decision that was replaced since. Read each match with
  `mindbutter decisions get <decision_id>`, and check that it holds for this repo. Quote its latest
  version, with the date the decision was first recorded.
- **Agent sessions on this machine,** as [agent-sessions.md](./references/agent-sessions.md) says.
- **Logs and metrics,** as [logs-metrics.md](./references/logs-metrics.md) says, only when the
  target runs in a live service.

When your session has a source's MCP tools, use them in place of its command. A source is a gap when
you can't reach it either way.

## Fan out

Before you start any subagent, decide these.

First, the short path: when a PR or ticket in the anchor states the reason in words, and the caller
plans no change to the target, answer from it yourself. Give the reason, its quote and link, and
list the sources you didn't search. When the caller plans a change, always run the full fan-out and
the weigher.

Second, which sources you won't search, and why. There are two kinds:

- a gap: the project lacks the source, or your session can't reach it;
- a skip: the source can't bear on the target, such as runtime logs for a build script.

Then, in one message, start one general-purpose subagent for each source left. Each investigator
owns one source, and gets:

- the question;
- the anchor;
- the path of investigator.md;
- the path of the source's own file, or the source's line from [Sources](#sources) when it has no
  file.

When the target is defensive code, such as a retry, a timeout, a guard, a flag or a limit, tell each
investigator to look for an incident in the 2 weeks before and after the date its current value
landed.

Each investigator returns Leads: links into other sources, such as a ticket ID found in a PR. When a
lead points at an item that the investigator for its source didn't read, start a new investigator
with the same inputs, and the lead as its anchor. Skip a lead into a gap or a skip. Do one round of
leads, then go on to the weigher.

## Weigh

Start one more subagent, the weigher, to sort the reasons and write the report. Give it:

- the question, with any guess in it;
- the anchor;
- every investigator's report;
- each gap and skip, with its reason;
- the path of weigher.md;
- when a change is planned, what the change is.

Don't give it your own reasoning or the answer you hope for. If you want a "yes, safe to change" and
the weigher knows it, it leans that way too.

Hand the weigher's report to your caller as written. Don't soften or firm up its confidence.

## Report

Check that the weigher's report keeps what was found apart from what was inferred, gives every
source a line, and has a confidence line. When a change is planned, check that the report ends,
after the confidence line, with what to keep, what can change, what to avoid and the risk. When a
part is missing, send the report back to the weigher. Don't fix it yourself.

## When the user asked the question

When the user asked the question, tell the weigher that the reader is the user. The report then puts
a timeline of the decisions that shaped the target between the question and Found. weigher.md says
how to draw it. The sections, the quotes and the confidence line stay the same. On the short path,
give the quote and link with no timeline.

**Reply:** the weigher's report, or on the short path your own answer.
