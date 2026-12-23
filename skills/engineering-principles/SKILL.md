---
name: engineering-principles
description:
  'Broad engineering principles for designing, building or reviewing a change. They include fixing
  the defects found along the way, deciding without asking, making a mistake cheap to undo, making a
  refusal say how to get past it, building systems that keep themselves running, and stopping a
  mistake that keeps coming back. An agent loads it before a design, a plan, a build or a review, in
  any repo, beside the domain skill for the work, such as code-style, testing or ci-design.'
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
11. Leave a limit to the system that enforces it, instead of building a second copy in yours.
12. Keep each dependency visible in the code that uses it.
13. Write code that doesn't need to know who calls it, and give an agent every action a person has.
14. Build systems that keep themselves running, instead of waiting for a person to step in.

## Risks

Fix a failure that breaks what the work was asked to do, however visible it is: it's a defect, not a
risk. For every other failure that could happen, even one you can reproduce, ask whom it reaches,
whether they would notice, and whether it can be undone. When they would notice and could put it
right, accept the risk. Make that recovery cheap, and let the system do it when it can. Prevent the
rest. When you fix a rare path by adding code, you give the next review new code to find faults in.

Before you prevent a failure, ask whether something outside your work already stops it, such as a
provider's quota, a database constraint or a card's limit. When something does, rely on it, and
build no guard of your own. Add a limit on your side only when it does a job the outside one can't,
such as a budget for one task under a quota for the whole account. Treat that limit as a
convenience. Build it from the numbers you're given, and accept that it may be a little wrong. Don't
estimate, cross-check or guard those numbers.

Count each step a prevention adds to everyday use. Don't add a step to every use to stop a rare
failure that someone would notice and could put right.

- When you design, list each risk the design accepts, with whom it reaches and why they would notice
  and could put it right.
- When you build, leave alone a risk the design lists as accepted. An accepted risk isn't a defect.
  When what you build changes whom the failure reaches, whether they would notice, or whether it can
  be undone, apply the test again.
- When you review, report each risk with whom it reaches, whether they would notice, whether it can
  be undone, what outside the work already stops it, and the steps its fix would add to everyday
  use. Then say whether to accept it and write it down, or to prevent it.
- When the work has no design, apply the same test to each risk yourself, and write down the ones
  you accept.

## Repeated mistakes

When a mistake happens a second time, or breaks a rule that is already written down, change the repo
so the next agent can't make it. Do this even when someone notices the mistake each time, because
they shouldn't have to keep noticing. Use the first of these that works:

1. **Change the architecture.** Give each piece of state one owner, and each task one way to do it.
   Delete the old way, because an agent copies it.
2. **Change the types** to make the wrong state impossible to write.
3. **Add a lint rule or a CI check** with an error that says what to use instead.
4. **Add a test** of the behaviour the mistake broke.
5. **Write a rule** last, for a judgement no check can make. An agent can skip it and nothing fails.

For the first four, try to make the past mistake again, and see that you can't write it or that it
fails. Until then, you don't know that the fix catches anything.

## Other skills

- Load the domain skill for the work beside this one, such as code-style, testing or ci-design, and
  the repo's project skills. Where a narrower skill covers the case in front of you in more detail,
  follow it, even where it leans the other way. For example, when a skill tells you to leave a check
  failure in a file you didn't change to another change, leave it.
- When you write a domain or project skill, narrow these principles to its domain. Reverse one only
  with the reason written beside the rule.
