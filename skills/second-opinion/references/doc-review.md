# Doc review

Ask for a review of a doc, a skill, a README or other prose, when the change has no code to check.
For a design, use [Design review](./design-review.md).

Name the source each claim must agree with, such as the code or a list of measured facts. Without
one, the reviewer can only judge style.

## Write the prompt

Copy the template to a file in your scratch folder, and replace each placeholder:

- `<purpose>`: what the text is for and who reads it, in one or two sentences.
- `<read>`: the command that prints the change, such as `git diff main...HEAD`, or the path of each
  new file.
- `<source>`: what the text must agree with, such as "the code in the current folder", a facts file
  you measured, or the design the text describes.
- `<rules>`: the writing rules the text must follow, pasted in full, such as the repo's
  `docs-writing` or `skill-writing` skill. The reviewer can't load your skills.
- `<checks>`: the doc checks you ran, such as `bun x @zgeoff/chex prose links`, with their output.
  The reviewer runs read-only, and most checkers need to write a file.

Run the command from the repo's root, so the reviewer can read the source.

```text
Review this text for wrong facts and broken rules. Read only, and change no file.

# The text

<purpose>

Read it with: <read>

# What it must agree with

<source>

# The rules it must follow

<rules>

# The checks I ran

<checks>

# What to look for

- A wrong fact: a sentence the source contradicts.
- A gap: a step or a fact the reader needs and the text leaves out.
- A contradiction: two sentences, in this text or between it and the source, that can't both hold.
- A broken rule: a sentence that breaks one of the rules above.

# How to report each finding

1. The file and line.
2. Which of the four it is.
3. For a wrong fact or a contradiction, what's true, with the file and line of the source that shows it.
4. For a broken rule, the rule, quoted.
5. The smallest fix.

Report every finding. Leave out a matter of taste that no rule covers. Zero findings is a valid answer.
```

## Act on the findings

- **A wrong fact or a contradiction:** check it against the source, then fix the text. When the
  source shows the text was right, answer the finding with the file and line.
- **A gap:** add what the reader needs, or answer with where the text links it.
- **A broken rule:** fix the sentence. When the rule shouldn't apply here, answer with why.

Then send the fixes to the same model with [Re-check](./recheck.md).

**Reply:** each finding, its kind and what you changed, and what the re-check found.
