# boxxy mode

In boxxy mode, have the session file the work as items in [boxxy](https://github.com/zgeoff/boxxy)
and see each item to its end. boxxy runs each item through the flow of its type, such as build,
review and merge. The flows live in a deployment, which is [hq](https://github.com/zgeoff/hq) for
the owner's repos.

- [Read boxxy first](#read-boxxy-first): the item types, the limits and the flows, before you write.
- [Work and filing](#work-and-filing): batches, item types, keys and dependencies.
- [While it runs](#while-it-runs): how the session waits, answers and retries.
- [Authority](#authority): what the goal must grant or refuse.
- [Done-when](#done-when): the ends that count, and the evidence.
- [Example](#example): a whole goal to copy.

## Read boxxy first

- Run `boxxy item types` for the live item types and each one's fields. Read
  [Flows](https://github.com/zgeoff/hq/blob/main/docs/architecture/flows.md) in hq for what each
  type does and how it ends. When a fact here differs from them, follow them.
- Check that boxxy can run the work. Read
  [`limits.ts`](https://github.com/zgeoff/hq/blob/main/deployment/src/policy/limits.ts): a limit of
  0 on agent sessions means boxxy is paused, and nothing the session files will start. Tell the user
  before you hand over the goal.
- Check that boxxy manages each repo, in `managedRepos` in
  [`constants.ts`](https://github.com/zgeoff/hq/blob/main/deployment/src/policy/constants.ts). Give
  work in any other repo to a direct-mode lane.
- Check which caller the session is. hq's flows act on an answer only from the callers `owner` and
  `lead-agent`. boxxy accepts the same message from another caller, and the flow then skips it with
  no error. When the session is neither, have it bring every wait to the user.

## Work and filing

In **Work**, list batches in the order to file them, in place of lanes. Leave out the most builds at
once, because boxxy's limits set it. Name the items to mark `urgent`, which boxxy starts before the
rest.

In **For each item**, put the filing rules under the label `Filing:`. Leave the build steps out,
because boxxy's recipes hold them. Tell the session to load the work-items skill, and to file each
source item this way:

- **Pick the type.** File rough work as an `idea`: triage picks the type, writes the acceptance
  lines, splits it or finds the duplicate. File work with clear acceptance lines straight as its
  build type, such as `bug` or `chore`. File each part of a signed-off design as a
  `designed-feature`, because a `feature` runs a design step of its own first. File one change
  across several repos as a `rollout`.
- **Make the key from the source,** such as `tidepool/issue-52`. boxxy files nothing when the key
  exists, so the session can file again after a compaction without making a second item.
- **Put the text in `body`,** with the source's link and the path of any design doc. Put the
  acceptance lines in the `acceptance` field. An `idea` takes none, so write them in its body.
- **Put each dependency in `waitsFor`,** with the other item's type, key and filing. The item starts
  once the other one ends, whatever its end. When the other item ends without a merge, have the
  session check whether the waiting item still makes sense. An `idea` has no `waitsFor`, so file it
  once the item it needs has merged.

boxxy files items of its own: what an idea becomes, the parts of a design and a rollout's children.
Their keys start with the key of the item that filed them, such as `tidepool/issue-52/bug`. Tell the
session to follow those to their end too.

## While it runs

Put these under the label `Watching:`.

- **Wait with a command that ends.** The Stop hook skips its check while a background command runs,
  so an endless watch keeps the goal open for good. Have the session run
  `timeout 20m boxxy item watch --ended --since <sequence>` in the background, where `<sequence>` is
  the last end it handled. The command prints each item that ended, and its finish wakes the
  session.
- **Look for stuck items after each wait.** Neither watch shows a held item. Run
  `boxxy item list --live`, then `boxxy why <item>` on each item of this goal: it gives the hold,
  the message the item waits on and any limit that is full.
- **Answer a wait** with `boxxy item send`, in the shape that `boxxy why` shows. Say in the goal
  which waits the session answers, and which go to the user: a triage question, or the go-ahead that
  a change to a README or a skill needs before its merge. An item in the `attended` design mode
  waits for a design session with the user, so leave that mode out of an unattended goal.
- **Fix the cause of a hold, then retry it** with `boxxy run retry`, on the key that `boxxy why`
  names. To tell the next attempt something, add it to the item's body with `boxxy item edit` first.
  When the same key holds twice, send a subagent to diagnose it. Bring the user the item when the
  fix needs their decision, or when it holds a third time. A hold with no key to retry, such as
  `rounds used up`, goes to the user with its pull request.
- **Read how each item ended** with `boxxy item get <item> --result`. A `design` or an
  `investigation` in the default design mode files none of the parts it suggests, so have the
  session file the parts the user picks. For a `duplicate`, add what the result says is missing to
  the other item.
- **Update the source** when an item ends: move the ticket to done with the pull request's link
  after a merge, or write the reason on it. After the last part of a design merges, close out the
  design doc as [design-docs](../../design-docs/references/design-doc.md#close-out-a-design-doc)
  says.

boxxy deploys nothing. When the work ships, add the release and deploy steps from
[Direct mode](./direct-mode.md).

## Authority

Give each of these a place in the three lists:

- file, edit and close this goal's items, and retry or cancel their runs;
- answer a triage question from the source of truth;
- give a `goAhead`. Withhold it unless the user grants it, because it merges a change to a file the
  user keeps for themselves;
- change hq, such as a limit or a prompt. Withhold it, because it changes every item that boxxy
  runs.

## Done-when

Judge each item by how it ended. An item that merged a pull request ends `merged`. An `idea` ends as
soon as it files another item, so judge the item it filed.

- Every item filed for this goal, and every item those filed, ended `merged`, ended another way with
  the reason on its source, or waits on the user with the exact action listed.
- Each source item has its item's key, and each ticket whose item merged is done, with its pull
  request's link.

Tell the session to print a table in its last turn, with each item's key, its end and its pull
request, and to leave no background command running, so the Stop hook can judge it.

## Example

An invented boxxy goal, for an invented notes app:

```text
/goal Clear every open issue labelled "small" in the Tidepool tracker project through boxxy, and build the signed-off export design in docs/design/export/. Source of truth: the tracker and that design doc.

Work: file in this order. 1. The small issues, one item each; mark the data-loss bug (TP-52) urgent. 2. The export design's parts: the CSV export, then the PDF export, which waits for it.

Filing: load the work-items skill. File an issue with clear acceptance lines as its build type and any other as an idea. File each design part as a designed-feature. Key each item tidepool/<issue or part>, so a repeat files nothing. Put the text and the issue or doc link in body. Put the PDF export's dependency in waitsFor.

Watching: wait with "timeout 20m boxxy item watch --ended --since <last sequence>" in the background, never an endless watch. After each wait, run boxxy item list --live, then boxxy why on each tidepool/ item. Fix the cause of a hold, then boxxy run retry; after two holds on one key, send a subagent to diagnose it. When an item ends, read it with boxxy item get --result, and update its issue.

Authority: file, edit and close tidepool/ items, retry and cancel their runs, answer a triage question that the issue or the design settles. Not authorised: a goAhead, a change to hq, any item outside tidepool/. Never: a ruleset bypass, printing a secret.

Bring the owner only: a goAhead, a triage question the sources don't settle, an item that holds a third time. One at a time, with options and a recommendation, never in the same turn as an explanation. Keep the other items moving.

Rules: follow AGENTS.md and the skills it lists; a model on every subagent.

Keep a handoff doc in .handoff/ current at each milestone, with the last sequence you handled, as the handoff skill says. After a compaction, read it before anything else.

Report: each morning, what merged with links, what holds and why, and each open question.

Done when: every tidepool/ item, and every item it filed, ended merged, ended another way with the reason on its issue, or waits on the owner with the exact action listed; each issue whose item merged is done with its pull request's link. Print a table of each item's key, end and pull request in the last turn, with no background command running.

When stopped: list each item that waits on the owner with the exact action, then give the final report.
```
