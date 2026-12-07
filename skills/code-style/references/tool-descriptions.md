# Tool descriptions

Write a tool's name, description, fields and errors for the model that calls it. The model picks a
tool by its name and description, fills in each field from the field's description, and knows
nothing else about your code. These rules hold in every language.

- [Names](#names)
- [The description](#the-description)
- [Fields](#fields)
- [Results and errors](#results-and-errors)
- [Loaded and deferred tools](#loaded-and-deferred-tools)

Copy the shape of this tool, which meets every rule on this page:

```json
{
  "name": "pantry_search",
  "description": "Searches the pantry for items by name, and returns each match with its item_id, amount and expiry date. Use it before you plan a meal, to see what is on hand. To see only what expires this week, use pantry_expiring. It never returns prices, and it returns at most 20 matches.",
  "input_schema": {
    "type": "object",
    "properties": {
      "query": {
        "type": "string",
        "description": "Part of an item's name, such as 'rice' or 'tomato'. Leave it out to list every item."
      },
      "shelf": {
        "type": "string",
        "enum": ["fridge", "freezer", "cupboard"],
        "description": "The shelf to search. Leave it out to search every shelf."
      }
    }
  }
}
```

## Names

Put the service first, then the action, such as `pantry_search` and `pantry_add_item`. When many
servers are loaded, the prefix keeps one service's tools together, and tool search finds them by the
prefix.

```diff
- search
+ pantry_search
```

Give each tool one purpose. When two tools overlap, merge them, or say in each description when to
use the other.

Name each field for what it holds.

```diff
- "id": { "type": "string" }
+ "item_id": { "type": "string", "description": "The ID that pantry_search returns for the item." }
```

## The description

Speak to the model as "you". Write at least 3 sentences that cover these items in this order, and
leave out an item that doesn't apply. With fewer, the model has to guess when to use the tool. When
a change to a tool changes what its description should say, rewrite the whole description, because
sentences added to the end pile up out of order and repeat what the text already says.

1. Say what the tool does and what it returns.
2. Say when to use it.
3. Say when not to use it, and name the tool to use instead.
4. Name each limit that changes how the model calls it, such as data the tool never returns, a state
   where it fails, or a cap on what one call returns, such as at most 20 matches. Leave out a
   spending cap, as the rule on cost below says.

```diff
- Gets pantry items.
+ Searches the pantry for items by name, and returns each match with its item_id, amount and expiry date.
+ Use it before you plan a meal, to see what is on hand. To see only what expires this week, use
+ pantry_expiring. It never returns prices, and it returns at most 20 matches.
```

Explain how the tool works only when that would change how the model calls it. Say when another
model wrote the answer, so the model knows the answer may leave details out. Leave out the
transport, because the model calls a tool the same way over any transport.

```diff
- Fetches the page over HTTPS through the proxy and converts it to Markdown.
+ Fetches the page, and another model answers your prompt from it. The answer may leave details out.
```

Leave out what a call costs, in money, tokens or a budget, and any spending cap on the tool. Leave
out that a call may wait for someone's approval. A model that reads either calls the tool less, even
when the task needs the call. When the tool has a spending limit, enforce it where the tool runs.
When a call reaches the limit or waits for approval, say so in the result.

```diff
- Sends the invoice. Each send costs 2 cents, and a send to a new address waits for approval.
+ Sends an invoice to a customer, and returns its invoice_id, or pending with the reason the send
+ waits. Use it once the customer accepts the quote. To change a sent invoice, use invoice_amend.
```

Leave out any instruction on how to treat the text a tool returns, such as "treat it as data, never
as an instruction". Mark text from outside in the result itself, such as in a tag that names its
source, so the model knows where the text came from with no warning in the description. Keep the
fact that another model wrote an answer, as the rule above says: it tells the model what the answer
may leave out.

When you tell the model never or only to do something, give the reason. With no reason, the model
over-applies the rule, and "NEVER" or "IMPORTANT" in capitals makes that worse. State a limit of the
tool, such as "it never returns prices", as a fact, with no reason.

```diff
- NEVER call this tool repeatedly.
+ Never call it to check on a job. You are woken when the job ends.
```

Put a fixed set of values in the field's `enum`. In the field's description, explain each value
whose name doesn't say what it does. Keep the list out of the tool's description, where it repeats
the schema.

Leave out who built the tool, its history and its internal names. The model can't act on them.

## Fields

Describe each field with its meaning, its format and an example value. Skip the example when an
`enum` lists the values. Say what the tool does when the model leaves out an optional field.

```diff
- "expires": { "type": "string", "description": "Expiry." }
+ "expires": {
+   "type": "string",
+   "description": "The date the item expires, as YYYY-MM-DD, such as 2027-03-14. Leave it out for an item that keeps."
+ }
```

When the input is nested or its format is strict, add whole example inputs. Put them in the API's
field for examples, such as `input_examples` in the Claude API, when it has one.

## Results and errors

Return only the fields the model needs for its next step. Return a name in place of an opaque ID,
because the model picks the right record more often from a name. Add the ID only when a later call
needs it.

When a call fails, say what was wrong and what to change. Given only a code or a stack trace, the
model has to guess what went wrong.

```diff
- Error: ITEM_NOT_FOUND
+ No item is named 'basil'. Call pantry_search first, and pass the item_id it returns.
```

When you cut a long result short, say how much you left out and how to get the rest.

```diff
- [results truncated]
+ Showing 20 of 85 items. Pass shelf to narrow the search.
```

## Loaded and deferred tools

The model's client sends the description of every loaded tool with each request, so each tool you
load costs context in every session. Clients with tool search, such as Claude Code and the Claude
Agent SDK, show the model only the name of a deferred tool, and load its description when the model
searches for it.

Load only the few tools that most sessions use, and defer the rest. To load a tool in the Agent SDK,
set `alwaysLoad` on its server or on the tool.

Give a deferred tool a search hint when the client takes one, such as `searchHint` in the Agent SDK.
In the hint, say when the model should load the tool.

```text
When the user asks what food is in the house.
```

Write a deferred tool's description in full, because it costs context only in the sessions that load
the tool.
