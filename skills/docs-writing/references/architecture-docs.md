# Architecture docs

A reader opens an architecture doc in `docs/architecture/` before they change a subsystem, with the
code open beside it. A subsystem is one concept, such as how a job's lease passes between workers,
however many packages implement it. Write what the code can't show that reader: how the subsystem is
put together, and what a change must keep true. Leave out what copies the code. Follow the
[docs-writing skill](../SKILL.md) throughout, and the rules on the opening and on diagrams in
[Doc files](./doc-files.md).

Contents: [what goes in](#write-the-idea-the-structure-and-the-invariants) ·
[what stays out](#cut-what-copies-the-code) ·
[when to edit](#edit-the-doc-only-when-the-design-changes) ·
[when to rewrite](#rewrite-a-doc-that-copies-the-code) ·
[the set of docs](#shape-the-set-of-docs-around-concepts)

## Write the idea, the structure and the invariants

Write these three, in this order:

1. **The idea.** Open with what the subsystem does, in the domain's own terms, and the one idea that
   the rest of the design follows from. The reader thinks in the domain's terms before they know the
   code, so name the package that implements it only by what it does, never by its path.
   - Bad: "`libs/<package>` holds the ledger row, the two counters, and the reserve function."
   - Good: "Every order a buyer places at a warehouse takes its stock from one place: that
     warehouse's stock ledger. The ledger is a single sequence of entries running forward, so the
     stock on hand is always the sum of the entries."
2. **The structure.** Name each part by its role. Say where one part ends and the next begins, and
   which part owns each piece of state.
3. **The invariants.** An invariant is a rule that holds whatever a caller does, and that every
   change must keep. Give the invariants a list of their own, under a heading that names what they
   protect, such as "What keeps the stock count exact". State each in at most three sentences: the
   rule, what it guarantees or what breaks without it, and its one exception when it has one.

   > Only the order that reserved a unit ships it. The ledger refuses a shipment from any other
   > order, so two orders never ship the same unit.

Give a reason only beside the fact it explains, as a clause joined by "so" or "because", or as one
short sentence. Write no paragraph that explains or defends a choice. Keep a reason or a rejected
alternative only when it stops a reader making a tempting wrong change, such as why the ledger
orders entries by sequence and never by the clock. Put the alternatives you rejected in a decision
record when the choice passes
[the tests for one](../../design-docs/references/decision-record.md#decide-whether-to-write-one),
and in the PR description otherwise.

Check each invariant against the code before you write it, and when you review one: a wrong
invariant misleads a reader more than a missing one.

A doc that holds these three is short. When yours runs long, look for a copy of the code in it
before you split it.

## Cut what copies the code

Ask two questions of each paragraph, list and table:

- With the code open, would the reader miss it? Cut what they would learn from the file. Keep what
  the code leads a reader to get wrong, such as a hash that looks like a proof and proves nothing
  about the value beside it.
- Would a refactor that keeps the structure and every invariant make it false? Then it copies the
  code. Cut it, or write the rule that the refactor keeps.

Each of these fails one of the questions, or has another owner:

- **An account of one function or one decision, step by step or branch by branch.** The reader can
  open it. Write what the steps guarantee: in place of the order of 6 checks, write "every check
  that can refuse a request runs before any check that can accept it". Keep the path that a piece of
  work takes across several parts, such as from a device's queue to the server that settles it, told
  once and whole, with what each step guarantees. A reader who has only one part's code open gets
  the rest wrong. Keep a case that the invariants alone don't settle, such as what a worker does
  with a job whose lease it never saw.
- **One entry for each member of a list in the code,** such as each state, error code, field, flag
  or config key, when adding a member is routine work. Write the rule every member follows, and name
  a member only when it breaks that rule. Keep reference in the code, or in a page generated from
  it. When the doc holds the only description of each member, move each description into the code
  beside its member before you cut the list. Keep a list when removing a member would change the
  design, such as each input a server derives again because it trusts none of what the client sent.
  State the rule the members follow first, then the list.
- **A procedure,** such as how to add a part to the subsystem. Move it to a runbook in
  `docs/runbooks/`, and write that runbook when the repo has none for it.
- **What someone who uses the product sees and does.** Put it in a guide, in `docs/guides/`.
- **Design the code doesn't implement yet.** Put it where the
  [design-docs](../../design-docs/SKILL.md#choose-where-the-design-goes) skill says.

## Edit the doc only when the design changes

Edit an architecture doc when your change does one of these:

- It makes a sentence in the doc false. Rewrite that sentence in place.
- It adds, removes or changes an invariant. Add it to the list, delete it, or rewrite it there.
- It adds or removes a part, or moves a piece of state to another owner.

Leave the doc alone for every other change: a fix inside what the doc already says, a new option or
failure path, a rename, a tuned value. Most changes leave the design as it is, and need no edit to
the doc. When most changes to a subsystem edit its doc, the doc copies the code, and it needs
[a rewrite](#rewrite-a-doc-that-copies-the-code).

When your change adds an exception to an invariant, give the exception a sentence of its own after
the rule. When the invariant already has an exception, the rule is wrong as written: rewrite the
invariant so that it covers every case.

## Rewrite a doc that copies the code

When about half of a doc or more fails the two questions in
[Cut what copies the code](#cut-what-copies-the-code), and the copies run through its sections,
rewrite it, because line edits keep the shape the doc took from the code. When the copies sit in one
section, cut that section instead. To rewrite:

1. List each fact the doc states, one line each. Mark each one to keep, to move or to drop. Keep the
   idea, the structure, each invariant, and each path, case and list that
   [Cut what copies the code](#cut-what-copies-the-code) keeps. Move each fact that has another
   owner to the owner that section names, such as a description to the code and a procedure to a
   runbook. Drop a copy.
2. Read the code for invariants the doc never states. Look at what the tests name, and at each place
   the code refuses a caller.
3. Check each fact you keep against the code.
4. Close the old doc, and write a new one from your list.
5. Search the repo for links to the old doc's headings. Point each at the heading, the doc or the
   code that now holds what it linked to.

When you review such a doc, hand back one finding in place of a list of line edits to the copies:
that the doc needs this rewrite, with the idea and the invariants you found. Hand back each wrong
fact as its own finding.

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

- **Write one architecture doc per subsystem, not per package.** A subsystem can span several
  packages, and a reader changing it needs all of it in one place. Split a doc at a concept
  boundary.
- **Link the docs whose concepts this one uses**, after the opening sentences and any diagram that
  follows them, with one sentence on what each covers, so the reader can open those docs beside this
  one. An invented example:

  ```markdown
  [Replay verification](./<doc>.md) covers the verifier that proves a stream and settles it.
  ```

- **Draw a diagram** for the overview's request path, and another for its topology. Every other doc
  follows the diagram rule in [Doc files](./doc-files.md).
