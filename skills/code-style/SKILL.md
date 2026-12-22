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
- Order a file as imports, the main export, then its helpers in the order it calls them. Put each
  type or constant just above its first use: the main export's types and constants go between the
  imports and the main export.
- When two or more non-test files use a type, put it in `types.ts` in the nearest folder that holds
  them all. Create that `types.ts` when the folder has none. Keep a type that one file uses in that
  file.
- Make objects with factory functions. Write a class only for a custom error:
  `class QuotaError extends Error`.

## Names

- Write an acronym in capitals: `parseCLIArgs`, `userID`, `packageURL`. At the start of a camelCase
  name, write it in lowercase: `cliPath`, `idToken`.
- Name a value for what it holds, in full words: `session`, not `s`; `manager`, not `mgr`.
- Use a short name only from this list:
  - `x` and `y` for coordinates, `z` for zod, `$` for Bun's shell, `_` for an unused value;
  - `ctx`, `id`, `db`, `args`, `params`, `repo` and `info`.
- End a name with its unit, timestamps too: `dueAtMs`, never `ms`.

## Unions

- Branch on a union with `match(value)…exhaustive()` from `ts-pattern`, never `switch`, so a new
  member fails the type check.
- End with `.otherwise()` only for an open value, such as a string from outside the program.
- When a match covers a fixed list of kinds, such as an SDK's event kinds, name only the kinds the
  code handles, and send every other kind to one `.otherwise()` that does nothing.

## Types

- Never write a type assertion, except `as const`: it claims a type the compiler can't check. Use a
  type guard, an annotation, `satisfies` or a schema parse. When none of those works, call or add a
  helper in `@zgeoff/std`, in a folder whose lint config allows an assertion. The shared lint config
  refuses an assertion everywhere else.
- Never let `any` reach a typed value. Make it `unknown` and narrow it, or parse it. `JSON.parse`
  returns `any`.

## Structure

- Split in two a function that reads, branches on what it read, then writes, removes or runs
  something:
  - Make a pure function that takes the values read and returns what to do. Give it a verb from a
    no-I/O row of the [verb table](./references/function-names.md), such as `collect` or `pick`, so
    the
    [`zgeoff/verb-contract`](https://github.com/zgeoff/tools/blob/2855d0d5/docs/architecture/oxlint-config-code-style.md)
    lint rule keeps I/O out of it;
  - Make a thin function that does the reads, calls the pure one, and acts on its result. Give it
    the I/O verb that fits, such as `run`, `write` or `remove`, and no decision of its own.
- Write and test the pure function before the thin one, with one `test.each` row of plain data per
  edge case. In one combined function, each case needs a stand-in for every read and write, so edges
  go untested.
- Reach I/O through dependencies the caller passes in. Create real clients only in the composition
  root, as the [architecture](../architecture/SKILL.md) skill says. For a file lock, import
  `withFileLock` directly, as [File locks](./references/state-and-processes.md#file-locks) says.
- Never write a wrapper that only passes its arguments on.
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
- Never recheck what the value's source guarantees, such as a field its schema requires, its type,
  or a library's documented behaviour.
- Call `invariant()` from `tiny-invariant` on a state that only a bug can reach.
- Log failures, state changes and slow calls. A call to the network, a database, a disk or a
  subprocess is slow past its latency target, or past 1 second without one. Log a slow call's
  duration and what it called.
- In per-request or per-item code, put the request or item ID in each log line. Never log a call
  there that succeeds, isn't slow and changes no state.

## Comments

- Never disable a `zgeoff/*` rule, `typescript/consistent-type-assertions` or
  `typescript/ban-ts-comment`, inline or in a repo config: the shared lint config refuses the inline
  comment, and the `lint-overrides` check of `@zgeoff/chex` fails the config. Fix the code, or add
  the case to the config option that the rule's message names.
- Write a `//` comment only to give the reason for an inline disable of any other rule or for a
  config exemption, or to say why the obvious alternative is wrong when the cause sits outside the
  file: a library bug, a runtime quirk, a measured number. Put it beside the code it explains, in
  three lines at most.
- Never restate what the code or a test shows.
- Never write history or project state in a comment, such as "previously", an issue number or "not
  wired yet". Put it in the commit. In a comment on an exemption in a check's config, give the PR's
  link, and an expiry when the exemption can end, such as the 90 days that the
  [correct](../correct/SKILL.md) skill sets.
- Put what callers rely on in a test name, such as `it returns null for an unknown ID`. When code in
  another package depends on an invariant of yours, also state it in the doc under `docs/` for that
  part of the system.
- Don't name another declaration in a comment. State the fact, so a rename can't leave it stale.

## One-off codemods

- Put a one-off codemod in the PR description, in a `<details>` block with the command that ran it,
  never in the repo.

## Shared helpers

Use these from [`@zgeoff/std`](https://github.com/zgeoff/tools/tree/main/packages/std) instead of
writing your own. Find every helper in its `src/index.ts` and in the `exports` of its
`package.json`.

- Narrow an `unknown`, such as parsed JSON, to a keyed object with `isRecord` before you index it.
- Narrow a string from outside the program to a literal union with `isOneOf`, with no cast.
- Copy only the listed keys of an object with `pick`.
- Merge a deep partial, such as a test's overrides, over a whole object with `mergeDeep`.
- Drop the `undefined` keys of a plain object with `toExactOptional`, so it fits a type with
  optional keys.
- Type plain data as readonly all the way down with `toReadonlyDeep`. It freezes nothing.
- Type a string, number or bigint as a tagged type, such as an ID, with `toTagged`.
- Type the rows a database driver hands back untyped with `toRows`.
- Fill the `types` value of an xstate `setup()` with `machineTypes`, with no cast.
- Build an object whose nodes each stand for a path, such as typed keys, with `buildPathProxy`.
- Type the clock you pass in as `Clock`, and wire `systemClock` in the composition root.
- In production code, wait for a value to change with `waitUntil`, which takes a change subscription
  and a done check. In a test, use `waitFor`, as the testing skill says.
- Turn a promise's failure into a value with `toSettledResult`, and branch on its `status`. Never
  pass `.then` a second handler, and never use `.catch()` for this: `.catch()` also catches a throw
  in the success handler.
- Read a file's text with `readOptionalText`, which returns `undefined` when the file doesn't exist.
- Hand an entry point's output writer to the code it runs with `writeStdout`.
- Lock a separate lock file, never the data file itself, with `withFileLock` from
  `@zgeoff/std/with-file-lock`. The lock writes its owner into the file it locks.

## Function names

- Start a function's name with the verb in its job's row of
  [Function names](./references/function-names.md), or with `resolve`, and keep the row's guarantee.
  The `zgeoff/function-verb` and `zgeoff/verb-contract` lint rules fail a wrong verb.
- Never start a name with a verb on the reference's banned list, such as `process`, `manage` or
  `perform`.
