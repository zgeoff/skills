---
name: work-items
description:
  Writes a work item that an agent can design or build from alone, in any tracker - one outcome, the
  facts the next agent can't find, what is out of scope, acceptance criteria written as what done
  looks like, and the owner's open decisions kept as questions. Load it before you file, rewrite,
  split or triage a work item, an issue or a ticket, and before you judge whether one is ready to
  start.
---

# Work items

Write each work item as the whole brief of the agent that picks it up. That agent has only the item.
Hand back each item you filed or changed, whether it is ready, and each decision in it that waits on
the owner. You're done when each item is filed and checked against [Ready](#ready).

## Key rules

- [One item, one outcome](#one-item-one-outcome): split by outcome, never by size.
- [Write it to the template](#write-it-to-the-template): Outcome, Context, Depends on, Acceptance,
  Out of scope and Permissions.
- [Acceptance](#acceptance): write one criterion for each result, as what done looks like, and leave
  the proof to whoever does the work.
- [Keep the owner's words](#keep-the-owners-words): copy the words that decide something, and ask
  the owner before you change what the item asks for.
- [Ready](#ready): the test an item passes before work starts.

## One item, one outcome

File one item for each outcome that can land by itself. Keep one outcome in one item, however large.
Whoever designs the work splits it into pull requests.

Write the title as the outcome, in plain lowercase: "password reset emails arrive within a minute".
A list of titles then reads as a list of results.

## Write it to the template

Paste the block, and replace its example values, which describe an invented app. Delete each
`<!-- -->` comment. Keep Outcome and Acceptance, and delete any other section that you leave empty.

```markdown
## Outcome

<!-- 1 to 3 sentences: what is true when the work is done. For a bug, what happens now too. Give the end state. The next agent picks the steps. -->

Someone who asks for a password reset gets the email within 1 minute. Today the email can take an
hour.

## Context

<!-- Each fact the next agent can't find alone: links, earlier pull requests, the owner's decisions. For a bug, the steps that reproduce it, with their output. -->

- Reset emails wait in the same queue as the weekly newsletter, so a large newsletter delays them.
- The owner wants reset emails sent first, and doesn't want a second email provider.

## Depends on

<!-- Each work item that must be done first, as a link. -->

- [the email queue sends urgent emails first](<link to the item>)

## Acceptance

<!-- On each line, write one criterion: what done looks like, as someone would see it. Leave out how to prove it. -->

- [ ] Someone who asks for a password reset gets the email within 1 minute, even while a newsletter
      is sending.

## Out of scope

<!-- Only what the owner or the request excludes. Invent no limit. -->

- The wording of the reset email.

## Permissions

<!-- Each thing the next agent may do beyond its own branch and pull request, in the owner's words: a deploy, a paid API with its spend limit, a migration, a post under the owner's name. Grant nothing yourself. -->

- Deploy to staging, to try it with a real inbox.
```

For work that ends in an answer, such as an investigation, add `## Questions to answer`. List each
question with the decision that its answer informs.

Leave the Sketch and Constraints sections to whoever designs the work, as the
[design-docs](../design-docs/references/work-item.md) skill says.

## Acceptance

Write each acceptance criterion as one plain sentence about what done looks like, as someone would
see it: a person using the product, a developer calling the code, or one of the repo's checks. Write
one result per criterion.

Leave how to prove it to whoever does the work. They read the code before they choose, and pick the
proof that fits: a test, a journey, a command and its output, or a CI check.

Write a criterion for each result this work changes, and for behaviour it must keep that nothing in
the repo proves yet. Leave out what every change must pass anyway: the existing tests, lint and
typecheck, CI, and the review. Leave out a result that shows only after a release, because the work
ends before the release.

Good criteria:

- The lockfile resolves zod to 4.1.x.
- Lint flags a promise that is called and never awaited.
- The repo passes lint with the rule on.
- Someone who asks for a password reset gets the email within a minute, even while a newsletter is
  sending.
- A VM that sleeps and wakes still has the files written before it slept.
- The test-layout check passes a `tests/` folder next to a `Cargo.toml`, and still fails one without
  it.
- `kite deploy` with no region says which flag to pass, and exits with code 2.
- The retry helper is gone, and nothing calls it.

Criteria to rewrite:

- "A unit test in `reset-queue.test.ts` asserts the reset email sends first." That's a test plan.
  Write the result: "A reset email goes out before the newsletter emails already waiting."
- "All tests pass in CI." When CI already gates every merge, leave the criterion out. When the work
  is to make CI run the tests, write that result: "CI runs the unit tests on every pull request."
- "The call feels right." Nobody can see that. Name something that can be seen or counted, or leave
  the criterion out.

When a criterion needs something outside this item's work, such as a fixture or an API, list the
item for that work under Depends on.

## Keep the owner's words

Copy the owner's words into the item where they decide something: a name, a value, an example.
Sharpen the wording of the outcome and the acceptance criteria yourself, as long as you keep the
result the owner asked for.

Keep each open question in Context until it is settled, and start its line with who settles it: "For
the owner", "For a spike" or "For a measurement". Ask the owner, with the options and your
recommendation, before you make:

- a change to the outcome;
- behaviour that the outcome doesn't ask for;
- a weaker form of a limit that the owner set, such as a higher spend limit;
- a choice that costs money, touches security, or can't be undone.

Ask nothing that the item or an earlier answer already settles.

## Ready

When an item isn't ready, file it anyway, and say in your reply what it lacks. An item is ready when
all of these hold:

- An agent that reads only the item can say what done looks like.
- Acceptance has at least one criterion.
- Each item it depends on is done.
- Neither Context nor a design doc the item links holds a "For the owner" question. A question for a
  spike or a measurement doesn't block the item.
- No merged pull request already does the work.

**Reply:** each item you filed or changed, whether it is ready, and each decision that waits on the
owner.
