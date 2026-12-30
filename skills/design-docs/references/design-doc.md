# Design doc template

Read [SKILL.md](../SKILL.md) first, for what goes in each section and for who the owner and the
builder are.

Describe the system the work will build, in the present tense. Once the work is built, the
architecture doc describes the system, and you delete the design doc. The
[docs/ tree](../../docs-writing/references/docs-tree.md) in docs-writing allows a design for unbuilt
work in `docs/` on that condition.

- [Write a design doc](#write-a-design-doc)
- [Split a long design](#split-a-long-design)
- [Close out a design doc](#close-out-a-design-doc)

## Write a design doc

1. Copy the block below to `docs/design/<work>.md`, where `<work>` names the work in kebab case,
   such as `urgent-emails`.
2. Replace the example values. They describe an invented app.
3. Delete each `<!-- -->` comment.
4. Delete Shape when the design is one function or one type. Delete Decisions, Designer's calls and
   assumptions, Accepted risks, Out of scope and Open questions when they have nothing to say. Keep
   every other section.
5. Leave file paths out of the text and the code. The builder finds a symbol by name. Links to other
   docs are fine.
6. Show each contract once, as a code block in Contracts. In another section, name the contract and
   leave its shape to that block. A second copy drifts from the first.

````markdown
# <Work name>

- **Decision records:** [0012](../decisions/0012-urgent-emails-go-first.md)

<!-- Decision records lists each record the design links; delete that bullet when there are none.  -->

<!-- The summary: 2 or 3 sentences on what changes, for whom, and the approach in one line. -->

A password reset email waits behind the weekly newsletter, sometimes for an hour. The email queue
gets a priority, so an urgent email goes out before every newsletter email that waits.

## Shape

<!-- One mermaid diagram of the main path, 10 nodes or fewer. Errors and retries go in Constraints. With no flow to show, draw the parts and what each one owns. -->

```mermaid
flowchart LR
  page[reset page] -->|"emails.send"| queue[email queue]
  queue -->|"urgent first"| sender
  sender --> provider[email provider]
```

## Contracts

<!-- The call first, with a result in a comment that matches its type. Then the types, each one defined here or named with the module that owns it. Name the module that owns each new type in a comment. For an HTTP endpoint, show the request and the response in an `http` block. For a table with no SQL settled, list its columns in a `text` block, one per line with the type and a comment. A rule for one field goes in a comment on that field.  -->

```ts
const email = await emails.send({ to, template: 'password-reset', priority: 'urgent' });
// → { emailID: 'e_8f2', queuedAt: '2026-03-02T10:15:00Z' }
//   or { error: 'unknown-template', template: 'password-reset' }
```

```ts
// emails module. Adapters: the email provider, and an in-memory fake for tests.
interface EmailQueue {
  send(input: SendEmail): Promise<QueuedEmail | UnknownTemplate>;
  cancel(emailID: string): Promise<void>; // idempotent
}

type SendEmail = { to: string; template: string; priority: 'urgent' | 'bulk' };
type UnknownTemplate = { error: 'unknown-template'; template: string };

interface QueuedEmail {
  emailID: string;
  queuedAt: string; // when the queue took the email
}
```

## Constraints

<!-- The rules the code must keep, one per line, each one a test could check: invariants, limits with numbers, failures and what happens on each, what must never happen. -->

- An urgent email leaves the queue before every bulk email that waits.
- An urgent email reaches the email provider within 1 minute, however many bulk emails wait.
- `cancel` of an unknown or sent email succeeds and changes nothing.
- The queue never drops a bulk email.

## Decisions

<!-- List each choice between options that the owner made, one line each, with its reason and a link to its decision record when one exists. Put a rule the code must keep in Constraints. -->

- **Urgent emails go first, in one queue.** One queue keeps one rate limit with the email provider.
  [0012](../decisions/0012-urgent-emails-go-first.md)

## Designer's calls and assumptions

<!-- First list each choice the designer made without the owner: the choice in bold, then its reason and the option it turned down, which a decision record needs at close-out. Put the rule a choice sets in Constraints. Then list each fact the designer took on trust, in bold and starting "Assumes", followed by how the designer knows it, the check the builder runs before building on it, and what the builder does when the check fails. -->

- **The emails module is the only caller of the email provider.** One caller can count every email
  that goes out. A direct call from the reset page would be faster to build, and its emails would go
  uncounted.
- **Assumes the email provider takes 50 emails a second.** Its pricing page lists that limit for the
  current plan. Before building the queue, the builder sends 50 emails in one second to the
  provider's sandbox. When the sandbox refuses any, the builder slows the newsletter so reset emails
  still go out within 1 minute, and writes in the PR what changed, why, and what the check showed.

## Accepted risks

<!-- List each failure the design lets happen and builds nothing to prevent: the failure in bold, then whom it reaches, how they notice, and how it's put right, or that you can name nobody it reaches. When the risk test in engineering-principles says that a failure matters, write a constraint instead. -->

- **An email goes out twice when the sender stops after the provider takes it.** It reaches the
  person the email is for, who sees two copies and can delete one.

## Builder decides

<!-- What the design leaves to the builder on purpose: names, layout, wording. Keep at least one line, so the owner sees what was left open. -->

- The names of internal functions and files.
- How the queue stores the priority.
- The wording of each error message.

## Out of scope

<!-- What a reader might expect this work to do, and it doesn't, with where it lives or why not. -->

- A second email provider. One provider sends every email.

## Open questions

<!-- Start each question's line with who settles it, as SKILL.md says. Then say what the code does until then. When the owner settles it, move the answer into Decisions. When a spike or a measurement settles it, write the result in the section it changes, such as Constraints. Then delete the question. -->

- **For the owner: is a receipt email urgent?** Until then, only a password reset is urgent.
````

## Split a long design

Split a design that passes about 400 lines with its code, so each builder reads only the part it
builds. Cut it where one part calls another through a contract, so each doc owns the contracts of
its part.

1. Make the folder `docs/design/<work>/`, with one doc per part, named after the part, such as
   `queue.md`.
2. Give the folder a `README.md` with the title, the Decision records bullet when the design links
   any, the summary, a Shape diagram of how the parts connect, a table of the docs, and each
   decision that spans parts.
3. Give each doc the sections above, with its own Shape diagram, and its own Decision records bullet
   when the part links any.
4. Add one `../` to each link out of the folder, such as `../../decisions/`.

## Close out a design doc

When you finish the last work item that the design covers, close out the design in the same PR:

1. Move each fact that still describes the system into its doc in `docs/architecture/`.
2. Write a record, from the [decision record template](./decision-record.md), for each choice in
   Decisions or in Designer's calls and assumptions that passes the tests in
   [Decide whether to write one](./decision-record.md#decide-whether-to-write-one) and has none.
3. Delete the design doc.
