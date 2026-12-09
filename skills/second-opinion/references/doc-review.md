# Doc review

Name the source each claim must agree with, such as the code or a list of measured facts, so the
reviewer can check facts as well as rules.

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
  The reviewer runs read-only, so a checker that writes a file fails for it.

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
- A gap: a step or a fact that the rules above say belongs in this text, which the text leaves out.
- A contradiction: two sentences, in this text or between it and the source, that can't both hold.
- A broken rule: a sentence that breaks one of the rules above.

# How to report each finding

1. The file and line.
2. Which of the four it is.
3. For a wrong fact or a contradiction, what's true, with the file and line of the source that shows it.
4. For a broken rule, the rule, quoted.
5. The smallest fix. For a claim wider than the source, the fix narrows the claim or cuts it.

Report every finding. Leave out a matter of taste that no rule covers. Zero findings is a valid answer.
```

## Act on the findings

Count the words before you edit. Keep the text within that count unless you need more words to add a
missing step or fact that the rules require. Leave out lists of exceptions because they copy the
source.

- Check each wrong fact and each contradiction against the source. Correct a wrong value, name or
  relationship in place. Narrow a claim wider than the source to what the source supports, or cut
  it. Add no sentence and no list of exceptions. When the source shows the text was right, answer
  the finding with the file and line.
- If the text links to the step or fact reported missing, cite the link in your reply. Otherwise,
  add what the rules require in the fewest words.
- For each broken rule, fix the sentence. When the rule shouldn't apply here, answer with why.

If you made any fixes, send them to the same model with [Re-check](./recheck.md).
