# Architecture docs

A reader opens an architecture doc in `docs/architecture/` before they change a subsystem, with the
code open beside it. A subsystem is one concept, such as how a job's lease passes between workers,
however many packages implement it. Write what the code can't show that reader: how the subsystem
behaves, why it behaves that way, and what a change must keep true. Leave out what copies the code.
Follow the [docs-writing skill](../SKILL.md) throughout, and the rules on the opening and on
diagrams in [Doc files](./doc-files.md).

Contents: [the shape](#write-the-doc-in-this-shape) · [revising](#revise-the-draft-once) ·
[an example](#an-example) · [what stays out](#cut-what-copies-the-code) ·
[when to edit](#edit-the-doc-only-when-the-design-changes) ·
[when to rewrite](#rewrite-a-doc-that-copies-the-code) ·
[the set of docs](#shape-the-set-of-docs-around-concepts)

## Write the doc in this shape

Copy this template, and replace each part in angle brackets:

```markdown
# <The subsystem's plain name>

<What the subsystem does, in the domain's words, in three to six sentences. State the one idea the rest follows from, and what follows from it.>

<One mermaid diagram, when the doc is about one pipeline, state machine or topology, as [Doc files](./doc-files.md#diagrams-for-pipelines-state-machines-and-topologies) says.>

<Each term the opening uses that a reader can't resolve, defined by what it does.>

<What the neighbouring docs own, with a link to each.>

## <A noun from the subsystem>

<How this part behaves, where it meets another part, and which part owns each piece of state it keeps, as prose. Join each fact to what follows from it.>

## <The next noun>

<How this part behaves, where it meets another part, and which part owns each piece of state it keeps, as prose. Join each fact to what follows from it.>
```

- **Give the title the name people already use,** such as "Queues" or "The stock ledger". A reader
  looks for the subsystem by that name.
- **Open in the domain's words.** The reader thinks in the domain's terms before they know the code,
  so name a package only by what it does, never by its path. Open with what the subsystem does and
  the one idea the rest of the design follows from.
- **Name each section for a thing in the subsystem,** such as "Reservations" or "Where a count comes
  from". Use no heading that would fit any doc, such as "Invariants", "Structure" or "How it works",
  because the doc then takes the heading's shape and loses the subsystem's.
- **Write each section as prose that joins a fact to what follows from it,** with "so" or "because":
  "A job stays in the database until a worker finishes it, so a job that waits between two drains is
  never lost." The reader learns the behaviour and the rule it gives in one sentence. A sentence
  that states only what the code does next, with nothing following from it, is a copy of the code.
- **State a rule where it applies,** in the section about the thing it governs. When several rules
  govern one thing, list them under that thing's heading, each as one sentence followed by what it
  guarantees or how it holds. Write no section that collects the rules of the whole doc.
- **Tell the reader what a change must do,** as an instruction, in the place it applies: "Make each
  handler's effects safe to repeat with the job's ID."
- **Give a reason beside the fact it explains,** as a clause or one short sentence. Write no
  paragraph that defends a choice. Keep a rejected alternative only when it stops a reader making a
  tempting wrong change. Put the alternatives you rejected in a decision record when the choice
  passes
  [the tests for one](../../design-docs/references/decision-record.md#decide-whether-to-write-one),
  and in the PR description otherwise.
- **Give a part a section only when a reader with its code open would still change it wrongly.**
  Before you write a section, name the wrong change it stops, such as writing a row that the next
  rebuild deletes. When you can name none, leave the part out: the code describes it. Cover only the
  parts that mislead, so a subsystem with 12 parts may get 5 sections.
- **Leave out a fact that nothing follows from.** After you draft a section, read each sentence and
  ask what a reader does differently for knowing it. Give the sentence its reason or its
  consequence, or cut it. Keep a bare fact that a change could break, as
  [Revise the draft once](#revise-the-draft-once) says. When a section has only such sentences, cut
  the section.
- **Keep the doc short.** A small subsystem gets a doc under a page. When
  [the length check](./docs-tree.md#length) flags yours, cut the sections that stop no wrong change
  before you split it.

State each rule as wide as the code enforces it, and no wider. Before you write "every", "never",
"only" or "always", look for the case that breaks it: a feature that is off, a crash between two
steps, a retry, a second caller, a path that skips the helper. When you find one, narrow the
sentence to the rule the code enforces, or cut it. Keep an exception only when a change must keep it
too, in a sentence of its own after the rule, as the house rules say. Never list each case the code
branches on: that list copies the code. A wrong rule misleads a reader more than a missing one, so
check each against the code, and when you review a doc too.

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
4. Define each term a reader new to the subsystem can't resolve, by what it does. Define it in the
   sentence where the doc first uses it. Define a term from the opening in the terms paragraph that
   the template puts after the opening and its diagram. Define a term the code coined, such as a
   kind of key, and a part another doc owns, such as a runner that a neighbouring subsystem
   provides. For a part another doc owns, link that doc as well. When the doc uses a term once,
   describe the thing and drop the term.
5. List each sentence that says "every", "never", "only", "always", "nothing", "each" or "no", or
   states a rule with no condition. Search the code for the case that breaks each one, and narrow or
   cut the sentence as [Write the doc in this shape](#write-the-doc-in-this-shape) says. Your draft
   states rules wider than the code, because you wrote each from the path you read.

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
when the two differ. Fix a wrong total by rebuilding it. Fix a wrong entry by appending a correcting
entry, never by editing the total, because the next rebuild would undo the edit.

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
  the thing by its role: "the decision point", never its folder. Layout names go stale when the code
  moves, and they pull the doc toward retelling the code. This is stricter than
  [Doc files](./doc-files.md#state-a-rule-in-place-of-a-copy), which allows a directory. Keep a name
  the reader searches for and no plain name would find, such as a command, a path the reader types,
  a state, a config key, an environment variable, a record type, a tool name, a route or an error
  code, and the real name of a library or a product. A doc whose subject is the repo's layout keeps
  the package names it describes.
- **A procedure,** such as how to add a part to the subsystem. Move it to a runbook in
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
the doc. When most changes to a subsystem edit its doc, the doc copies the code, and it needs
[a rewrite](#rewrite-a-doc-that-copies-the-code).

When your change adds an exception to a rule, give the exception a sentence of its own after the
rule. When the rule already has an exception, rewrite the rule so that it covers every case, or cut
the rule when no short rule does.

## Rewrite a doc that copies the code

When about half of a doc or more fails the two questions in
[Cut what copies the code](#cut-what-copies-the-code), and the copies run through its sections,
rewrite it, because line edits keep the shape the doc took from the code. When the copies sit in one
section, cut that section instead. A review of such a doc gives the idea and the rules it found, so
the rewrite can start from them. To rewrite:

1. Read the code, not the old doc, for what the subsystem does and the rules it keeps. Look at what
   the tests name, and at each place the code refuses a caller.
2. Write a new doc from the template, in a new file, and revise it once, as
   [Revise the draft once](#revise-the-draft-once) says.
3. Copy no claim from the old doc, because its wrong claims carry into the new one. Before you
   delete the old doc, move each procedure and each fact with another owner to that owner.
4. Get one review of the new doc against the code, with the doc review in the
   [second-opinion](../../second-opinion/SKILL.md) skill, and fix it as
   [Act on the findings](../../second-opinion/references/doc-review.md#act-on-the-findings) there
   says.
5. Move the new doc to the old doc's path, replacing it. When the subsystem's name changed, give the
   new doc its new path, and delete the old doc. Search the repo for links to the old doc and to its
   headings, and point each at the doc, the heading or the code that now holds what it linked to.

When most docs in the set copy the code, rewrite each doc that meets the test above, one writer per
doc, then run one cold read and one deslop across the change, as [Check it](../SKILL.md#check-it)
says.

## Shape the set of docs around concepts

- **Keep an overview.** Write `overview.md` in `docs/architecture/` as a one-page view of the whole
  system, so a reader can find the doc they need. Give it a paragraph and a link for each of:
  - the path a request takes, end to end;
  - the topology: which processes and deployments exist, and how they reach each other;
  - the data: each store, and the shapes of data it holds;
  - each concern that cuts across the system.

  When you add an architecture doc, add a paragraph and a link for it to the overview, and write the
  overview first when the repo has none. Put that paragraph under the overview item that its
  subsystem belongs to, such as the data. Leave out what the product is and who it's for. The root
  README covers that.

- **Write one architecture doc per subsystem, not per package and not per feature.** A subsystem can
  span several packages, and a reader changing it needs all of it in one place. Give a feature built
  on a subsystem, such as one more connector, no doc of its own. When it bends one of the
  subsystem's rules, give it a section or a sentence in the subsystem's doc. Split a doc at a
  concept boundary.
- **Draw a diagram** for the overview's request path, and another for its topology. Every other doc
  follows the diagram rule in [Doc files](./doc-files.md).
