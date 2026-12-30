---
name: design-docs
description:
  'Records a technical design as contracts and constraints: inline code sketches, constraint bullets
  and a diagram, in a work item for small work, a design doc for big work, and a decision record for
  a choice that outlives both. Holds the templates. Load it before you write or review a design, a
  decision record or the design part of a work item, at the end of a design session, and when work
  with a design doc is built.'
---

# Design docs

Record a design for two readers. The owner is the person you work for, who skims it in two minutes
to check the approach. The builder is the agent or person who implements it, and starts from it
without asking. Settle what is costly to change later, and leave the builder the rest. Load the
[engineering-principles](../engineering-principles/SKILL.md) skill beside this one. Keep the outcome
from the work item in view as you design, and add a part to the design only when the outcome needs
it.

Hand back where the design went, each decision record you wrote, and what the tests in
[Check it](#check-it) found and what you fixed. For a design doc or a decision record, add the docs
check output and what the cold read found.

## Key rules

- [Choose where the design goes](#choose-where-the-design-goes): a work item always, a design doc
  for a shared contract, a decision record for a lasting choice.
- [Show contracts as code](#show-contracts-as-code): inline code sketches, the call first, then the
  types, with rules in comments.
- [State constraints as bullets](#state-constraints-as-bullets): one rule per line, each one a test
  could check.
- [Leave the details to the builder](#leave-the-details-to-the-builder): settle the contracts, and
  list what the builder decides.
- [Say who decided and what you assumed](#say-who-decided-and-what-you-assumed): the owner's
  decisions, your calls, your assumptions and the risks you accept; make a call on each question you
  can answer from the outcome.
- [Write only the design](#write-only-the-design): present tense, with no dates or names, and no
  losing options except one you turned down in a designer's call.
- [Keep it short](#keep-it-short): one design doc per set of work items that share contracts, one
  diagram, under about 10 open questions.
- [Write a decision record](#write-a-decision-record): when a newcomer would undo the choice,
  reversing it is costly, and the rejected option was real.
- [Check it](#check-it): the skim test and the builder test, by fresh subagents, and a cut of each
  part a review added that the outcome doesn't need, when its risk doesn't matter under the risk
  test.

## References

- [Design doc template](./references/design-doc.md): writing a design doc, splitting a long one, or
  closing one out once its work is built.
- [Work item template](./references/work-item.md): writing the design part of a work item, or its
  Acceptance lines.
- [Decision record template](./references/decision-record.md): deciding whether a choice needs a
  decision record, and writing, changing or removing one.
- [Test prompts](./references/test-prompts.md): running the skim test and the builder test.

## Choose where the design goes

Give each change that ships on its own a work item in the tracker. Add the others when their
condition holds:

| Write a         | When                                                                    | In                              |
| --------------- | ----------------------------------------------------------------------- | ------------------------------- |
| work item       | always; it holds the whole design when no design doc exists             | the work tracker                |
| design doc      | two or more work items build on a shared contract that is not built yet | `docs/design/<work>.md`         |
| decision record | a choice passes [the record tests](#write-a-decision-record)            | `docs/decisions/NNNN-<slug>.md` |

Count as a shared contract any type, API, schema, event, file format or config key that code in more
than one module reads or writes.

When a design doc exists, link its sections from the work item, and repeat none of their text.

## Show contracts as code

Write each contract as a code sketch: an inline code block that shows its shape. Sketch only what
crosses a module boundary, and leave out a parameter, a generic or an option that no caller uses
yet. The builder would keep it, with no caller to test it. The builder follows a sketch's shapes and
the rules in its comments, and may rename anything the module does not export.

- Show the call first, with a realistic result in a comment. Then show the types it needs. Start a
  contract with no call, such as a config key or a table, at its shape.
- Put a rule that belongs to one field in a comment on that field.
- Mark existing code you extend with `// …existing fields`, and show only what changes.
- Name the module that owns each type in a comment. Leave file paths out: the builder has grep.
- Show each outside system the design reaches, such as a store or a queue, as an interface, with its
  adapters named in a comment.
- Write each sketch in the code base's language, config format or SQL dialect.

## State constraints as bullets

Write each constraint as one line that a test or a reviewer could check: an invariant, an order, a
limit, a failure and what happens on it, or something that must never happen.

- Write "when X, Y" for a conditional rule.
- Give the number for a limit: "100 images or 24 MiB per session".
- Add a reason in a short clause only when the rule looks arbitrary without it.
- State each rule once. When a sketch comment holds it, leave it out of the bullets.

## Leave the details to the builder

Settle the contracts, the boundaries between parts, the invariants and the failure behaviour. List
the choices you leave to the builder under "Builder decides", such as internal names, file layout,
helper functions, error wording and test layout.

In the design's own text, write "the owner", never "you": an agent reads "you" as itself.

When the design extends existing code, describe only the change. The sketches name the code it
touches, so the doc needs no list of them.

## Say who decided and what you assumed

Put each line under one heading, so the owner and a reviewer see what rests on you alone:

- Put each choice the owner made under "Decisions". A work item keeps them, and its open questions,
  in Context, as [work-items](../work-items/SKILL.md) says.
- Put each choice you made alone under "Designer's calls and assumptions", with its reason, and the
  rule it sets in Constraints. A call within your authority needs no approval.
- Put each fact you took on trust there, with how you know it, the check the builder runs before
  building on it, and what the builder does when the check fails.
- Put a question under "Open questions" only when the owner, or a spike or a measurement outside the
  build, must settle it. When you can answer a question from the work item's outcome, make that call
  and put it under "Designer's calls and assumptions". Start a question's line with who settles it,
  as [work-items](../work-items/SKILL.md#keep-the-owners-words) says. Then say what the code does
  until then.
- Put each failure the design lets happen under "Accepted risks", with whom it reaches, how they
  notice and how it's put right, or that you can name nobody it reaches. Run the risk test in
  [engineering-principles](../engineering-principles/SKILL.md#risks) on each one, and accept only a
  risk that doesn't matter. The builder builds nothing for an accepted risk, and tests it again when
  the build changes whom it reaches, whether they'd notice or whether it can be undone.

## Write only the design

Write in the present tense, about the system that the design builds.

- State each decision as a rule. Leave out when it was made, the options shown in the session, the
  losing sketches and the review logs. Name who made it only through the heading it sits under.
- Write each rule for the builder, such as "the default is 30 days". When you write to the owner
  instead, such as "a default you can change", the builder gets no rule.
- Put a rejected option in its decision record, or in the PR description when there's none. Keep the
  option a designer's call turned down beside the call until close-out.
- Rewrite the design when it changes, and add no amendment on top.

## Keep it short

- Write one design doc per set of work items that build on the same shared contracts. When a doc
  passes about 400 lines with its code, split it into one doc per part, as the
  [design doc template](./references/design-doc.md#split-a-long-design) says.
- Give a design doc one mermaid diagram of the main path, with 10 nodes or fewer, under its summary,
  unless the design is one function or one type. A work item needs none.
- Keep open questions under about 10. More means the design isn't ready to build.

## Write a decision record

Write a record for a choice that passes three tests: a capable newcomer would undo it, it is costly
to reverse, and the rejected option was real. The next person who proposes a rejected option can
read why it lost. Apply the tests, and write, change or remove a record, as the
[decision record template](./references/decision-record.md) says.

## Check it

Run the skim test and the builder test, each with a fresh subagent and its prompt from
[Test prompts](./references/test-prompts.md). Fix what it finds, run it once more, fix that, and
stop. For a work item, run only the builder test.

- **Skim test:** when the answer misses the point, rewrite the opening or the diagram. Fix each
  push-back, or answer it in the PR.
- **Builder test:** fix each question about a contract or a constraint. A question about a choice
  under "Builder decides" needs no fix.

After a review, look at what its fixes added as a whole. When the design has grown a part that the
outcome doesn't need, put the risk it guarded through the test in
[engineering-principles](../engineering-principles/SKILL.md#risks). When the risk doesn't matter,
cut the part. Put the risk under "Accepted risks".

For a design doc or a decision record, run the docs checks and a cold read too, as the
[docs-writing](../docs-writing/SKILL.md) skill says.

**Reply:** where the design went, each decision record you wrote, what the tests found and what you
fixed, and for a design doc or a decision record, the docs check output and what the cold read
found.
