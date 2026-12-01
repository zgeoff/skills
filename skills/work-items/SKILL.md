---
name: work-items
description:
  Writes a work item that an agent can design or build from alone, in any tracker - one outcome, the
  facts the next agent can't find, what is out of scope, acceptance lines with their evidence, and
  the owner's open decisions kept as questions. Load it before you file, rewrite, split or triage a
  work item, an issue or a ticket, and before you judge whether one is ready to start.
---

# Work items

Write each work item as the whole brief of the agent that picks it up. That agent has only the item.
Hand back each item you filed or changed, whether it is ready, and each decision in it that waits on
the owner. You're done when each item is filed and checked against [Ready](#ready).

## Key rules

- [One item, one outcome](#one-item-one-outcome): split by outcome, never by size.
- [Write it to the template](#write-it-to-the-template): Outcome, Context, Depends on, Acceptance,
  Out of scope and Permissions.
- [Acceptance](#acceptance): a few lines, each one proving what this change adds, with evidence the
  agent produces on its own machine in minutes.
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

<!-- 1 to 3 sentences: what is true when the work is done, and how complete and how reliable it must be. Best effort is a valid answer. For a bug, also say what happens now. Give the end state. The next agent picks the steps. -->

Someone who asks for a password reset gets the email within 1 minute. Today the email can take an
hour. Best effort is enough: when the email provider loses an email, the person asks again.

## Context

<!-- Each fact the next agent can't find alone: links, the files involved, earlier pull requests, the owner's decisions. For a bug, the steps that reproduce it, with their output. -->

- Reset emails wait in the same queue as the weekly newsletter, so a large newsletter delays them.
- The owner wants reset emails sent first, and doesn't want a second email provider.

## Depends on

<!-- Each work item that must be done first, as a link. -->

- [the email queue sends urgent emails first](<link to the item>)

## Acceptance

<!-- One line for each thing someone observes, with the check that proves it. -->

- [ ] A reset email reaches the email provider within 1 minute while a newsletter goes out.
      Evidence: a test in `email/send-queue.test.ts` that queues 10,000 newsletter emails first.
- [ ] The reset page tells the person to expect the email within a minute. Evidence: a screenshot of
      the page.

## Out of scope

<!-- What the owner or the request excludes, and each edge case that the outcome's bar doesn't need, with a link to the follow-up item that holds it. Invent no other limit. -->

- The wording of the reset email.
- A resend when the email provider is down ([follow-up](<link to the item>)).

## Permissions

<!-- Each thing the next agent may do beyond its own branch and pull request, in the owner's words: a deploy, a paid API with its spend limit, a migration, a post under the owner's name. Grant nothing yourself. -->

- Deploy to staging, to try it with a real inbox.
```

For work that ends in an answer, such as an investigation, add `## Questions to answer`. List each
question with the decision that its answer informs.

Leave the Sketch and Constraints sections to whoever designs the work, as the
[design-docs](../design-docs/references/work-item.md) skill says.

## Acceptance

Write a line only for what this change adds. The agent that does the work produces the evidence for
every line before it hands the work back, so keep the lines few and the evidence cheap. Check each
line against two tests:

1. **It proves something this change adds.** The repo runs its existing tests, its CI, its hooks and
   its review on every change anyway. Leave out a line that one of them already proves: the agent
   would prove it twice.
2. **The agent can produce its evidence on its own machine, in minutes.** The agent often works on a
   small machine, and a slow run there can stall the work. CI runs the heavy checks after the agent
   hands the work back.

Write each line as one thing that someone observes, and name the check that proves it. Leave out
whether the check passed: the agent runs the check and records the outcome.

This evidence usually passes both tests:

- a test that the agent adds or changes, named by its file and what it asserts;
- a feature's verdict from the repo's `bun verify` CLI, when the work adds the feature or changes
  its journey to cover the new behaviour. The new or changed journey proves something no earlier run
  did. Say so in the line: "Evidence: the `password-reset` verdict (journey changed)". Run
  `bun verify features` to list the features;
- a screenshot or a recording, for a change to what a person sees on screen;
- the command to run and the result it should show, such as the version the lockfile resolves;
- the change's one cold read and deslop, for a line about prose.

This evidence usually fails a test:

- an existing test, or the verdict of a feature whose journey the work leaves as it is. The repo
  runs its tests on every change anyway. When the work changes a feature's files, the verify gate
  asks for its verdict with no line to ask for it. When the work leaves the feature alone, its
  verdict proves nothing new.
- a script that runs a whole test suite. It is slow, and CI runs the suite anyway.
- an end-to-end test, or any test that needs a browser, a container or a running service. Each is
  slow to set up on a small machine, and CI runs it. The agent may still write one.
- a CI check, the verify gate or the pull request review. The agent can't produce any of them on its
  own machine in minutes, and each one runs on every change anyway.
- a check that you can run only after a release, because the work ends before the release.

The lists show the usual case. Judge any evidence by the two tests, whichever list it sits in or
when neither list has it: a browser test that runs in seconds and proves something new passes both.

Then check the lines as a whole:

- When a line's evidence is a test or a verdict, write the line so that its check fails today and
  passes when the work is done.
- Keep to about 6 lines. More lines usually mean more than one outcome, or edge cases. Split the
  outcomes, as [One item, one outcome](#one-item-one-outcome) says. Move each edge case that the
  outcome's bar doesn't need to Out of scope, with a follow-up item for it.
- When a line needs something outside this item's work, such as a fixture or an API, list the item
  for that work under Depends on.

## Keep the owner's words

Copy the owner's words into the item where they decide something: a name, a value, an example.
Sharpen the wording of the outcome and the acceptance lines yourself.

Keep each open question in Context, marked "For the owner", until the owner answers. Ask the owner,
with the options and your recommendation, before you make:

- a change to the outcome;
- behaviour that the outcome doesn't ask for;
- a weaker form of a limit that the owner set, such as a higher spend limit;
- a choice that costs money, touches security, or can't be undone.

Ask nothing that the item or an earlier answer already settles.

## Ready

When an item isn't ready, file it anyway, and say in your reply what it lacks. An item is ready when
all of these hold:

- An agent that reads only the item can say what done looks like.
- Acceptance has at least one line, with its evidence.
- Each item it depends on is done.
- Context holds no "For the owner" question.
- No merged pull request already does the work.

**Reply:** each item you filed or changed, whether it is ready, and each decision that waits on the
owner.
