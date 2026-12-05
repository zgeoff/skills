# Design review

Ask the reviewer whether the design is a good one for the outcome, as well as whether it has bugs. A
review that only hunts defects pushes a design toward a guard for every rare path, and each guard
draws findings of its own.

## Write the prompt

Write the prompt to a file in your scratch folder, from the template below. Replace each
placeholder:

- `<repo>`: the repo the design changes.
- `<work item>`: the path of the item or the request the design answers, with the owner's decisions
  in it.
- `<design>`: the path of the design file. When the design lives only in a tracker item, save its
  text to a file in your scratch folder first, and keep that copy for the re-check.
- `<rules>`: the rules from the repo's AGENTS.md and skills that bear on the design, pasted in full.
  The reviewer can't load your skills.
- `<principles>`: the principles and the Risks section of the
  [engineering-principles](../../engineering-principles/SKILL.md) skill, pasted in full.

Run the command from the repo's root, so the reviewer reads the code the design builds on.

```text
Review this design. It describes how a change to <repo> will be built. A build agent builds from the design alone, and nobody else reviews the design before it's built. Read only, and change no file.

# What to read

- The work item, which states the outcome and the owner's decisions: <work item>
- The design: <design>
- The code the design builds on, in the current folder. Check what the design says about the code against the code itself.
- The rules that bear on the design:

<rules>

# What good work looks like

Judge the design against these principles, alongside the outcome and the rules:

<principles>

# What to look for

Report each of these that you find:

- A defect. Built as written, the design won't meet the outcome or one of the owner's decisions.
- A risk. Something that can go wrong when the built code runs.
- A better approach. A different design, or a different choice within this one, that meets the outcome more simply or more completely.
- Something unneeded. A mechanism, option or safeguard that the outcome doesn't need.
- A wrong claim. Something the design says about the code that the code contradicts.

Check each decision the design or the work item says an agent made with the same care, because the owner sees those only after the work ships.

# How to report each finding

Give:

1. Where it is in the design.
2. Which of the five it is.
3. What happens, or what would be better, in plain words.
4. For a risk, whom the failure reaches, whether they would notice, and whether it could be undone. When it would be noticed and put right, say that the design should accept the risk and write it down. When it would reach someone unnoticed, or can't be undone, say what the design should do to prevent it.
5. What acting on the finding would add to the design or remove from it.
6. For a wrong claim, the file and line that show it.

Report only what you would act on if this were your design. Leave out wording and style. Zero findings is a valid answer.

End with one line: would you build from this design as it stands, yes or no, and why.
```

## Act on the findings

- Fix each defect and each wrong claim in the design. Check a wrong claim against the code first.
  When the code shows the design was right, answer the finding with the file and line that show it.
- For a risk the reviewer says to accept, add it to the design's list of accepted risks, with whom
  it reaches and why that person would notice and could put it right. Build nothing for it.
- For a risk the reviewer says to prevent, change the design to prevent it.
- When you disagree with the reviewer on whom a risk reaches, whether they would notice, or whether
  it can be undone, write the test that shows which answer is right. Then accept or prevent the risk
  as the test shows.
- For a better approach, take it, or record why you didn't where the `design-docs` skill puts a
  rejected option.
- For something unneeded, cut it from the design, or write why the outcome needs it.

## Check the changes

After you act on every finding, send your changes to the same model with [Re-check](./recheck.md).
For `<diff command>`, give a command that prints the design's changes since its review, such as
`diff <copy> <design>` for the copy you saved.

**Reply:** each finding, its kind, and what you changed in the design, then the risks you added to
its accepted list, and what the re-check found.
