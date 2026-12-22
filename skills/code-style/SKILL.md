---
name: code-style
description:
  "Code style for zgeoff TypeScript repos: file layout, names, state, unions, types, structure,
  errors, comments, and the function-name verb table. Load it before you write, review or rename
  TypeScript, and before you write the name, description or fields of a tool that a model calls, in
  any language. Load the repo's project-code-style skill beside it, for that repo's stricter rules
  and its departures."
metadata:
  kind: rule-set
---

# Code style

The shared lint config enforces many of these rules. When a `zgeoff/*` rule fails, follow its
message.

## References

- [State, waiting and processes](./references/state-and-processes.md): code that saves or sends a
  status, keeps states in a long-lived object, waits, locks a file, or sends data to another process
  or package.
- [Function names](./references/function-names.md): naming a function, or fixing a verb lint error.
  It holds the verb table, with the guarantee each verb makes.
- [Tool descriptions](./references/tool-descriptions.md): writing or reviewing the name,
  description, fields, results or errors of a tool that a model calls, such as an MCP tool, in any
  language.

## Files and modules

- Give each file one main export, and name the file after it: `parse-cli-args.ts` exports
  `parseCLIArgs`. `index.ts`, `types.ts` and `constants.ts` are exempt from both. When a file has
  only a side effect, name it for what it does: `augment-bun-test.ts`.
- Put each type or constant just above its first use: the main export's types and constants go
  between the imports and the main export, and its helpers go below it.
- When two or more non-test files use a type, put it in `types.ts` in the nearest folder that holds
  them all. Create that `types.ts` when the folder has none.
- Write a class only for a custom error: `class QuotaError extends Error`.

## Names

- Write an acronym in capitals: `parseCLIArgs`, `userID`, `packageURL`. At the start of a camelCase
  name, write it in lowercase: `cliPath`, `idToken`. Keep the spelling that another service uses for
  a field in its own JSON, and convert it where you parse or send it.
- Name a value for what it holds, in full words: `session`, not `s`; `manager`, not `mgr`.
- Use a short name only from this list:
  - `x` and `y` for coordinates, `z` for zod, `$` for Bun's shell, `_` for an unused value;
  - `ctx`, `id`, `db`, `args`, `params`, `repo` and `info`.
- End a name with its unit, timestamps too: `dueAtMs`, never `ms`.

## Unions

- Branch on a union with `match(value)…exhaustive()` from `ts-pattern`, never `switch`, so a new
  member fails the type check.
- End with `.otherwise()` in only two cases:
  - for an open value, such as a string from outside the program;
  - for a fixed list of kinds that a library sets, such as an SDK's event kinds. Name only the kinds
    the code handles, and make the `.otherwise()` do nothing.

## Types

- Never write a type assertion, except `as const`: it claims a type the compiler can't check. Use a
  type guard, an annotation, `satisfies` or a schema parse. When none of those works, call or add a
  helper in `@zgeoff/std`, in a folder whose lint config allows an assertion.

## Structure

- Split in two a function that reads, branches on what it read, then writes, removes or runs
  something:
  - Make a pure function that takes the values read and returns what to do. Give it a verb from a
    no-I/O row of the [verb table](./references/function-names.md), such as `collect` or `pick`.
  - Make a thin function that does the reads, calls the pure one, and acts on its result. Give it
    the I/O verb that fits, such as `run`, `write` or `remove`, and no decision of its own.
- Test the pure function with one `test.each` row of plain data per edge case. In one combined
  function, each case needs a stand-in for every read and write, so edges go untested.
- Reach I/O through dependencies the caller passes in. Create real clients only in the composition
  root, as the [architecture](../architecture/SKILL.md) skill says. Import `withFileLock` directly,
  as [File locks](./references/state-and-processes.md#file-locks) says.
- Never add an option, parameter or extension point before a caller uses it.

```ts
export async function runReminders(dependencies: ReminderDependencies): Promise<void> {
  const tasks = await dependencies.db.readOpenTasks();

  for (const task of collectDueReminders(tasks, dependencies.clock.now())) {
    await dependencies.mail.writeReminder(task.owner, task.id);
  }
}

export function collectDueReminders(tasks: readonly Task[], nowMs: number): Task[] {
  return tasks.filter((task) => task.dueAtMs < nowMs && task.remindedAtMs === null);
}
```

## Errors and logs

- Return an expected outcome, such as a miss or bad input from outside, as a value of the return
  type. Throw only what the caller can't plan for.
- Call `invariant()` from `tiny-invariant` on a state that only a bug can reach.
- Log failures, state changes and slow calls. A call to the network, a database, a disk or a
  subprocess is slow past its latency target, or past 1 second without one. Log a slow call's
  duration and what it called.
- In per-request or per-item code, put the request or item ID in each log line, a slow call's
  included.

## Comments

- Never disable a `zgeoff/*` rule, `typescript/consistent-type-assertions` or
  `typescript/ban-ts-comment`, inline or in a repo config: the shared lint config refuses the inline
  comment, and the `lint-overrides` check of `@zgeoff/chex` fails the config. Fix the code, or add
  the case to the config option that the rule's message names.
- Write a `//` comment only to give the reason for an inline disable of any other rule or for a
  config exemption, or to say why the obvious alternative is wrong when the cause sits outside the
  file: a library bug, a runtime quirk, a measured number. In a comment on a config exemption, give
  the PR's link, and an expiry when the exemption can end, such as the 90 days that the
  [correct](../correct/SKILL.md) skill sets.
- Put what callers rely on in a test name, such as `it returns null for an unknown ID`. When code in
  another package depends on an invariant of yours, also state it in the doc under `docs/` for that
  part of the system.
- Don't name another declaration in a comment. State the fact, so a rename can't leave it stale.

## One-off codemods

- Put a one-off codemod in the PR description, in a `<details>` block with the command that ran it,
  never in the repo.

## Shared helpers

Use [`@zgeoff/std`](https://github.com/zgeoff/tools/tree/main/packages/std) instead of writing your
own. Find every helper in its `src/index.ts` and in the `exports` of its `package.json`.

- Narrow with `isRecord` and `isOneOf`, and type with `toTagged` for an ID, `toReadonlyDeep` for
  plain data, `toRows` for untyped database rows and `machineTypes` for an xstate `setup()`.
- Reshape an object with `pick`, `mergeDeep` for a deep partial, `toExactOptional` to drop
  `undefined` keys, and `buildPathProxy` for typed keys.
- Type the clock you pass in as `Clock`, and wire `systemClock` in the composition root.
- Turn a promise's failure into a value with `toSettledResult`, and branch on its `status`. Never
  use `.catch()` for this: it also catches a throw in the success handler.
- Read a file's text with `readOptionalText`, which returns `undefined` when the file doesn't exist.
- Hand an entry point's output writer to the code it runs with `writeStdout`.
- When a read, a decision and a write must be one step across processes, lock a separate lock file
  with `withFileLock`, as [File locks](./references/state-and-processes.md#file-locks) says.

## Function names

- When a function's job has a row in [Function names](./references/function-names.md), start its
  name with that row's verb, or with `resolve`, and keep the row's guarantee. Otherwise use any verb
  that fits.
- Never start a name with a verb on the reference's banned list, such as `process`, `manage` or
  `perform`.
