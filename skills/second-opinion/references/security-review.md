# Security review

Send this prompt beside the [code review](./code-review.md) or the
[design review](./design-review.md), as a second prompt to the same model. Those check the work
against its purpose and its rules; this one looks only for what breaks the trust line.

Ask for the exact steps and what they lead to. Without them, a reviewer reads every hypothetical as
a must-fix, and each guard you add for one draws findings of its own.

## Write the prompt

Copy the template to a file in your scratch folder, and replace each placeholder:

- `<what>`: "change", "design" or "plan".
- `<repo>`: the repo the work is in.
- `<purpose>`: what the work is for, in one to three sentences.
- `<read>`: for a change, the command that prints the diff, such as `git diff main...HEAD`; for a
  design or a plan, the path of each file.
- `<boundary>`: who is trusted and who isn't, in one or two sentences, such as "any caller of the
  public API is untrusted; the admin console runs on the private network".
- `<assets>`: what must never happen, one line each, such as "one account reads another account's
  invoices" or "a user keeps access after their token is revoked".
- `<accepted>`: the risks the design or the work item already accepts, pasted in full, or "none".

Run the command from the repo's root.

```text
Review this <what> to <repo> for security defects. Read only, and change no file.

# The work

<purpose>

Read it with: <read>

Check what the work says about the code against the code in the current folder.

# Who is trusted

<boundary>

# What must never happen

<assets>

# Risks already accepted

<accepted>

Raise one of these again only when the work changes whom it reaches, or whether they would notice.

# How to report each finding

1. Where it is: the file and line, or the section of the design.
2. What sets it off: an untrusted actor from the trust line above, or a failure or mistake inside the system, such as a background job that sends data to the wrong account.
3. The steps, as exact inputs or a sequence of events.
4. What happens, from the list above, or what else happens.
5. The check that shows it: the command and its output when you ran it. When the check has to write a file or reach the network, give the command, and I'll run it.
6. Whom it reaches, whether they would notice, and whether it can be undone.
7. The smallest change that prevents it.

Report every finding. Leave out a finding that needs a trusted actor to attack the system on purpose. Zero findings is a valid answer.

End with one line: would you ship this as it stands, yes or no, and why.
```

## Act on the findings

- Check each finding with its check before you act. For a design or a plan, check each claim about
  the code against the code.
- Fix each finding that leads to something on the must-never-happen list: it's a defect.
- Run the risk test on each other finding, as [After the answer](../SKILL.md#after-the-answer) says.
  A secret that leaks, or data that another account reads, can't be undone. When the person it
  reaches would notice and could put it right, such as a lockout an admin can lift, accept it, and
  record it in the design's accepted risks, or in the PR description when there's no design.
- For each finding you fix or prevent, take the smallest change that closes it. When the reviewer's
  change adds a new part, such as a new store or a new service, check first whether a smaller one
  closes the same steps.

Then send the fixes to the same model with [Re-check](./recheck.md).
