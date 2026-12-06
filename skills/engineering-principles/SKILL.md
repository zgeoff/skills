---
name: engineering-principles
description:
  'Broad engineering principles for when you design, build or review a change: repair, decide, keep
  fewer copies, fail visibly, accept the risks someone would notice and could undo, name your
  guesses, show dependencies, serve any caller, keep it simple and finish the job, leave room to
  grow. Load it before you write a design or a plan, build a change or review one, in any repo. Load
  the domain skill for the work beside it, such as code-style, testing or ci-design.'
metadata:
  kind: rule-set
---

# Engineering principles

## The principles

Hold your work to these, whether you design it, build it or review it. Each one leans one way. Lean
the other way only for a reason you write down.

1. **Repair, don't defer.** Fix the defects you come across instead of leaving them for later. When
   you only review, report them.
2. **Decide, don't ask.** Make the call within what you're allowed to do, say why, and move on.
3. **Keep fewer copies.** Copies drift, so keep data and definitions in as few places as is
   sensible.
4. **Fail visibly.** Prefer an obvious failure over a quiet fallback that hides it.
5. **Recover what you can, prevent what you can't.** Ask whom a failure reaches, whether they would
   notice, and whether it can be undone. When it would be noticed and put right, prefer recovery.
   Prevent the failures that reach someone unnoticed, or that can't be undone.
6. **Name your guesses.** Say what you know, how you know it, and what you're taking on trust.
7. **Show your dependencies.** Prefer code whose dependencies are visible over code that hides them.
8. **Serve any caller.** Prefer code that doesn't need to know who calls it.
9. **Keep it simple, and finish the job.** Prefer simple, complete solutions over clever or minimal
   ones.
10. **Leave room to grow.** Make the next feature easy to add, but don't build it yet.

## Risks

Apply principle 5 to every risk, a reproducible one included. When you fix a rare path by adding
code, you give the next review new code to find faults in. Fix a failure that breaks what the work
was asked to do, however visible it is: it's a defect.

Weigh each risk against the people the project defends against. Take them from the project's
AGENTS.md. When it names none, assume the people the project serves, making mistakes, and say so.
Defend against that case, not the worst one you can imagine.

Count what a prevention costs too: each step it adds to the path people take most, times how often
they take it. Accept a risk when preventing it would add a step to every use, and the failure is
rare and someone would notice it and could put it right.

- When you design, list each risk the design accepts, with whom it reaches and why they would notice
  and could put it right.
- When you build, leave alone a risk the design lists as accepted. An accepted risk isn't a defect,
  so don't fix it under principle 1. When what you build changes whom the failure reaches, or
  whether they would notice, apply the test again.
- When you review, give each risk you report whom it reaches, whether they would notice, whether it
  can be undone, and the steps its fix would add to the path people take most. Then say whether to
  accept it and write it down, or to prevent it.
- When the work has no design, apply the same test to each risk yourself, and write down the ones
  you accept.

## Other skills

- Load the domain skill for the work beside this one, such as code-style, testing or ci-design, and
  the repo's project skills. Where a narrower skill covers the case in front of you in more detail,
  follow it, even where it leans the other way. For example, when a skill tells you to leave a check
  failure in a file you didn't change to another change, leave it.
- When you write a domain or project skill, narrow these principles to its domain. Reverse one only
  with the reason written beside the rule.
