# Diagnosis

Send what you saw, without what you suspect: a reviewer that reads your theory tends to confirm it.
Ask for the cause on its own, with no fix or test in the same prompt.

## Write the prompt

Copy the template to a file in your scratch folder, and replace each placeholder:

- `<symptom>`: what goes wrong, with numbers, such as "the upload test hangs in about 1 of 50 runs,
  only under parallel load".
- `<expected>`: what should happen instead, from the acceptance criteria or the test.
- `<error>`: the exact error text or log lines.
- `<where>`: the environment: versions, the machine or CI job, and the command that reproduces it.
- `<rules>`: the rules from the repo's AGENTS.md and skills that bear on the code, pasted in full,
  or "none".
- `<observed>`: what you observed, one line each, without what you suspect.
- `<tried>`: each fix you tried, and what happened.
- `<read>`: the files, the logs or the command to read.

```text
Find the cause of this bug. Read only, and change no file.

# What goes wrong

<symptom>

What should happen: <expected>

<error>

# Where

<where>

# The rules the code keeps

<rules>

# What I observed

<observed>

# What I tried

<tried>

# What to read

<read>

# How to report

1. Each cause that could explain every observation above, ranked by how likely it is, with the evidence for it and against it.
2. One next check that tells the causes apart: the command, and which cause each result would point to.

Name a cause only when the evidence supports it. When nothing above explains the symptom, say what evidence is missing.
```

## Act on the answer

Run the next check. When it confirms a cause, write a test that fails because of it, fix it, and
send the fix to the same model with [Re-check](./recheck.md). When you and the model disagree on
what the check showed, settle it with a test, as [After the answer](../SKILL.md#after-the-answer)
says. When the check confirms no cause, report its result and the evidence the model said is
missing, and stop.
