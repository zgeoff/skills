# Diagnosis

Ask for a bug's cause after two fixes fail the same reproduction. Send what you saw, without what
you suspect: a reviewer that reads your theory tends to confirm it.

Ask for a diagnosis on its own. A prompt that also asks for a fix or a test gets a short answer to
both.

## Write the prompt

Copy the template to a file in your scratch folder, and replace each placeholder:

- `<symptom>`: what goes wrong, with numbers, such as "the upload test hangs in about 1 of 50 runs,
  only under parallel load".
- `<error>`: the exact error text or log lines.
- `<where>`: the environment: versions, the machine or CI job, and the command that reproduces it.
- `<observed>`: what you observed, one line each, without what you suspect.
- `<tried>`: each fix you tried, and what happened.
- `<read>`: the files, the logs or the command to read.

```text
Find the cause of this bug. Read only, and change no file.

# What goes wrong

<symptom>

<error>

# Where

<where>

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

Run the next check. Treat the cause it confirms as the one finding: write a test that fails because
of it, fix it, and send the fix to the same model with [Re-check](./recheck.md). When the check
confirms no cause, report its result and stop.

**Reply:** each cause the model gave, the check you ran, the cause it confirmed, your fix, and what
the re-check found.
