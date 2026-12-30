# Code review

Copy the template to a file in your scratch folder, and replace each placeholder:

- `<repo>`: the repo the change is in.
- `<purpose>`: what the change is for, in one to three sentences, with the work item's path when it
  has one.
- `<diff command>`: the command that prints the change, such as `git diff main...HEAD` for commits
  on a branch, or `git diff HEAD` for uncommitted work. For `git diff HEAD`, first run
  `git add -N <file>` on each new file, as [Commands](./commands.md#codex) says.
- `<acceptance>`: what the change must do to count as done, one line each.
- `<rules>`: the rules from the repo's AGENTS.md and skills that bear on the diff, pasted in full.
- `<accepted>`: the risks the design or the work item already accepts, pasted in full, or "none".
- `<test output>`: the command you ran to test the change, and the end of its output. The reviewer
  runs read-only, so a test that writes files fails for it.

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

# Risks already accepted

<accepted>

Raise one of these again only when the change alters whom it reaches, or whether they would notice.

# The tests I ran

<test output>

# What to look for

- A defect: built as written, the change doesn't do what the acceptance lines say, or breaks a rule above.
- A risk: something that can go wrong when the code runs, such as an input, an order of events or a failure of something it calls.
- Something unneeded: code, an option or a guard that the change adds and the purpose doesn't need.

# How to report each finding

1. The file and line.
2. Which of the three it is.
3. The input or sequence of events that triggers it.
4. What happens then.
5. The check that shows it: the command and its output when you ran it. When the check has to write a file, give the command, and I'll run it.
6. For a risk: who would meet it and how you know, whether they would notice, whether it can be undone, what its fix would add to everyday use, and whether to accept it or close it.

Report every finding. Leave out a risk when you can name nobody who would meet it. Leave out wording and style that no rule above covers. Zero findings is a valid answer.

End with one line: would you merge this change as it stands, yes or no, and why.
```

## Act on the findings

- Reproduce each defect with the check it gives, or with a test that fails, then fix it.
- Run the risk test on each risk, as [After the answer](../SKILL.md#after-the-answer) says. When you
  close one, add a test that fails without the fix. When you accept one, record it in the PR
  description, with whom it reaches.
- Cut each unneeded part, or answer the finding with why the purpose needs it.

Then send the fixes to the same model with [Re-check](./recheck.md).
