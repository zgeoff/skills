---
name: second-opinion
description:
  "Gets an independent read on your work from another model family: a review of a change, a design,
  a doc or a security-sensitive change, a re-check of fixes, a diagnosis after fixes fail, a judge
  between sketches, or one narrow question. Holds a prompt template for each job. Load it before a
  review gate, before a design goes to build, before you ask another model about a bug, and before
  you have a bake-off's sketches judged."
---

# Second opinion

You did the work, so you can't read it cold. Ask a model from another family, which doesn't share
your blind spots. Send it the work and the question, from the template for the job. Leave out your
conclusion: a reviewer that sees your answer tends to agree with it.

Hand back what the model said and what you did about each finding, as the template's Reply line
says.

## Key rules

- [Pick the template](#pick-the-template): one template per job, filled in, never rewritten.
- [Who to ask](#who-to-ask): another model family, at medium effort; your own family only as a
  fallback, and say so.
- [After the answer](#after-the-answer): reproduce, put each risk through the risk test, settle a
  disagreement with a test, and re-check the fixes once.

## References

- [Commands](./references/commands.md): the command for each model, and how to add a model.
- [Code review](./references/code-review.md): a review of a change before hand-off.
- [Security review](./references/security-review.md): a change or a design that touches auth,
  secrets, permissions, money or user data.
- [Design review](./references/design-review.md): a design or a plan before it goes to build.
- [Doc review](./references/doc-review.md): a doc, a skill or a README, with no code to check.
- [Re-check](./references/recheck.md): the fixes after any review.
- [Diagnosis](./references/diagnosis.md): a bug after two fixes fail the same reproduction.
- [Judge](./references/judge.md): scoring a bake-off's sketches.
- [One question](./references/one-question.md): one fact or one yes-or-no answer.

## Pick the template

Take the template whose job fits, and fill in each placeholder. Keep the rest of its wording: a
fixed prompt makes one review comparable with the next, and lets the user measure the reviewers.
When a change fits two jobs, such as a code change that touches auth, use the stricter one, which
here is the security review. When the user asks for a second opinion, pick the job that fits what
they asked about.

Write the prompt to a file in your scratch folder. Where a template asks for rules, paste in the
ones that bear on the work, from the repo's AGENTS.md and skills, because the reviewer can't load
your skills. Leave out your transcript and the answer you expect.

Claude Code's advisor, or any tool that sees your whole transcript, doesn't count as a second
opinion. It reads your reasoning, so it isn't blind.

## Who to ask

Run the first model in [Commands](./references/commands.md) whose family isn't yours, as written, at
the medium effort the user chose. Change the model or the effort only when the user asks.

When the model fails, or gives no reply in 15 minutes, stop it and try the next one from another
family. When none is left, run your own family's command with the same prompt, and say so in your
reply. Never use a fork of your session: it inherits your conversation. When every model fails, tell
the user, and keep working on what doesn't depend on the review. Hand off only once a model has
reviewed the work.

## After the answer

Each template says what to do with each kind of finding. These rules hold for every job:

- **Reproduce before you act.** Run the check the finding gives, or write a test that fails. Report
  a finding you can't reproduce as not reproduced, with what you tried.
- **Put each risk through the risk test** in
  [engineering-principles](../engineering-principles/SKILL.md): accept a risk that the person it
  reaches would notice and could put right, and fix nothing for it. Prevent one that reaches someone
  unnoticed, or can't be undone.
- **Settle a disagreement with a test** whose result shows which answer is right. Don't ask again
  until you get the answer you want.
- **Re-check the fixes once,** when the template says to, with the
  [Re-check](./references/recheck.md) template. Stop after that round, because each round finds
  something new. Report what it still finds, without fixing it.

**Reply:** in plain language, the model and effort you used, then what the template's Reply line
asks for.
