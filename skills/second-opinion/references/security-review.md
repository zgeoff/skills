# Security review

Ask for a security review of a change, a design or a plan that touches auth, secrets, permissions,
money, user data, or input from someone you don't trust. Use it in place of
[Code review](./code-review.md) or [Design review](./design-review.md) for such work.

Under a security framing, a reviewer reads every hypothetical as a must-fix, and each guard you add
draws findings of its own. So the template asks the reviewer for the attacker, the steps they take
and what they get, and whether each finding is worth preventing.

## Write the prompt

Copy the template to a file in your scratch folder, and replace each placeholder:

- `<what>`: "change", "design" or "plan".
- `<repo>`: the repo the work is in.
- `<purpose>`: what the work is for, in one to three sentences.
- `<read>`: for a change, the command that prints the diff, such as `git diff main...HEAD`; for a
  design or a plan, the path of each file.
- `<boundary>`: who is trusted and who isn't, in one or two sentences, such as "any caller of the
  public API is untrusted; the admin console runs on the private network".
- `<assets>`: what an attacker must never get or do, one line each, such as "read another account's
  invoices" or "keep access after their token is revoked".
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

# What an attacker must never get or do

<assets>

# Risks already accepted

<accepted>

Raise one of these again only when the work changes whom it reaches, or whether they would notice.

# How to report each finding

1. Where it is: the file and line, or the section of the design.
2. Who the attacker is, from the trust line above.
3. The steps they take, as exact inputs or a sequence of requests.
4. What they get, from the list above, or what else they get.
5. The check that shows it: the command and its output when you ran it. When the check has to write a file or reach the network, give the command, and I'll run it.
6. Whether the owner would notice, and whether it can be undone.
7. The smallest change that prevents it.

Report every finding. Leave out a finding that needs an attacker the trust line already trusts. Zero findings is a valid answer.

End with one line: would you ship this as it stands, yes or no, and why.
```

## Act on the findings

- Reproduce each finding with its check before you fix it. For a design or a plan, check each claim
  about the code against the code.
- Put each finding through the risk test, as [After the answer](../SKILL.md#after-the-answer) says.
  A secret that leaks, or data that another account can read, can't be undone: prevent it. When the
  owner would notice and could put it right, such as a lockout an admin can lift, accept it, and add
  it to the design's accepted risks or the PR, with whom it reaches.
- Take the smallest change that prevents it. When the reviewer's change adds a new part, such as a
  new store or a new service, check first whether a smaller one closes the same steps.

Then send the fixes to the same model with [Re-check](./recheck.md).

**Reply:** each finding, whether you reproduced it, whether you prevented or accepted it and why,
and what the re-check found.
