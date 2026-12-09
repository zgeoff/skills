---
name: second-opinion
description:
  "Gets an independent read on your work from another model family: a review of a change, a design,
  a doc or a security-sensitive change, a re-check of fixes, a diagnosis after fixes fail, a judge
  between sketches, or a check of one claim. Holds a prompt template for each job. Load it before a
  review gate, before a design goes to build, before you ask another model about a bug, and before
  you have a bake-off's sketches judged."
---

# Second opinion

You did the work, so you can't read it cold. Ask a model from another family, which doesn't share
your training. Send it the work and the question, from the template for the job. Leave out your
conclusion: a reviewer that sees your answer tends to agree with it.

Hand back to whoever asked for the review, the user or a calling skill, what the model said and what
you did about each finding, as the **Reply** line at the end gives for each job. They use it to
decide whether the work is ready.

## Key rules

- [Pick the template](#pick-the-template): one template per job, filled in, never rewritten.
- [Who to ask](#who-to-ask): another model family, at medium effort; your own family only as a
  fallback, and say so.
- [After the answer](#after-the-answer): check each finding, put each risk through the risk test,
  settle a disagreement with a test, and re-check the fixes once.

## References

- [Commands](./references/commands.md): the command for each model, and how to add a model.
- [Code review](./references/code-review.md): a change, before you hand it off, when the repo's
  rules or the user require a review.
- [Security review](./references/security-review.md): a change, a design or a plan that touches
  auth, secrets, permissions, money, user data or untrusted input. Send it beside the code review or
  the design review.
- [Design review](./references/design-review.md): a design or a plan, before it goes to build.
- [Doc review](./references/doc-review.md): check the claims in a doc, skill or README against the
  code or the facts it describes.
- [Re-check](./references/recheck.md): your fixes, after any review that led to a fix.
- [Diagnosis](./references/diagnosis.md): a bug, after two fixes fail the same reproduction.
- [Judge](./references/judge.md): a bake-off's sketches, to score.
- [One question](./references/one-question.md): one claim, such as the fact that makes a change
  safe, to test.

## Pick the template

Take the template for the job, and fill in each placeholder. Keep the rest of its wording, so the
user can compare one review with the next and measure the reviewers. When the user asks for a second
opinion, pick the job that fits what they asked about.

When another skill gives its own prompt, such as a log review, follow that skill for the prompt and
for what to do with the answer, and this one for who to ask.

Write the prompt to a file in your scratch folder. Where a template asks for rules, paste in the
ones that bear on the work, from the repo's AGENTS.md and skills, because the reviewer can't load
your skills. Leave out your transcript and the answer you expect, unless the calling skill asks for
the transcript.

Claude Code's advisor, or any tool that sees your whole transcript, doesn't count as a second
opinion. It reads your reasoning, so it isn't blind. A reviewer that reads a transcript a calling
skill sends on purpose, to check a log against it, still counts.

## Who to ask

Run the first model in [Commands](./references/commands.md) whose family isn't yours, as written, at
the medium effort the user chose. Change the model or the effort only when the user asks.

When the model fails, or gives no reply in 15 minutes, stop it and try the next one from another
family. When none is left, run your own family's command with the same prompt, and say so in your
reply, unless the calling skill or the user's rules say what to do instead. When they require
another family, tell the user and wait. Never use a fork of your session: it inherits your
conversation. When every model fails, tell the user, retry later, and keep working on what doesn't
depend on the answer. Hand off a change or a design that needs a review only once a model has
reviewed it.

## After the answer

Act on each kind of finding as its template says. These rules hold for every job:

- **Check a finding before you act on it.** For behaviour you can run, run the check it gives, or
  write a test that fails. For a claim about a doc or a design, check it against the source the
  finding cites. Report a finding you can't confirm as not confirmed, with what you tried.
- **Fix each defect.** For each risk, run the risk test in
  [engineering-principles](../engineering-principles/SKILL.md#risks): accept a risk that the person
  it reaches would notice and could put right, record it, and fix nothing for it. Prevent one that
  reaches someone unnoticed, or can't be undone.
- **Settle a disagreement with a test** whose result shows which answer is right. Don't ask again
  until you get the answer you want.
- **Re-check the fixes once,** with the [Re-check](./references/recheck.md) template, after a review
  that led to a fix. Then stop asking: a reviewer finds something new in every round. Fix or answer
  what the re-check finds, as the repo's rules require, without another round.

**Reply:** in plain language, the model and effort you used, then, for the job you did:

- **A review, a security review or a doc review:** each finding, its kind, whether you confirmed it,
  and what you did about it; the risks you accepted, and where you recorded them; the state the
  re-check gave each finding.
- **A design review:** each finding, its kind, and what you changed in the design; the risks you
  added to its accepted list; what the re-check found.
- **A diagnosis:** each cause the model gave, the check you ran, the cause it confirmed or that it
  confirmed none, your fix, and what the re-check found.
- **A judge:** the scores, the pick, and the reason for the pick.
- **One question:** the claim, the answer, and each case with what you did about it.
