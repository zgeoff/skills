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
6. Close each hole that matters, in the simplest way that does the whole job, and build nothing for
   the rest.
7. Make a mistake cheap to undo, instead of asking before every action.
8. Let a failure show, instead of hiding it behind a quiet fallback.
9. Make a refusal say how to get past it.
10. Define each piece of data once, so no copy can drift from it.
11. Leave a limit to the system that enforces it, instead of building a second copy in yours.
12. Keep each dependency visible in the code that uses it.
13. Write code that doesn't need to know who calls it, and give an agent every action a person has.
14. Build systems that keep themselves running, instead of waiting for a person to step in.

## Risks

No design covers every case, so a reviewer can always find a hole. Settle each hole when it comes up
with the risk test, which asks two questions: does it matter, and what would the owner do about it?
Never file it for later.

### Does it matter?

Fix a failure that breaks what the work was asked to do: that's a defect, and it matters. Fix a
mistake in the code you're changing too, when a small edit puts it right. Ask these about every
other hole, even one you can reproduce:

- **Who is in it?** Name the person or the event, from the data, the logs or everyday life. "Someone
  could" names nobody. When you can name nobody, it doesn't matter.
- **Would they notice, and could they put it right?** When they would and could, let it happen, and
  make putting it right cheap. When it would reach them unnoticed, or can't be undone, it matters.
- **What stops it already?** Rely on a provider's quota, a database constraint or a card's limit,
  and build no second copy.
- **Is it their own setting?** Give it a good default, and don't cap it.

For a security hole, name the attacker. An agent that uses the access its owner gave it, in a system
the owner runs, isn't one. A stranger who gets that access is, such as through text that the agent
reads. So is one user who gets at what belongs to another. Close that way in, and leave the agent
what its job needs.

### What would the owner do about it?

When the hole doesn't matter, accept it: build nothing, and say why in a line. When it matters,
close it now, with the first of these that does the whole job:

1. Delete what causes it, such as a rule that protects nothing or code that nothing uses.
2. Move the thing to where it belongs, so the hole goes away.
3. Tell the model, with a sentence in its prompt.
4. Fix it in the code that is already there.
5. Build a new part.

Prove that the fix works. Before you build a new part, look for a smaller fix that closes the same
hole. Count what each fix adds to everyday use, and never count its lines.

### At each step

- When you design, list each hole you leave open as an accepted risk, with whom it reaches, how they
  would notice and how they put it right, or that you can name nobody in it.
- When you build, leave alone a hole that the design lists. Run the risk test again when your work
  changes who is in it or what it costs them.
- When you review, say for each hole who is in it, how you know, whether they would notice, whether
  it can be undone, and what its fix would add. Leave out a hole when you can name nobody in it. No
  findings is a good review.
- When a limit on your side does a job that an outside one can't, such as a budget for one task
  under a quota for the whole account, treat it as a convenience. Build it from the numbers you're
  given, and accept that it may be a little wrong.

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
