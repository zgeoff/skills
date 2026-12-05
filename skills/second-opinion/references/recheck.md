# Re-check

After you act on a review's findings, ask the same model once to check your fixes. Use this template
after every kind of review.

Scope the re-check to the findings and to the lines your fixes added. A reviewer told to raise
nothing new still finds real defects in a fix's own code, and those are the ones worth having. A
finding about anything else starts a new round, and each round finds something.

## Write the prompt

Copy the template to a file in your scratch folder, and replace each placeholder:

- `<first prompt>`: the path of the prompt you sent for the review. The reviewer needs its context
  again.
- `<findings>`: each finding the reviewer raised, numbered, with what you did: the fix and its
  commit, accepted with the reason, or answered with the reason. Say what you changed, and never
  that a finding is closed: the reviewer decides that.
- `<diff command>`: a command that prints only your fixes, such as `git diff <commit>..HEAD`, where
  `<commit>` is the last commit before them, or `diff <copy> <file>` for a file you saved a copy of.

```text
Check the fixes for an earlier review. Read only, and change no file.

The earlier review's prompt is in <first prompt>. Read it for the context.

# The findings and what I did

<findings>

Read the fixes with: <diff command>

# What to check

- For each fixed finding: is it closed? When it's only partly closed, say which part is still open.
- For each accepted or answered finding: does the reason hold?
- In the lines the fixes added: a defect those lines bring.

Report nothing outside these. A problem elsewhere belongs to a new review.

# How to report

For each finding, by its number: closed, partly closed or open, with the file and line, and the check that shows it: the command and its output when you ran it.

Then each defect in the fixes' own lines, with the file and line, what triggers it, what happens, and the check that shows it. For a risk, also say whom it reaches, whether they would notice, and whether it can be undone.

Zero open findings is a valid answer.
```

## Act on the answer

Stop after this round, and fix nothing more for it.

- Report each finding still open, or partly closed, with what remains.
- Put each defect in a fix through the risk test, as
  [After the answer](../SKILL.md#after-the-answer) says. Report one you would prevent as open, with
  its check.
- For a design, list what's open in the design, so the builder sees it.

When the user asks for another round, send the same template with the new fixes.

**Reply:** each finding by number and its state, then each defect in the fixes and the risk test's
answer for it.
