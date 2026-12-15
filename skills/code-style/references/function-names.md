# Function names

Read this before you name a function, or when a `zgeoff/function-verb` or `zgeoff/verb-contract`
lint error names a verb. Read [SKILL.md](../SKILL.md) first.

When a function's job has a row, start its name with that row's verb, and keep the row's guarantee.
Give any other function any verb that fits, except the banned verbs below.

| Job                                                                                                       | Verb                         | Guarantee                                                                         |
| --------------------------------------------------------------------------------------------------------- | ---------------------------- | --------------------------------------------------------------------------------- |
| boolean answer                                                                                            | `is`, `has`, `can`, `should` | returns a boolean; no I/O                                                         |
| boolean answer that needs I/O                                                                             | `probe`                      | returns a boolean; may do I/O                                                     |
| value from arguments, test data factories included                                                        | `build`                      | no I/O                                                                            |
| text or raw input → structure                                                                             | `parse`                      | no I/O                                                                            |
| value → text or markup                                                                                    | `format`, `render`           | no I/O                                                                            |
| choice among known alternatives                                                                           | `pick`                       | no I/O                                                                            |
| lookup that can miss                                                                                      | `find`                       | no I/O; can return null or undefined                                              |
| lookup that can't miss                                                                                    | `get`                        | no I/O; never returns null or undefined                                           |
| many values gathered from a traversal                                                                     | `collect`                    | no I/O                                                                            |
| cheap change of representation                                                                            | `to`                         | no I/O                                                                            |
| content in from outside the process                                                                       | `read`                       | may do I/O                                                                        |
| content out to outside the process                                                                        | `write`                      | may do I/O                                                                        |
| subprocess or task                                                                                        | `run`                        | may do I/O                                                                        |
| resource brought into existence                                                                           | `create`                     | may do I/O                                                                        |
| resource taken away                                                                                       | `remove`                     | may do I/O                                                                        |
| function that returns a function                                                                          | `make`                       | returns a function                                                                |
| higher-order wrapper                                                                                      | `with`                       | runs a callback inside a context                                                  |
| React hook                                                                                                | `use`                        | follows the rules of hooks                                                        |
| prop or parameter that takes an event callback                                                            | `on`                         | follows the framework's callback convention                                       |
| function passed to an `on` prop, or a function that handles a framework lifecycle event such as a request | `handle`                     | follows the framework's callback convention                                       |
| a test file's per-test fixture                                                                            | `setupTest`                  | as the testing skill's [setupTest](../../testing/SKILL.md#setuptest) section says |
| stored state put in place for a test, through the production module when the module can make that state   | `seed`                       | may do I/O; test code only ([seeding rules](../../testing/references/seeding.md)) |

- Keep a pure function pure all the way down: a `build` that calls a `read` does I/O. The
  [`zgeoff/verb-contract`](https://github.com/zgeoff/tools/blob/2855d0d5/docs/architecture/oxlint-config-code-style.md)
  rule in `@zgeoff/oxlint-config` checks the verbs, but it can't see I/O inside an npm package or
  behind a helper whose name hides it. Check those by hand.
- Start a boolean function with `is`, `has`, `can` or `should` even when another verb reads well,
  except:
  - Use `probe` when it needs I/O;
  - Keep the I/O verb when it returns a success flag, such as `removeFile`;
  - Keep a leading `use`, `on` or `handle`.
- Never use `make`, `with`, `use`, `on` or `to` as a whole name. Follow it with a noun, such as
  `toPosixPath`.
- You may start a name with `resolve` in place of a row's verb, whether or not it does I/O.
- Never start a name with one of these verbs. They say nothing about I/O or a miss:
  - `process`, `manage`, `do`, `perform`, `execute` or `compute`;
  - `fetch`, `save`, `store`, `delete`, `search` or `lookup`. For a database read that can miss, use
    `read` and return `null`;
  - `handle`, outside a callback.
