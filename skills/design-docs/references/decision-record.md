# Decision record template

- [Decide whether to write one](#decide-whether-to-write-one)
- [Write a record](#write-a-record)
- [Change a record](#change-a-record)
- [Remove a record](#remove-a-record)

## Decide whether to write one

Write a record for a choice that passes all three tests:

- **A capable newcomer would undo it.** With the code open, the choice looks odd or arbitrary. When
  every change must pass one line, and a comment there can give the reason, write the comment. A
  security boundary always passes this test.
- **It is costly to reverse.** Reversing it takes a data migration, a change to a stored or wire
  format, a move of a security boundary, a break of an external contract, or weeks of rework.
- **The rejected option was real.** A reasonable engineer would pick it on another day. When each
  rejected option is a strawman, write no record.

Put a choice that fails a test where its reader looks:

| The choice                       | Goes in                                                          |
| -------------------------------- | ---------------------------------------------------------------- |
| a contract, a shape or a rule    | the design doc, then the architecture doc once the work is built |
| the reason for one piece of code | a code comment                                                   |
| build order                      | the work items                                                   |

When the owner asks you to record a decision, take the request as proof that the owner made it, and
check the choice against the tests:

- When it fails the first or the second test, tell the owner which test it fails. Write the record
  only if the owner still wants it.
- When it fails the third test, because the owner weighed no other option, write no record. A record
  with no rejected option has nothing to explain. Tell the owner why.

## Write a record

Write a record for an owner's choice once the owner decides it, and keep the choice in the design
doc's Open questions until then. Write a record for a designer's call when you close out the design
doc, as [Close out a design doc](./design-doc.md#close-out-a-design-doc) says. A designer's call
needs no approval.

With no design doc, state the choice in the work item's description.

Add a record for an owner's choice to the PR that adds the design doc, or, when the owner decides
after it merges, to the next PR on the work. Add a record for a designer's call to the close-out PR.
With no design doc, the builder adds each record to the PR that builds the work item.

Write one decision per record, and link no design from it: the agent that
[closes out](./design-doc.md#close-out-a-design-doc) the design deletes the design doc.

1. Run `git log --all --name-only --format= -- docs/decisions/` to list every file name the folder
   has held, deleted records included. Take the number after the highest one. Start at `0001` when
   it lists none.
2. Copy the block below to `docs/decisions/NNNN-<slug>.md`, where `<slug>` is the title in kebab
   case, such as `0012-urgent-emails-go-first.md`.
3. Replace the example values. They describe an invented app.
4. Set `Date` to the day of the choice, or for a designer's call, the day its design doc merged, or
   the day it was made when there's no design doc. Set `Decided by` to the owner, or to the designer
   for a designer's call.
5. List each option that the owner or the designer weighed and turned down. When you don't know
   which options the owner weighed, ask the owner. When nobody weighed another option, write no
   record.
6. Under the header lines, write only the decision, why, and one short reason for each option from
   step 5. Leave out how the code implements the decision, and plans and progress, because they go
   stale. Date each fact that can change. A measurement, a price and the state of a library are such
   facts: "(measured 2026-10)".
7. When the design doc stays, end the choice's line in Decisions or in Designer's calls and
   assumptions with a link to the record. Delete the choice's entry in Open questions, if it has
   one.

```markdown
# 0012: Urgent emails go first

- Date: 2026-03-01
- Decided by: the owner
- Status: decided

## Decision

An email marked urgent goes out before every bulk email that waits. The app keeps one queue and one
email provider.

## Why

- Password reset emails waited up to an hour behind the weekly newsletter (measured over 30 days,
  2026-02).
- One queue keeps one rate limit with the email provider.

## Rejected alternatives

| Option                             | Why not                                                 |
| ---------------------------------- | ------------------------------------------------------- |
| a second queue with its own sender | two senders can't keep one rate limit with the provider |
| a second email provider            | a new sender reputation to build                        |
| a slower newsletter                | a reset still waited behind the 9-hour send (2026-02)   |
```

`Status` stays `decided` for the life of the record. Cite a record with a relative link to its file.
That way, `chex links` fails on a citation of a record that is gone.

## Change a record

When the owner changes the decision, or overrules a designer's call, edit the record in place. For
an overruled call, set `Decided by` to the owner, and name the old decision in Rejected alternatives
as the designer's call:

1. Rewrite the title, Decision and Why to state the new decision, in the shape and with the dates
   that [Write a record](#write-a-record) asks for. Keep the file name, even when its slug no longer
   matches the title. Links to the record keep working.
2. Add an `Updated` line under `Date`, or change the one there. Set it to the day of the change.
3. Move the old decision into Rejected alternatives, as an option with the reason it lost. When the
   new decision is an option the table lists, take its row out. A reader who remembers the old
   decision finds it there, and `git log` on the file holds the rest of the history.
4. Delete a `## Consequences` or `## Changes` section that an older record has. Move a consequence
   that still describes the system into the architecture doc that covers it first.

```markdown
- Date: 2026-03-01
- Updated: 2026-04-10
- Status: decided
```

## Remove a record

Remove a record when its decision is dropped with nothing in its place. When the owner replaces the
decision with another one, change the record instead. When you find a record whose decision no
longer passes the [three tests](#decide-whether-to-write-one), ask the owner before you remove it.

Do every step in the PR that deletes the record:

1. Move each part of the decision that still holds into the doc that covers it: the architecture doc
   in `docs/architecture/`, or the design in `docs/design/` when the work is not built. Move neither
   the Why nor the Rejected alternatives: they go with the deleted file.
2. Search the repo for the record's file name, and for its bare number, such as in a table cell or a
   code comment. Point each citation at the doc from step 1. When the sentence no longer needs the
   citation, delete the citation.
3. Delete the record with `git rm`.

Leave the later records' numbers as they are, and never reuse the deleted number. Links from outside
the repo, such as in old PRs, then still point at the right record. To see the record and why it
went, run `git log` on the deleted file.
