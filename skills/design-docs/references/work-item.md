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
   [Write the acceptance criteria](#write-the-acceptance-criteria) says. Delete each other section
   that you leave empty.
5. When a design doc covers some of the work, link the doc's section under each heading of the work
   item that the doc covers. Write only what the doc leaves out, and repeat none of the doc's text.

Add each section of the [work-items template](../../work-items/SKILL.md#write-it-to-the-template)
that this block lacks, such as Context and Permissions, where that template puts it. Write the
owner's decisions and each open question there, and each choice you made alone under Designer's
calls and assumptions.

When the plan for the work changes later, rewrite each section that changed. Untick each Acceptance
criterion that no longer holds, and give the reason in a comment on the issue.

## Write the acceptance criteria

Write each acceptance criterion as [Acceptance](../../work-items/SKILL.md#acceptance) in the
work-items skill says: what done looks like, and never how to prove it. Whoever builds the work
picks the proof after reading the code.

## Template

````markdown
## Outcome

<!-- 1 or 2 sentences: what is true when the work is done. -->

Someone who asks for a password reset gets the email within 1 minute, even while a newsletter goes
out.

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

## Designer's calls and assumptions

<!-- List each choice the designer made without the owner, and each fact the designer took on trust, as SKILL.md's "Say who decided and what you assumed" says. Put the rule a choice sets in Constraints. Start each assumption with "Assumes", and give how the designer knows it, the check the builder runs before building on it and what the builder does when the check fails. -->

- **The emails module is the only caller of the email provider.** One caller can count every email
  that goes out.
- **Assumes the provider takes 50 emails a second.** Its pricing page lists that limit. Before
  building the queue, the builder sends 50 emails in one second to the provider's sandbox. When the
  sandbox refuses any, the builder slows the newsletter so reset emails still go out within 1
  minute, and writes in the PR what changed, why, and what the check showed.

## Accepted risks

<!-- List each failure the design lets happen, with whom it reaches, how they notice, and how it's put right, or that you can name nobody it reaches. -->

- **An email goes out twice when the sender stops after the provider takes it.** The person it's for
  sees two copies and can delete one.

## Acceptance

<!-- On each line, write what done looks like, as someone would see it. -->

- [ ] Someone gets the reset email within 1 minute while a newsletter goes out.

## Out of scope

<!-- Follow the comment under Out of scope in the work-items template. -->

- The wording of the reset email.
````
