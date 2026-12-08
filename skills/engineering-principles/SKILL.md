---
name: engineering-principles
description:
  'Broad engineering principles for when you design, build or review a change, from how you work,
  such as fixing the defects you find and deciding without asking, to how you design, such as cheap
  undo, refusals that say how to get past them, and systems that keep themselves running. Load it
  before you write a design or a plan, build a change or review one, in any repo. Load the domain
  skill for the work beside it, such as code-style, testing or ci-design.'
metadata:
  kind: rule-set
---

# Engineering principles

## The principles

Hold your work to these, whether you design it, build it or review it. Each one leans one way. Lean
the other way only for a reason you write down.

1. Fix a defect you come across instead of leaving it for later. When you only review, report it.
2. Make a call within what you're allowed to do, say why, and move on.
3. Say what you know, how you know it, and what you're taking on trust.
4. Choose a simple, complete solution over a clever or minimal one.
5. Make the next feature easy to add, but don't build it yet.
6. Prevent only the failures that reach someone unnoticed, or that can't be undone.
7. Make a mistake cheap to undo, instead of asking before every action.
8. Let a failure show, instead of hiding it behind a quiet fallback.
9. Make a refusal say how to get past it.
10. Define each piece of data once, so no copy can drift from it.
11. Keep each dependency visible in the code that uses it.
12. Write code that doesn't need to know who calls it, and give an agent every action a person has.
13. Build systems that keep themselves running, instead of waiting for a person to step in.

## Risks

Fix a failure that breaks what the work was asked to do, however visible it is: it's a defect, not a
risk. For every other failure that could happen, a reproducible one included, ask whom it reaches,
whether they would notice, and whether it can be undone. When the system recovers on its own, or
they would notice and could put it right, accept the risk and keep that recovery cheap. Prevent the
rest. When you fix a rare path by adding code, you give the next review new code to find faults in.

Count each step a prevention adds to everyday use. Don't add a step to every use to stop a rare
failure that someone would notice and could put right.

- When you design, list each risk the design accepts, with whom it reaches and why they would notice
  and could put it right.
- When you build, leave alone a risk the design lists as accepted. An accepted risk isn't a defect,
  so don't fix it as one you came across. When what you build changes whom the failure reaches, or
  whether they would notice, apply the test again.
- When you review, report each risk with whom it reaches, whether they would notice, whether it can
  be undone, and the steps its fix would add to everyday use. Then say whether to accept it and
  write it down, or to prevent it.
- When the work has no design, apply the same test to each risk yourself, and write down the ones
  you accept.

## Other skills

- Load the domain skill for the work beside this one, such as code-style, testing or ci-design, and
  the repo's project skills. Where a narrower skill covers the case in front of you in more detail,
  follow it, even where it leans the other way. For example, when a skill tells you to leave a check
  failure in a file you didn't change to another change, leave it.
- When you write a domain or project skill, narrow these principles to its domain. Reverse one only
  with the reason written beside the rule.
