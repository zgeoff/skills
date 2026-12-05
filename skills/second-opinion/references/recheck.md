# Re-check

Scope the re-check to the findings, and to the lines your fixes added or removed. A fix can leave a
finding open through its own new code, so a defect there counts as part of the finding it fixes.
Anything else starts a new round, and a reviewer finds something in every round.

## Write the prompt

Copy the template to a file in your scratch folder, and replace each placeholder:

- `<first prompt>`: the path of the prompt you sent for the review. The reviewer needs its context
  again.
- `<reviewed>`: how to see the work as it was reviewed: a commit, or the path of a copy you saved
  before your fixes.
- `<findings>`: each finding the reviewer raised, numbered, with what you did: the fix and its
  commit, accepted with the reason, or answered with the reason. Say what you changed, and never
  that a finding is closed: the reviewer decides that.
- `<diff command>`: a command that prints only your fixes, such as `git diff <commit>` for fixes in
  the working tree, after `git add -N` on each new file, where `<commit>` is the commit the review
  read, or `diff <copy> <file>` for a file you saved a copy of.

```text
Check the fixes for an earlier review. Read only, and change no file.

The earlier review's prompt is in <first prompt>. Read it for the context. The work as it was reviewed is at <reviewed>.

# The findings and what I did

<findings>

Read the fixes with: <diff command>

# What to check

- For each fixed finding: is it closed? Count it as open when the lines the fix added or removed leave it open, or bring a defect of their own.
- For each accepted or answered finding: does the reason hold?

Report nothing outside these. A problem elsewhere belongs to a new review.

# How to report

For each finding, by its number: closed, partly closed or open, with the file and line, and the check that shows it: the command and its output when you ran it. For one that isn't closed, say what is still wrong, what triggers it and what happens.

Zero open findings is a valid answer.
```

## Act on the answer

Fix or answer each finding still open, or partly closed, as the repo's rules require. Fix a defect
in a fix, and run the risk test on a risk in it, as [After the answer](../SKILL.md#after-the-answer)
says. For a design, list what's still open in the design, so the builder sees it.

Send no second re-check, unless the user asks for one.
