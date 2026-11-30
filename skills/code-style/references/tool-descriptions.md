# Tool descriptions

A model picks a tool from its name and description, and fills in each field from the field's
description. It has none of your context. Write all of this text for that model, in any language the
tool is built in.

## Names

- Put the service or area first, then the action: `pantry.search`, `pantry.add_item`. With many
  servers loaded, the prefix keeps similar tools apart, and tool search finds them by it.
- Give each tool one purpose. When two tools overlap, merge them, or say in each one when to pick
  the other.
- Name a field for what it holds: `recipe_id`, never `id` or `recipe`.

## The description

Speak to the model as "you". Write 3 to 6 sentences, in this order:

1. What the tool does, and what it returns.
2. When to use it.
3. When not to use it, and which tool to use instead.
4. Each limit that changes how the model calls it, such as data the tool never returns, a state
   where it fails, a cap or a cost.

```text
Searches the pantry for items by name, and returns each match with its amount and expiry date. Use it before you plan a meal, to see what is on hand. To see only what expires soon, use pantry.expiring. It never returns prices, and it caps the results at 20 matches.
```

- Explain how the tool works only when that changes how the model uses it. "Another model summarises
  the page, so the summary may leave details out" changes what the model trusts. "The call goes over
  HTTP" changes nothing.
- Give the reason beside each "never" or "only": "Never call it to check on a job. You are woken
  when the job ends." A bare "NEVER" or "IMPORTANT" gives the model no reason to work from, and it
  over-applies the rule.
- Put a fixed set of values in the field's schema as an enum, and their meanings in the field's
  description. A list in the tool's description repeats the schema.
- Leave out who built the tool, its history and its internal names. The model can't act on them.

## Fields

- Describe each field: what it means, its format, and an example value. Write "the date the item
  expires, as YYYY-MM-DD, such as 2027-03-14".
- Say what the tool does when the model leaves out an optional field.
- When the input is nested or the format is strict, add whole example inputs, if the tool's API
  takes them, such as `input_examples` in the Claude API.

## Results and errors

- Return only the fields the model needs for its next step. Prefer a name to an opaque ID, and keep
  an ID only when a later call needs it.
- When a call fails, say what was wrong and what to change: "No item is named 'basil'. Search with
  pantry.search first, and pass the name it returns." A bare code or a stack trace leaves the model
  to guess.
- When you cut a long result short, say how much was left out and how to get the rest.

## Loaded and deferred tools

Every loaded tool's description goes into each request, so a large tool set fills the context. When
the client supports tool search, as Claude Code and the Claude Agent SDK do, the model sees only a
deferred tool's name until it searches for that tool.

- Keep loaded only the few tools the model needs in most sessions, and defer the rest. In the Agent
  SDK, set `alwaysLoad` on the server or on each tool.
- Name each deferred tool for its purpose, and give it a search hint when the client takes one, such
  as `searchHint` in the Agent SDK. Write the hint as when to load the tool: "When the user asks
  what is in the pantry."
- Write a deferred tool's description in full. Deferral removes its cost from the sessions that
  never load it.
