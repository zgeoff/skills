# boxxy mode

In boxxy mode, have the session file the work as items in [boxxy](https://github.com/zgeoff/boxxy)
and see each item to its end. boxxy runs each item through the flow of its type, such as build,
review and merge. The flows live in a deployment, which is [hq](https://github.com/zgeoff/hq) for
the owner's repos.

- [Read boxxy first](#read-boxxy-first): the item types, the limits and the session's caller, before
  you write.
- [Work and filing](#work-and-filing): batches, item types, keys and dependencies.
- [While it runs](#while-it-runs): how the session waits, answers and retries.
- [Authority](#authority): what the goal must grant or refuse.
- [Done-when](#done-when): the ends that count, and the evidence.
- [Example](#example): a whole goal to copy.

## Read boxxy first

- Run `boxxy item types` for the live item types and each one's fields. Read
  [Flows](https://github.com/zgeoff/hq/blob/main/docs/architecture/flows.md) in hq for what each
  type does and how it ends. When a fact here differs from them, follow them.
- Check that boxxy isn't paused. With a limit of 0 on `agent-sessions` in
  [`limits.ts`](https://github.com/zgeoff/hq/blob/main/deployment/src/policy/limits.ts), no triage,
  design or build starts. The server can run an older version of that file, so check a live item
  that wants a run with `boxxy why`, which shows each full limit. With no such item, tell the user
  you read the limit from the file only. Tell the user about a pause before you hand over the goal.
- Check that boxxy manages each repo, in `managedRepos` in
  [`constants.ts`](https://github.com/zgeoff/hq/blob/main/deployment/src/policy/constants.ts). Give
  work in any other repo to a direct-mode lane.
- Ask the user which boxxy caller the session's credential is for, unless they've said. hq's flows
  act on an answer only from `owner` and `lead-agent`, and skip one from any other caller with no
  error. When the session is neither, or you can't tell, or boxxy refuses its answer, have it bring
  every wait to the user.

## Work and filing

In **Work**, list batches in the order to file them, in place of lanes. Leave out the most builds at
once, because boxxy's limits set it. Name each item to mark `urgent`, which puts its runs ahead of
others in the same queue. An item doesn't pass `urgent` on to the items it files.

In **For each item**, put the filing rules under the label `Filing:`. Leave the build steps out,
because hq's recipes hold them. Tell the session to load the work-items skill, and to file each
source item this way:

- **Pick the type.** File rough work as an `idea`: triage picks the type, writes the acceptance
  lines, splits it, or ends it as a duplicate. File work with clear acceptance lines straight as its
  build type, such as `bug` or `chore`. File each part of a signed-off design as a
  `designed-feature`, because a `feature` runs a design step of its own first. File one change that
  is ready to build in several repos as a `rollout`.
- **Make the key from the source, under a prefix that only this goal uses,** such as
  `tidepool-small/issue-52`. boxxy files nothing when the key exists, so the session can file again
  after a compaction without making a second item. When a first filing answers `filed: false`, read
  the item that holds the key.
- **Fill in the type's own fields.** Put the text in `body`, with the source's link and the path of
  any design doc. A build type takes the `repo` and the `acceptance` lines. An `idea` takes the
  `repo`, so write its acceptance lines in the body. A `rollout` takes its text and acceptance lines
  inside `change`.
- **File an item that needs another one's merge only after that merge.** The `waitsFor` field starts
  an item once the other one ends, whatever its end, so use it only when any end will do.

## While it runs

Put these under the label `Watching:`.

- **Follow the items that boxxy files.** An idea files what it becomes, a rollout files its
  children, and a `feature` files its design's parts. Their keys start with the key of the item that
  filed them, such as `tidepool-small/issue-52/bug`. An item in a `waitsFor` keeps the key it was
  given there, so follow that key too. A design's follow-ups and a build's findings become ideas
  under the same keys. Say in the goal whether the session sees those to their end or lists them for
  the user.
- **Wait with a command that ends.** Claude Code skips the goal's check at the end of a turn while a
  background command runs, so an endless watch keeps the goal open. Have the session run
  `timeout 20m boxxy item watch --ended --since <sequence>` in the background. The session wakes
  when the command ends. Start from 0, handle this goal's events in `sequence` order, and save the
  last sequence in the handoff doc. Before each new wait, check whether the done-when holds, and
  start no wait when it does.
- **Look for stuck items after each wait,** because the ended watch shows only ends. Run
  `boxxy item list --live`, then `boxxy why <item>` on each item of this goal: it gives the hold,
  the message the item waits on and any full limit.
- **Answer a wait** with `boxxy item send`, with the message and the shape that `boxxy why` shows.
  Have the session answer a triage question that the source of truth settles, and bring the user any
  other. Leave the `attended` design mode out of an unattended goal, because an item in that mode
  waits for a design session with the user.
- **Fix the cause of a hold, then retry it** with `boxxy run retry`, on the key that `boxxy why`
  names. To tell a triage, design or build something, add it to the item's body with
  `boxxy item edit` before the retry. A review or a merge doesn't read the body. When the same key
  holds twice, send a subagent to diagnose it. Bring the user an item that holds a third time, one
  whose fix needs their decision, and one whose hold has no key to retry, such as `rounds used up`,
  with its pull request.
- **Read how each item ended** with `boxxy item get <item> --result`. The result of a merged item
  leaves out its pull request, so take that from the last build's entry in
  `boxxy history pull <item>`. A `design` or an `investigation` files none of the parts it suggests,
  so have the session file the parts the user picks. For a `duplicate`, add the text in its result
  to the other item when that item is live and in this goal. When the result adds text and the other
  item has ended or is outside this goal, bring that text to the user. With no text to add, only
  write the duplicate on its source.
- **Update the source** when an item ends: move the ticket to done with the pull request's link
  after a merge, or write the reason on it. After the last part of a design merges, close out the
  design doc as [design-docs](../../design-docs/references/design-doc.md#close-out-a-design-doc)
  says.

No hq flow releases or deploys. When the work ships, add the release and deploy steps from
[Direct mode](./direct-mode.md).

## Authority

Give each of these a place in the three lists:

- file this goal's items. Tell the user that filing a build is also a grant to merge it, because hq
  merges each build that passes review;
- edit and close those items, and retry or cancel their runs;
- answer a triage question from the source of truth;
- update the tracker;
- send a `goAhead`, which hq asks for before some merges, such as
  [a change to a file the owner holds](https://github.com/zgeoff/hq/blob/main/docs/architecture/flows.md#the-go-ahead).
  Withhold it unless the user grants it. With no grant, have the session bring the user the pull
  request, the head and the paths from hq's report, and send the answer they give for that head;
- change hq, such as a limit or a prompt. Withhold it, because the change reaches work outside the
  goal.

## Done-when

Judge each source item by how the work it led to ended, because an `idea` ends `accepted` or `split`
as soon as it files other items.

- Each source item has a line in the final table, with the key of each item that came from it, how
  each ended, and its pull request.
- Each of those items ended `merged`, ended another way that the goal names as fine, such as a
  duplicate or a decline with its reason on the ticket, or is blocked on the user with the exact
  action listed. An item that needs the merge of one that is blocked, or that ended without a merge,
  counts as blocked too, filed or not.
- Each ticket whose work merged is done, with the pull request's link.

Tell the session to print that table in its last turn with no background command running, so the
goal's check runs. Tell the user to start the goal in auto mode, because a goal doesn't change the
permission mode, and a prompt stops an unattended session.

## Example

A boxxy goal for an invented notes app:

```text
/goal Clear every open issue labelled "small" in the Tidepool tracker project through boxxy, and build the signed-off export design in docs/design/export/. Source of truth: the tracker and that design doc.

Work: file in this order.
1. The small issues, one item each; mark the data-loss bug (TP-52) urgent.
2. The export design's parts: the CSV export, then the PDF export once the CSV export has merged.

Filing: load the work-items skill. File an issue with clear acceptance lines as its build type and any other as an idea. File each design part as a designed-feature. Key each item tidepool-small/<issue or part>, so a repeat files nothing. Set repo to the repo that the issue or the design names. Put the text and the issue or doc link in body, and the acceptance lines in the acceptance field, or in an idea's body.

Watching: wait with "timeout 20m boxxy item watch --ended --since <last sequence>" in the background, from 0, never an endless watch. After each wait, run boxxy item list --live, then boxxy why on each tidepool-small/ item, those that boxxy filed included. Answer with boxxy item send, with the message and the value shape that boxxy why shows. Before each new wait, check whether you're done. Fix the cause of a hold, then boxxy run retry; after two holds on one key, send a subagent to diagnose it. When an item ends, read it with boxxy item get --result, take its pull request from boxxy history pull, and update its issue. List a follow-up idea that boxxy filed for the owner; don't chase it.

Authority: file tidepool-small/ items, which boxxy merges once they pass review; edit and close them; retry and cancel their runs; answer a triage question that the issue or the design settles; update the tracker issues. Not authorised: a goAhead the owner hasn't given, a change to hq, any other boxxy item. Never: a ruleset bypass, printing a secret.

Bring the owner only: a goAhead, a triage question the sources don't settle, a hold with no key to retry, a hold whose fix needs a decision, an item that holds a third time. One at a time, with options and a recommendation, never in the same turn as an explanation. Keep the other items moving.

Rules: follow AGENTS.md and the skills it lists; a model on every subagent.

Keep a handoff doc in .handoff/ current at each milestone, with the last sequence you handled, as the handoff skill says. After a compaction, read it before anything else.

Report: each morning, what merged with links, what holds and why, and each open question.

Done when: a table lists every small issue and both export parts, each with its items, how they ended and its pull request; each ended merged, ended duplicate or declined with the reason on its issue, or is blocked on the owner with the exact action listed, the PDF export included when the CSV export didn't merge; each issue whose work merged is done with the link. Print the table in the last turn, with no background command running.

When stopped: list each item blocked on the owner with the exact action, then give the final report.
```
