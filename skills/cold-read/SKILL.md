---
name: cold-read
description:
  "Runs a cold read of a doc or a skill. You write your answers to a fixed set of questions, a fresh
  subagent with none of your conversation answers the same questions from the file alone, and each
  answer that differs from yours is a place the file doesn't say what you meant. It also reports
  sentences that contradict each other or the writing rules. Use for /cold-read <path>, 'cold read
  this', and before you hand over any doc or skill you wrote."
---

# Cold read

You read a file with your own context in your head: the conversation, the ticket and the diff when
you wrote it, the repo when you didn't. So you can't tell how it reads to someone without them.
Write down what each file should tell a reader, hand the files to a fresh subagent, the cold reader,
and compare its answers with yours. Fix each place they differ.

Give a change one cold read, at one commit, across the files that [Run it](#run-it) names. Fix
everything it finds, then go on to deslop. Never read again after the fixes, even when a later
commit changes a file: a fresh reader always finds something, so a second read would never end.

Hand back:

- each answer that differed, and the fix you made for it;
- each rule you added to close a gap;
- each question for the user;
- each check you skipped, such as the scripted checks outside a repo, and each failure in a file you
  didn't change.

## Key rules

- [Run it](#run-it): your answers first, then one fresh subagent that gets the change's files, minus
  a doc edited for a code change, told nothing about the change.
- [Act on it](#act-on-it): turn each finding into a change in the repo: a fix to the file or the
  rules file, or a rule that closes a gap. When another session or a person owns the file, hand the
  finding to them.
- [After the read](#after-the-read): one read for each change, then one deslop, with no second read.

## References

- [Cold reader](./references/cold-reader.md): the cold reader's instructions and its questions.
  Point the subagent at cold-reader.md itself. If you paraphrase it, you drop rules it needs.

## Run it

1. From the repo root, run the scripted checks, and fix each failure in a file you changed. When the
   repo has a `check:docs` script, run the checks it lists in place of this command:

   ```bash
   bun x @zgeoff/chex prose length links readmes skill
   ```

   Name a failure in any other file in your reply. Outside a repo, skip this step, and say so.

2. Collect the rules files: [docs-writing](../docs-writing/SKILL.md),
   [skill-writing](../skill-writing/SKILL.md), and the repo's project-docs-writing skill when it has
   one. Add [design-docs](../design-docs/SKILL.md) for a design or a decision record, and
   docs-writing's [READMEs](../docs-writing/references/readmes.md) for a README. Take each from the
   repo you work in, under `.agents/skills/`, or under `skills/` in the repo that publishes these
   skills. The file you check may be the one that changes the rules. Outside a repo, take each from
   where your agent loads skills, such as `~/.claude/skills/`.
3. Decide what the file is. Anything an agent reads to do its work, such as a skill, a reference, a
   brief or AGENTS.md, is a skill. Anything else is a doc.
4. Write your own answer to each question in
   [The questions](./references/cold-reader.md#the-questions) for that kind of file, in a scratch
   file, before you spawn anything. Answer with what the file is meant to tell a reader. When you
   didn't write the file, take that from the file, the skills or docs that point at it, and the
   repo. Write "doesn't apply" for each question in the file's row of
   [Questions to skip](./references/cold-reader.md#questions-to-skip), and for a question this file
   has no need to answer, such as commands in a skill that runs none. When you answer question 5
   with a limit that has no reason, note it as a gap only when the limit looks arbitrary to someone
   without your context, and you can't find the reason in a doc the file links to. When the rules
   have a reference for the file's kind, such as READMEs, write "doesn't apply" for each question
   outside that reference. When a question applies and you can't answer it, note it as a gap in the
   file or in the rules.
5. Spawn one `general-purpose` subagent, the cold reader, and give it every doc and skill file the
   change touches. A skill's SKILL.md and each of its references are separate files. When the change
   touches more than 20 files, split them across several subagents of 20 files or fewer, and spawn
   them together: past 20 files, one reader's context grows too large. Never use a fork: a fork
   inherits your conversation. Leave out an existing doc that you edited for a code change, short of
   a rewrite: docs-writing checks it with an edit reviewer.
6. Give each subagent this prompt and nothing else. `<skill_dir>` is the absolute path of the folder
   this SKILL.md is in.

   ```text
   Read <skill_dir>/references/cold-reader.md and follow it as your instructions.
   The files, each with its kind:
   - <absolute path> (<doc | skill>)
   The rules: <absolute path to each rules file, one per line>
   ```

   When you own only part of a file, such as the sections a template leaves you to fill, add
   `, only: <each heading>` after the file's kind, and list each heading your change owns. The
   reader then answers from those sections alone. Leave out what the file is for and what changed.
   The real reader won't know either. When a subagent ends without its report, ask it once for the
   report. Don't count a read with no report.

## Act on it

Compare each of the cold reader's answers with yours. Count an answer as matching when it has the
same facts, in any words. Where your answer is "doesn't apply", count either "Not answered" or an
answer that says the file covers no such thing as a match. Where your answer gives a reason from a
doc the file links to, count "no reason given" as a match, because the cold reader skips linked
docs.

Turn every finding into a change to text in the repo, or hand it to whoever owns the file, as in the
last two bullets below. Another session never sees a decision you made only in your head. Its cold
reader raises the same finding again.

- **Fix the file** when the answer differs, quotes two answers, or says "Not answered" to a question
  your answer says applies. Fix it when the file contradicts itself or a rule that is right for it.
  Fix it too when the cold reader misread a sentence: a fresh reader misread it, so the next one
  can. When the answer lives in code, say which file holds it and link that file, without copying
  the code.
- **Fix the rules file** when the file contradicts a rule and both are right for their own case.
  Write the exception into the rule, so no later reader raises it.
- **Close a gap** when you couldn't write your own answer, or a fix needs a rule no rules file has.
  Write the answer most repos would expect as a rule, in the file or in the rules file, and list it
  in your reply.
- **Check each fact you write** before you commit it, such as how a tool behaves, what a flag does,
  or why a rule exists. Read the docs or the source, or run it. The user can't check it faster than
  you can, so never ask them to confirm a fact. When you can't check one, leave that claim out and
  keep the rule it explains.
- **Ask the user** only when the choice needs their taste or their priorities, or reverses a rule
  that exists. Write your answer as the rule anyway, and ask whether to keep it. Close everything
  else yourself: a reason you wrote, a guess at what the author meant, a choice any convention
  settles, a contradiction, a fact you can check, a case nobody has hit yet, and what a rule costs
  to run. When the fix belongs in another repo, write what happens today and file an issue there.
  The user reads the rules you added in your reply. Put a question that another session raised
  through the same test before you pass it on. A contradiction stays yours to close, even when that
  session calls it a question of cost.
- **Hand a shared-rules gap to your caller** when another session owns that rules file, and count
  the finding as acted on.
- **Hand each finding to the file's owner** when someone else owns the file, such as a skill another
  agent writes for itself, or a file only the user may change. Read the file, and edit nothing.

Redraft each section a fix lands in. Start from what the section needs to say, and write it fresh.
If you start from the sentences the cold reader quoted, you keep the shape that misled it.

Leave the rest of the file alone. A sentence that led to no differing answer and contradicts nothing
isn't a finding.

## After the read

Give each pull request one cold read, or each task when there's no pull request. When you've acted
on every finding, the change's one deslop comes next. When you write a skill or a doc, run it as
"Check it" in [skill-writing](../skill-writing/SKILL.md) or [docs-writing](../docs-writing/SKILL.md)
says; otherwise run [deslop](../deslop/SKILL.md) once yourself. Then run the scripted checks from
[Run it](#run-it). Spawn no second reader, for a fix or for a later commit.

**Reply:** each answer that differed and its fix; each rule you added to close a gap; each question
for the user; each check you skipped, and each failure in a file you didn't change.
