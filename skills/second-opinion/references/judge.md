# Judge

Ask a model to score a bake-off's sketches. The [bake-off](../../bake-off/SKILL.md) skill says how
to prepare the sketches and what to do with the scores.

Label the sketches A, B and C, with no author, model or approach named, so the judge can't favour
one.

## Write the prompt

Copy the template to a file in your scratch folder, and replace each placeholder:

- `<problem>`: the problem the sketches solve, inline or as a file path.
- `<sketches>`: the path of each sketch's folder, labelled A, B and C.
- `<criteria>`: the criteria, numbered, each with a one-line definition and its weight when it has
  one.
- `<red flags>`: the path of the red-flags file, or "none".

```text
Score these sketches and pick one. Read only, and change no file.

# The problem

<problem>

# The sketches

<sketches>

Read every file of each sketch.

# The criteria

<criteria>

Red flags to look for: <red flags>

# How to report

1. A table with a row per criterion and a column per sketch. In each cell, a score from 1 to 5 and any red flag you found.
2. Under the table, one sentence per cell with the reason for its score.
3. A total per sketch, with the weights applied.
4. Your pick and its reason. When no sketch meets the problem as it stands, pick the best base, and list the changes it needs.
5. The ideas worth borrowing from the sketches you didn't pick.
```

## Act on the answer

Hand the scores, the pick and the ideas to the bake-off, which decides what to do with them. Ask no
re-check: a judge's scores lead to no fix.

**Reply:** the scores, the pick, and the reason for the pick.
