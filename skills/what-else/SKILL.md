---
name: what-else
description:
  "Reopens a decision before the user makes it: lists what the decision takes for granted, gets
  options from a fresh subagent that saw only the problem, sets them beside the agent's own, and
  gives each option with what it gains and loses, then the option the agent would pick. Load it for
  /what-else, 'what else could we do', 'treat nothing as sacred', and when the user doubts the
  options in front of them."
---

# What else

The user who starts this skill is telling you: "Treat nothing as sacred. I think there are ways we
haven't considered." Read that as said to you now, about the decision last put to them. When no
decision is open, read it as said about the direction the work is taking. Question the problem as
stated, the goal, the user's proposals and your own.

You've been in the thread, so your options stay close to the ones already offered. Get a second list
from a fresh subagent that sees only the problem, and set it beside yours. Change nothing in the
repo. The user reads your reply to decide, so hand back the options, each with what it gains and
loses, then the option you'd pick.

## Key rules

- [What the decision takes for granted](#what-the-decision-takes-for-granted): each assumption, and
  what opens up without it.
- [Two lists](#two-lists): one from a fresh subagent that gets the problem and none of the options,
  and yours, finished before you read the subagent's.
- [The options](#the-options): at most 6, the current path among them, each with its gain, its loss
  and each guess marked.
- [Your pick](#your-pick): the option, the reason, and the fact that would change it.

## What the decision takes for granted

Write down each thing the decision assumes:

- the problem as stated, and the goal behind it;
- each constraint someone named;
- what every offered option has in common.

Beside each, write what becomes possible when you drop it. Keep this list as your notes. In the
reply, name only the assumptions that an option drops, in a line or two.

## Two lists

Write the problem behind the decision in one or two sentences, with no option named. Use the user's
words where they stated it: your summary carries the thread's view of it.

Then spawn one fresh subagent, never a fork: a fork inherits the thread. Give it this prompt and
nothing else:

```text
<the problem, in one or two sentences>
The repo is at <absolute path>. Read what you need from it.
List up to 6 ways to deal with this problem that differ in kind. Include doing nothing and solving
a different problem. For each, say what it gains and what it loses, and mark each claim you
didn't check as a guess. Recommend none of them. Change no file.
```

Keep the recommendation for yourself, because the subagent has none of the thread's facts and you
do. Leave the repo line out when the decision isn't about a repo.

While the subagent works, write your own list of options. Include the current path, doing nothing,
and solving a different problem. Finish your list before you read the subagent's. After you read its
list, you can't tell which options were yours.

When you can't spawn a subagent, or it hands back no list, go on with your own list, and say in your
reply that it has no list from outside the thread.

## The options

Merge the two lists into at most 6 options that differ in kind, the current path first. The user has
to weigh each option against the rest, and can't do that across a longer list. For each, give:

- the option, in a line;
- what the user gains;
- what the user loses, including the finished work and the earlier decisions it throws away, and
  each constraint someone named that it breaks;
- "guess" beside each claim you didn't check. Mark a guess anywhere else in the reply too, such as
  in your pick. When one read or one command settles a claim, check it first.

Then mark where each option came from:

- Mark each option that only the subagent found, and that nobody raised earlier in the thread: you
  missed it from inside the thread.
- For an option that only you found, name the piece of the thread it rests on.
- When either list holds an option the thread already ruled out, give it one line after the options,
  outside the 6, with the reason it was ruled out. When that reason no longer holds, make it an
  option.

## Your pick

End with the option you'd pick, why, and the fact that would change your pick, such as "the second
option, because the data fits on one machine; past that, the first". Then stop: the user decides.

**Reply:** the assumptions that an option drops, in a line or two; the options, each with its gain,
its loss, its guesses and where it came from; a line for each option the thread ruled out; then your
pick, its reason and the fact that would change it.
