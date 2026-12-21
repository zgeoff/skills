# Architecture docs

Write architecture docs in `docs/architecture/` for readers who have the code open and are about to
change it. Give each doc one concept a reader could misunderstand by reading only part of the code,
such as how workers pass a job's lease between them. The
[overview](#shape-the-set-of-docs-around-concepts) is the one doc that covers the whole system.
Cover the whole concept, wherever the code implements it. Explain how the concept works, why it
works that way, and what a change must preserve. Leave out what copies the code. Follow the
[docs-writing skill](../SKILL.md) throughout, and the rules on the opening and on diagrams in
[Doc files](./doc-files.md).

Contents: [the shape](#write-the-doc-in-this-shape) · [revising](#revise-the-draft-once) ·
[an example](#an-example) · [what stays out](#cut-what-copies-the-code) ·
[when to edit](#edit-the-doc-only-when-the-design-changes) ·
[when to rewrite](#rewrite-a-doc-that-copies-the-code) ·
[the set of docs](#shape-the-set-of-docs-around-concepts)

## Write the doc in this shape

Copy this template, and replace each part in angle brackets:

```markdown
# <The concept's plain name>

<What the concept does, in the domain's words, in three to six sentences. State the one idea the rest follows from, and what follows from it.>

<One mermaid diagram, when the doc is about one pipeline, state machine or topology, as [Doc files](./doc-files.md#diagrams-for-pipelines-state-machines-and-topologies) says.>

<Each term the opening uses that a reader can't resolve, defined by what it does.>

<What the neighbouring docs own, with a link to each.>

## <A noun from the concept>

<How this part behaves, where it meets another part, and which part owns each piece of state it keeps, as prose. Join each fact to what follows from it.>

## <The next noun>

<How this part behaves, where it meets another part, and which part owns each piece of state it keeps, as prose. Join each fact to what follows from it.>
```

- **Give the title the name people already use,** such as "Queues" or "The stock ledger". A reader
  looks for the concept by that name.
- **Describe the system, with the system as its subject.** Say what each part does and why: "A
  verifier settles a position only while it holds that position's exclusive claim, so two verifiers
  never settle the same one at once." Write no orders such as "Claim the oldest position": the
  reader can't tell whether the code already does it, and learns the rule without the machine behind
  it. In an architecture doc, follow this in place of "Lead with what the reader does" and "Say who
  does what" from the docs-writing skill.
- **Open in the domain's words.** The reader thinks in the domain's terms before they know the code,
  so name a package only by what it does, never by its path. Open with what the concept does and the
  one idea the rest of the design follows from.
- **Name each section for a thing in the concept,** such as "Reservations" or "Where a count comes
  from". Use no heading that would fit any doc, such as "Invariants", "Structure" or "How it works",
  because the doc then takes the heading's shape and loses the concept's.
- **Write each section as prose that joins a fact to what follows from it,** with "so" or "because":
  "A job stays in the database until a worker finishes it, so a job that waits between two drains is
  never lost." The reader learns the behaviour and the rule it gives in one sentence. A sentence
  that states only what the code does next, with nothing following from it, is a copy of the code.
- **State a rule where it applies,** in the section about the thing it governs. When several rules
  govern one thing, list them under that thing's heading, each as one sentence followed by what it
  guarantees or how it holds. Write no section that collects the rules of the whole doc.
- **State what a change must preserve as a property of the system,** in the place it applies: "Each
  handler's effects are safe to repeat with the job's ID, because a crash can run a job twice." The
  reader works out the change from the property and its reason.
- **Give a reason beside the fact it explains,** as a clause or one short sentence. Write no
  paragraph that defends a choice. Keep a rejected alternative only when it stops a reader making a
  tempting wrong change. Put the alternatives you rejected in a decision record when the choice
  passes
  [the tests for one](../../design-docs/references/decision-record.md#decide-whether-to-write-one),
  and in the PR description otherwise.
- **Give a part a section only when a reader with its code open would still change it wrongly.**
  Before you write a section, name the wrong change it stops, such as writing a row that the next
  rebuild deletes. When you can name none, leave the part out: the code describes it. Cover only the
  parts that mislead, so a concept with 12 parts may get 5 sections.
- **Leave out a fact that nothing follows from.** After you draft a section, read each sentence and
  ask what a reader does differently for knowing it. Give the sentence its reason or its
  consequence, or cut it. Keep a bare fact that a change could break, as
  [Revise the draft once](#revise-the-draft-once) says. When a section has only such sentences, cut
  the section.
- **Keep the doc short.** A small concept gets a doc under a page. When
  [the length check](./docs-tree.md#length) flags yours, cut the sections that stop no wrong change
  before you split it.

State each rule as wide as the code enforces it, and no wider. Before you write "every", "never",
"only" or "always", look for the case that breaks it: a feature that is off, a crash between two
steps, a retry, a second caller, a path that skips the helper. If you find a case that breaks the
rule, narrow the rule to what the code enforces or cut it. Keep an exception only if later changes
must preserve it. Put the exception in its own sentence after the rule, as the house rules say.
Leave out lists of branches because they copy the code. Check each rule against the code when you
write or review a doc, because a wrong rule misleads the reader more than a missing one.

## Revise the draft once

When you draft from the code, you retell the steps wherever the rule is hard to see, because the
steps are what the code shows. After you draft, go through the doc once, paragraph by paragraph:

1. Mark each paragraph that says what the code does next with nothing following from it, and each
   bullet that names a case without saying why it differs.
2. For each mark, ask what the steps protect: what goes wrong if someone reorders them, skips one,
   or crashes between two. Write that as the paragraph, and keep a step only when the rule needs it
   to make sense. When nothing goes wrong, cut the paragraph.
3. Where the code shows what happens and no reason for it, write what happens. A consequence you can
   trace in the code counts as a reason, such as a lock that keeps a reader from seeing half a
   write. Give no reason the code doesn't support. Keep such a bare fact only when a change could
   break it.
4. Define each term a reader new to the concept can't resolve, by what it does. Define it in the
   sentence where the doc first uses it. Define a term from the opening in the terms paragraph that
   the template puts after the opening and its diagram. Define a term the code coined, such as a
   kind of key, and a part another doc owns, such as a runner that another part of the system
   provides. For a part another doc owns, link that doc as well. When the doc uses a term once,
   describe the thing and drop the term.
5. List each sentence that says "every", "never", "only", "always", "nothing", "each" or "no", or
   states a rule with no condition. Search the code for the case that breaks each one, and narrow or
   cut the sentence as [Write the doc in this shape](#write-the-doc-in-this-shape) says. Check paths
   you skipped when you drafted, because a rule may hold only on the path you read.

Keep the reasons and consequences you added, even when the doc grows. When the length check then
flags it, cut a section that stops no wrong change.

## An example

An invented doc in this shape:

```markdown
# The stock ledger

Every order a buyer places at a warehouse takes its stock from one place: that warehouse's stock
ledger. The ledger is a single sequence of entries running forward, and the stock on hand is the sum
of the entries. The only stored count is a cache the ledger rebuilds from the entries, so two
readers at the same point in the ledger never disagree about one.

An entry is a signed quantity of one product. A reservation is a negative entry that an order holds
until it ships or lapses.

[Orders](./orders.md) owns the order that holds a reservation, and [receiving](./receiving.md) owns
the deliveries that add stock.

## Where a count comes from

A reader sums the entries up to a sequence number, so two readers at the same number get the same
count. The ledger keeps a running total per product as a cache, and rebuilds it from the entries
when the two differ. A correction is a new entry, never an edit to the cached total, because the
next rebuild would undo that edit.

Entries order by sequence number and never by time. The loading dock and the receiving desk write to
the same ledger on clocks that can disagree by seconds, and a count ordered by clock would let a
shipment land ahead of the delivery that stocked it.

## Reservations

The ledger refuses a reservation for units that another order holds, and payment needs a live
reservation, so a buyer never pays for a unit that another order already holds. Only the order that
reserved a unit ships it, and the ledger refuses a shipment from any other order.

A reservation lapses when its order goes unpaid past the hold time, and the lapse appends an entry
that returns the units. An order whose reservation lapsed reserves again before it takes payment,
and fails when the stock has gone, so the payment step must handle a refusal.
```

## Cut what copies the code

Ask two questions of each paragraph, list and table:

- With the code open, would the reader miss it? Cut what they would learn from the file. Keep what
  the code leads a reader to get wrong, such as a hash that looks like a proof and proves nothing
  about the value beside it.
- Would a refactor that keeps the design make it false? Then it copies the code. Cut it, or write
  the rule that the refactor keeps.

Each of these fails one of the questions, or has another owner:

- **An account of one function or one decision, step by step or branch by branch.** The reader can
  open it. Write what the steps guarantee: in place of the order of 6 checks, write "every check
  that can refuse a request runs before any check that can accept it". Write no numbered list of
  what the code does in order. Keep the path that a piece of work takes across several parts, such
  as from a device's queue to the server that settles it, told once as prose, with what each part
  guarantees. A reader who has only one part's code open gets the rest wrong. Keep a case that the
  rules alone don't settle, such as what a worker does with a job whose lease it never saw.
- **One entry for each member of a list in the code,** such as each state, error code, field, flag
  or config key, when adding a member is routine work. Write the rule every member follows, and name
  a member only when it breaks that rule. Keep reference in the code, or in a page generated from
  it. When the doc holds the only description of each member, move each description into the code
  beside its member before you cut the list. Keep a list when removing a member would change the
  design, such as each input a server derives again because it trusts none of what the client sent.
  State the rule the members follow first, then the list.
- **A name from the code's layout,** such as a file, a directory, a package path or a function. Name
  the part by its role so the doc stays accurate when code moves and focuses on the design. Leave
  out directory names here even when [Doc files](./doc-files.md#state-a-rule-in-place-of-a-copy)
  allows them. Keep a name the reader needs to search for by its exact wording, such as a command, a
  path the reader types, a state, a config key, an environment variable, a record type, a tool name,
  a route or an error code. Keep the real name of a library or product. When you document the repo
  layout, keep the package names you describe.
- **A procedure,** such as how to add a part to the concept. Move it to a runbook in
  `docs/runbooks/`, and write that runbook when the repo has none for it.
- **What someone who uses the product sees and does.** Put it in a guide, in `docs/guides/`.
- **Design the code doesn't implement yet.** Put it where the
  [design-docs](../../design-docs/SKILL.md#choose-where-the-design-goes) skill says.

## Edit the doc only when the design changes

Edit an architecture doc when your change does one of these:

- It makes a sentence in the doc false. Rewrite that sentence in place.
- It adds, removes or changes a rule that a later change must keep. State it in the section about
  the thing it governs.
- It adds or removes a part, or moves a piece of state to another owner.

Leave the doc alone for every other change: a fix inside what the doc already says, a new option or
failure path, a rename, a tuned value. Most changes leave the design as it is, and need no edit to
the doc. When most changes to a concept edit its doc, the doc copies the code, and it needs
[a rewrite](#rewrite-a-doc-that-copies-the-code).

When your change adds an exception to a rule, give the exception a sentence of its own after the
rule. If the rule already has an exception, write a short rule that covers every case when you can.
Keep only the exceptions a later change must preserve, each in its own sentence.

## Rewrite a doc that copies the code

When about half of a doc or more fails the two questions in
[Cut what copies the code](#cut-what-copies-the-code), and the copies run through its sections,
rewrite it, because line edits keep the shape the doc took from the code. When the copies sit in one
section, cut that section instead. A review of such a doc gives the idea and the rules it found, so
the rewrite can start from them. To rewrite:

1. Read the code, not the old doc, for what the concept does and the rules it keeps. Look at what
   the tests name, and at each place the code refuses a caller.
2. Write the doc from the template in a new file. Follow
   [Revise the draft once](#revise-the-draft-once).
3. Leave claims from the old doc out of the draft to avoid carrying over errors. Before you delete
   the old doc, move each procedure and each fact with another owner to that owner.
4. Use [second-opinion](../../second-opinion/SKILL.md) to get one review of the new doc against the
   code. Follow
   [Act on the findings](../../second-opinion/references/doc-review.md#act-on-the-findings).
5. Move the new doc to the old doc's path, replacing it. When the concept's name changed, give the
   new doc its new path, and delete the old doc. Search the repo for links to the old doc and to its
   headings, and point each at the doc, the heading or the code that now holds what it linked to.

When most docs in the set copy the code, set the docs again from the code, as
[Shape the set of docs around concepts](#shape-the-set-of-docs-around-concepts) says, and never from
the old docs' list. Delete every old doc in the same change, and have one writer write each new doc.
Point each link to an old doc at the new doc that covers what it linked to. After the rewrites, run
one cold read and one deslop across the change as [Check it](../SKILL.md#check-it) says.

## Shape the set of docs around concepts

- **Keep an overview.** Write `overview.md` in `docs/architecture/` as a one-page view of the whole
  system, so a reader can find the doc they need. Give it a paragraph and a link for each of:
  - the path a request takes, end to end;
  - the topology: which processes and deployments exist, and how they reach each other;
  - the data: each store, and the shapes of data it holds;
  - each concern that cuts across the system.

  When you add an architecture doc, add a paragraph and a link for it to the overview, and write the
  overview first when the repo has none. Put that paragraph under the overview item that its concept
  belongs to, such as the data. Leave out what the product is and who it's for. The root README
  covers that.

- **Write one architecture doc per concept a reader could misunderstand by reading only part of the
  code.** Cover rules that span the code, such as rate limits or error handling, and flows readers
  need to see end to end, such as how the system settles offline progress on reconnect. Put the
  whole rule or flow in one place so readers can see what their change affects.
- **Write no doc for a package, a service or a feature.** Mention a feature built on a concept, such
  as another connector, in the concept's doc only where a reader needs it to follow the flow or to
  see how one of the concept's rules applies.
- **Size each doc to its concept.** Use half a page if that covers a rule that spans the code, and
  use several pages if you need them to explain a whole flow. Give a small cross-cutting rule, such
  as how feature flags are read, its own short doc. Folded into a larger doc, it's lost to a reader
  who changes code elsewhere.
- **Draw a diagram** for the overview's request path, and another for its topology. Every other doc
  follows the diagram rule in [Doc files](./doc-files.md).
