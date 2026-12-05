# One question

Ask for the case that breaks the claim. A reviewer asked to confirm a claim tends to confirm it.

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

When you find such a case, give each one: the exact input or sequence of events, what happens, and the check that shows it, with the command and its output when you ran it.

When you checked and found none, reply with the one word <answer word>, and then one line on what you checked.

When you couldn't check it, reply with the one word UNSETTLED, and then what would settle it.
```

## Act on the answer

- When the reviewer replies with the answer word, count the claim as checked by another model, and
  name the model where you report it.
- When it finds a case, reproduce it. Then hand it back to the skill that asked the question, such
  as [blast-radius](../../blast-radius/SKILL.md), and follow that skill. When no skill asked, run
  the risk test on it, as [After the answer](../SKILL.md#after-the-answer) says.
- When it replies UNSETTLED, run what would settle it yourself, or report the claim as unchecked.

A question has no fixes to check, so send no re-check for it. Ask the same question again only when
the skill that asked it says to.
