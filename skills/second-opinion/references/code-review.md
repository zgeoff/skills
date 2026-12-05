# Code review

Ask for a review of a change before you hand it off. When the change touches auth, secrets,
permissions, money, user data or untrusted input, use [Security review](./security-review.md) in its
place.

## Write the prompt

Copy the template to a file in your scratch folder, and replace each placeholder:

- `<repo>`: the repo the change is in.
- `<purpose>`: what the change is for, in one to three sentences, with the work item's path when it
  has one.
- `<diff command>`: the command that prints the change, such as `git diff main...HEAD` for a branch,
  or `git diff HEAD` for uncommitted work. Run `git add -N` on each new file first, so the diff
  shows it.
- `<acceptance>`: what the change must do to count as done, one line each.
- `<rules>`: the rules from the repo's AGENTS.md and skills that bear on the diff, pasted in full.
- `<test output>`: the command you ran to test the change, and the end of its output. The reviewer
  runs read-only, so most test runners fail for it.

Run the command from the repo's root, so the reviewer can read the code around the diff.

```text
Review this change to <repo> for defects. Read only, and change no file.

# The change

<purpose>

Read it with: <diff command>

# What done looks like

<acceptance>

# The rules it must keep

<rules>

# The tests I ran

<test output>

# What to look for

- A defect: built as written, the change doesn't do what the acceptance lines say, or breaks a rule above.
- A risk: something that can go wrong when the code runs, such as an input, an order of events or a failure of something it calls.
- Something unneeded: code, an option or a guard that the purpose doesn't need.

# How to report each finding

1. The file and line.
2. Which of the three it is.
3. The input or sequence of events that triggers it.
4. What happens then.
5. The check that shows it: the command and its output when you ran it. When the check has to write a file, give the command, and I'll run it.
6. For a risk: whom the failure reaches, whether they would notice, and whether it can be undone.

Report every finding. Leave out wording and style. Zero findings is a valid answer.

End with one line: would you merge this change as it stands, yes or no, and why.
```

## Act on the findings

- **A defect:** reproduce it with the check it gives, or with a test that fails, then fix it. When
  you can't reproduce it, answer it with what you tried.
- **A risk:** put it through the risk test, as [After the answer](../SKILL.md#after-the-answer)
  says. Fix each risk you choose to prevent, and add a test that fails without the fix.
- **Something unneeded:** cut it, or answer it with why the purpose needs it.

Then send the fixes to the same model with [Re-check](./recheck.md).

**Reply:** each finding, whether you reproduced it, and what you did about it, then the risks you
accepted, and what the re-check found.
