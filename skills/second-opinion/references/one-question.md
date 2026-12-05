# One question

Ask one narrow question when you need one fact or one yes-or-no answer, such as "is it safe to
force-push this branch?" or "find an input this parser accepts and shouldn't". It costs a fraction
of a review. Use it for a check that another skill asks for, such as the fact that makes a change
safe, from the [blast-radius](../../blast-radius/SKILL.md) skill.

Ask for the case that breaks the claim: a reviewer asked to confirm a claim tends to confirm it.

## Write the prompt

Copy the template to a file in your scratch folder, and replace each placeholder:

- `<read>`: the command that prints the change, or the paths to read.
- `<claim>`: the claim, as a sentence that is either true or false, such as "every caller of the
  export API passes an account ID".
- `<run>`: a command the reviewer can run to test the claim, or "none".
- `<answer word>`: the one word for a claim that holds, such as `HOLDS` or `SAFE`.

```text
Answer one question. Read only, and change no file.

Read: <read>

Find a case where this is false: <claim>

You can test it with: <run>

When you find no such case, reply with the one word <answer word>, and then one line on what you checked.

When you find one, give each case: the exact input or sequence of events, what happens, and the check that shows it, with the command and its output when you ran it.
```

## Act on the answer

- **No case:** count the claim as checked by another model, and name the model where you report it.
- **A case:** reproduce it, then treat it as a finding of the review the question was part of. When
  it came from no review, put it through the risk test, as
  [After the answer](../SKILL.md#after-the-answer) says.

A question has no fixes to check, so ask no re-check for it. Ask the same question again after a
fix, when the fix touched the code the claim is about.

**Reply:** the claim, the answer, and each case with what you did about it.
