# Work item template

Write each work item's description from this template. A work item is an issue in the work tracker,
such as a Linear or GitHub issue. Open one for each change that ships on its own. When
[Choose where the design goes](../SKILL.md#choose-where-the-design-goes) in SKILL.md calls for a
design doc, write it too, with the [design doc template](./design-doc.md), and link it as step 5
says.

To write the description:

1. Paste what is inside the block under [Template](#template), and write your own title.
2. Replace the example values. They describe an invented app.
3. Delete each `<!-- -->` comment.
4. Keep Outcome and Acceptance, and write the Acceptance lines as
   [Prove acceptance](#prove-acceptance) says. Delete each other section that has nothing to say.
5. When a design doc covers some of the work, link the doc's section under each heading of the work
   item that the doc covers. Write only what the doc leaves out, and repeat none of the doc's text.

When the plan for the work changes later, rewrite each section that changed. Untick each Acceptance
line whose evidence no longer holds, and give the reason in a comment on the issue.

## Prove acceptance

Write each Acceptance line and its evidence as [Acceptance](../../work-items/SKILL.md#acceptance) in
the work-items skill says, and check each line against its two tests. When no evidence for a line
passes both tests, rewrite the line as a behaviour that such evidence can prove. Move a line to a
follow-up item only when it holds an edge case that the outcome's bar doesn't need. Dropping a line
that the outcome needs changes the outcome, so ask the owner first.

A [wringer](https://github.com/zgeoff/wringer) verify CLI runs as `bun verify <command>`. The CLI
uses these terms as wringer's
[terms page](https://github.com/zgeoff/wringer/blob/main/docs/reference/terms.md) defines them:

- A **feature** is a named part of the repo that has its own verdict. Its `paths` are the globs of
  the files whose change can alter its behaviour.
- A **journey** is the commands that use one feature, and the end state that shows it works. The
  journey of each feature is in the repo's `verify` skill.
- A **verdict** is the record that `bun verify done` writes. It states that a feature works at its
  current fingerprint, on one target. A verdict goes stale once its feature's fingerprint changes.

Read the terms page for the other terms, such as fingerprint and target.

In CI, `bun verify gate` fails a PR when a changed feature has no verdict at its current
fingerprint. When the Acceptance line names the feature, a reviewer finds the line's verdict among
the ones `bun verify gate` checks. To earn that verdict, the builder drives the feature's journey,
then runs `bun verify done`.

## Template

````markdown
## Outcome

<!-- 1 or 2 sentences: what is true when the work is done, and how complete and how reliable it must be. -->

Someone who asks for a password reset gets the email within 1 minute, even while a newsletter goes
out. Best effort is enough: when the email provider loses an email, the person asks again.

## Depends on

<!-- The work items that must be done first, as links. Delete the section when there are none. -->

- [The reset page sends its email through the emails module](<link to the issue>)

## Sketch

<!-- Sketch the function or type at the module's boundary that this work adds or changes, as SKILL.md's "Show contracts as code" says. Show only what changes, in 20 lines at most. -->

```ts
const email = await emails.send({ to, template: 'password-reset', priority: 'urgent' });
// → { emailID: 'e_8f2', queuedAt: '2026-03-02T10:15:00Z' }

// emails module, called by the password reset page
type SendEmail = { to: string; template: TemplateName; priority: 'urgent' | 'bulk' };
function send(input: SendEmail): Promise<QueuedEmail | UnknownTemplate>; // the queue sends each `urgent` email first
```

## Constraints

<!-- The rules the code must keep, one per line, each one a test could check. -->

- An urgent email reaches the email provider within 1 minute, however many bulk emails wait.
- The queue never drops a bulk email.

## Acceptance

<!-- Each line: what someone observes, and its evidence. -->

- [ ] Someone gets the reset email within 1 minute while a newsletter goes out. Evidence: the
      `password-reset` feature's verdict from `bun verify done` (journey changed).
- [ ] An urgent email leaves the queue before 10,000 bulk emails that wait. Evidence: a test of the
      queue's order.

## Out of scope

<!-- Each thing a reader might expect this work to do that it leaves out, including each edge case left to a follow-up item. -->

- The wording of the reset email.
- A resend when the email provider is down ([follow-up](<link to the issue>)).
````
