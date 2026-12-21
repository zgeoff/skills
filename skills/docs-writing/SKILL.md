---
name: docs-writing
description:
  "Writes or reviews prose that gets committed to a repo: docs/, READMEs, AGENTS.md, skills and code
  comments. Builds on published standards, adds the house rules they don't cover, and holds the
  README and docs/ rules and the scripts that check them. Load it before you write, edit or review
  any of them."
---

# Writing docs

The reader of committed prose wasn't there. They didn't see the conversation, the ticket or the
diff. You know what every word refers to, so you can't feel where a sentence leans on that context.
Check for these on purpose:

- a sentence that only makes sense if you were there;
- a copy of the code;
- padding, such as a paragraph that defends a decision nobody attacked;
- prose that keeps every rule and still reads like a machine wrote it.

When you write, run the checks, one cold read and one deslop, as [Check it](#check-it) says, and
hand back the files you changed, the check output and what the cold read found. When you review, run
only the chex command. List the facts each changed file states, and check each against the code or
the doc that owns it, then against [What goes in](#what-goes-in). Then read the file against every
other section, and hand back each finding with its line and the quoted rule. For an architecture doc
that needs [a rewrite](./references/architecture-docs.md#rewrite-a-doc-that-copies-the-code), hand
back only that finding.

When the `skill-writing` skill disagrees with this one about a skill, or `design-docs` about a
design or a decision record, follow that skill. When a repo's `project-docs-writing` skill disagrees
with this one, follow that skill for all the repo's prose, code comments included.

## Key rules

- [Cut words, keep it readable](#cut-words-keep-it-readable): when a rule makes a sentence worse,
  fix the sentence another way.
- [Standards](#standards): Google style for sentences, ASD-STE100 for instructions, Global English
  for one reading per sentence.
- [What goes in](#what-goes-in): the present system, nothing a reader can get from the code, an edit
  only when a code change makes the doc wrong or changes the design, one doc per fact.
- [House rules](#house-rules): lead with what the reader does, name the actor, use plain names, and
  cut the tells of machine-written prose.
- [Shape the doc](#shape-the-doc): a list, a table or numbered steps where each fits.
- [Check it](#check-it): the chex checks, then one cold read, or an edit reviewer for an edit to an
  existing doc, and one deslop.

## References

- [Doc files](./references/doc-files.md): writing or reviewing any file in `docs/` or a README.
- [Architecture docs](./references/architecture-docs.md): writing, editing or reviewing a doc under
  `docs/architecture/`, and deciding whether a code change needs an edit to one.
- [The docs/ tree](./references/docs-tree.md): deciding where a doc goes, or writing a spike. For a
  design or a decision record, load the [design-docs](../design-docs/SKILL.md) skill.
- [READMEs](./references/readmes.md): writing or reviewing a README, with Doc files open too.
- [Edit reviewer](./references/edit-reviewer.md): checking an edit to an existing doc.

## Cut words, keep it readable

Write so a tired engineer understands on the first read:

- **Cut every word that does no work.**
- **When a rule makes a sentence worse, fix the sentence another way.**

Vary the rhythm. Use a short sentence for what the reader must remember, and a longer one for a fact
with its condition. Be specific. Write "a column rename fails the build" in place of "schema changes
can cause issues".

## Standards

- **[Google developer documentation style](https://developers.google.com/style), for sentences:**
  - "you", and the present tense;
  - the condition before the instruction;
  - the common case first;
  - never "simply" or "easy" in a procedure. A reader who is stuck reads them as blame.
- **[ASD-STE100](https://www.asd-ste100.org/), for instructions only**, meaning numbered steps and
  sentences that tell the reader what to do. Keep STE out of explanation and reference, where its
  short sentences read like orders.
  - one instruction per sentence, about 20 words at most;
  - one meaning per word;
  - a step's risk, such as lost data, stated before the step.
- **Global English, for one reading per sentence:**
  - "only" next to the word it changes;
  - no noun strings, slashes or idioms;
  - every "it" and "this" pointing at one thing.

## What goes in

**Describe the system as it is now.** Leave these out:

- history and plans;
- temporary states;
- links to the project's own tracker;
- words that make sense only next to the old version, such as "the new endpoint", or an "also" that
  means "in addition to before".

Each goes false without anyone noticing. A design and a decision record are the exceptions, as
[The docs/ tree](./references/docs-tree.md) says.

**Cut what a reader can get from the code.** Picture a reader who has the code open. If a paragraph
tells them nothing new, delete the whole paragraph. Keep a fact that shows only across several
files.

**After a code change, edit a doc only when the change makes it wrong or changes the design it
states.** Rewrite the sentence the change made false. For an architecture doc, edit only for the
changes listed in
[Architecture docs](./references/architecture-docs.md#edit-the-doc-only-when-the-design-changes).
Add no paragraph for a detail the code holds, such as a new failure case, an option or a tuned
value. A doc that grows a paragraph per change turns into a changelog.

**Give each doc one job, and each fact one doc that owns it.** Write each doc for one reader doing
one task. Explain each fact, with its reason, in one doc, and link to that doc from the others. When
two docs disagree, check the owning doc against the code, and replace the other copy with a link.

**In a code comment,** write why the code is the way it is, and follow the rules in this section and
the house rules. For a comment on an exemption from a check, follow the
[code-style](../code-style/SKILL.md) skill.

## House rules

**Say who does what.** Name the actor. Let a program act: "the check denies the call". In an
[architecture doc](./references/architecture-docs.md), the system acts. When anything else acts
("the field says"), lead with what the reader wants: "The port is in `config.toml`".

**Lead with what the reader does.** Outside an architecture doc, open a paragraph or a bullet with
the instruction or the fact the reader acts on. Put a definition, or a label and a colon, after it.
Keep the labelled lines that skill-writing asks for in a skill, and the Features bullets in a
published package README.

**Use the plain name.** Call a thing what the reader already calls it. A label you made up, such as
"a negative" for a failed check, reads as a term they should know.

**Don't hedge a decision.** Save "may" and "should" for options that are still open.

**State the rule, then its exception.** Give the exception a sentence of its own. When a rule has
two or more exceptions, list them.

**Link the doc that owns a fact instead of writing "as noted above".** Repeat a noun, so the reader
doesn't have to scroll back.

**Put the negation on the verb.** "The worker never retries a failed payment" is clear from its
first words. "No worker retries a failed payment" reads as a claim about every worker until the verb
arrives.

**Replace a vague qualifier with the claim.** Give the figure and its source where you'd write
"often". With no figure, delete the qualifier.

**Cut the tells of machine-written prose:**

- a transition that recaps the last paragraph ("With this in place…");
- feature-list voice ("provides", "offers a flexible way to");
- three adjectives on one noun;
- the same move three times, such as "X, not Y";
- a question that only sets up the next sentence;
- a slogan in place of a rule.

A short line that sums up a rule is fine when the rule sits next to it in full.

## Shape the doc

- **Lists or prose.** Put parallel items in a list. Write cause and effect as a paragraph.
- **Tables.** Use one for three or more items that each have two or more attributes, with one value
  per cell.
- **Procedures.** Number the steps, and give the expected outcome after each one that has one:
  "Expect: HTTP 202".
- **Headings.** Name what the section is about. A role name such as "Overview" fits any section and
  tells the reader nothing. Keep a section name that is part of a skill's output format. Put no
  horizontal rule between sections.
- **Formatting.** Tag every code block with a language. Link relative to the file, except where
  [READMEs](./references/readmes.md#the-header) asks for a full URL. Name each placeholder for what
  it holds, such as `<service_id>`, never `xxx`.
- **Line breaks.** When a pre-commit formatter wraps prose, write each paragraph as one line.

## Check it

From the repo root, run the chex checks with no paths.

```bash
bun x @zgeoff/chex prose length links readmes skill
```

When the repo has a `check:docs` script, run the checks it lists in place of this command.

Fix each failure in a file you changed, then run the checks again. Rewrite a flagged sentence you
want to keep until the check passes. In your reply, name each failure in a file you didn't change,
and leave it. Outside a repo, or when chex can't run, skip the checks and say so.

Fix each real fault among the "Candidates" that `chex prose` prints. To check a file it doesn't
cover, such as AGENTS.md, run `bun x @zgeoff/chex prose <path>`.

Then run the `cold-read` skill once, across every doc and skill file the change touches, and fix
everything it finds. Then run the `deslop` skill once, across the same files. Run no second pass of
either. When a later commit changes a doc or a skill, deslop its lines as the `deslop` skill asks.
Skip both for a code comment.

When you edited an existing doc for a code change, skip the cold read for that doc. After the
deslop, give one fresh subagent, never a fork, the [Edit reviewer](./references/edit-reviewer.md)
brief with the code change and your doc diff, and nothing else. Keep its cuts unless one removes a
fact the change made true. Then run the checks again. You're done when they pass for the files you
changed, or you skipped them.

**Reply:** for writing, the files you changed, the check output and what the cold read found; for a
review, each finding with its line and the quoted rule.
