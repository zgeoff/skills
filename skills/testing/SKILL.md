---
name: testing
description:
  Testing rules for zgeoff repos, covering where a test lives, test shape, setupTest and cleanup,
  test data, stored state seeded and read through the module that creates it, schemas, assertions,
  matchers, time, boundaries, speed and which tests to run for a change. References cover seeding,
  slow tests and the command that runs each kind of test, factories, databases, HTTP mocking,
  cleanup, observability, system tests, shell scripts, workflows and Claude Code mods, plus
  frontend, Go and NixOS where a repo uses them. Load it before you write or review a test. Load the
  repo's project-testing skill beside it, for the test commands and utils in its Facts table, and
  for its stand-ins; where they disagree, the project skill wins.
metadata:
  kind: rule-set
---

# Testing

## References

- [Seeding](./references/seeding.md): seeds, seeders, and direct row writes.
- [Slow tests](./references/slow-tests.md): a slow test, and each test command.
- [Factories](./references/factories.md): a factory.
- [Matchers](./references/matchers.md): a matcher per kind of value.
- [Schemas and access rules](./references/schemas-and-access.md): a schema, a parser or an access
  rule.
- [Boundaries](./references/boundaries.md): the stand-in for each boundary, and module mocks.
- [Database](./references/database.md): a package that owns a schema.
- [HTTP mocking](./references/http.md): a package that calls a remote service.
- [Cleanup](./references/cleanup.md): a reset in the test preload, cleanup order, or a leak between
  test files.
- [Observability](./references/observability.md): code that records telemetry.
- [System tests](./references/system-tests.md): placing a test, and an end-to-end, evaluation,
  property or golden test.
- [Shell scripts](./references/shell.md): a script's test.
- [Workflows](./references/workflows.md): a GitHub Actions step's logic, or a config file check.
- [Claude Code mod checks](./references/claude-code-mods.md): a mod's hooks.
- [Frontend](./references/frontend.md): React and TanStack clients in a web app.
- [Go testing](./references/go.md): Go tests.
- [NixOS testing](./references/nixos.md): Nix evaluation and VM tests.

## Principles

- Write each test so a reader understands it from its body alone.
- Test each behaviour you add or change through the function that the unit's callers call, so a
  refactor that keeps the behaviour leaves the test green. Check that the test fails when you revert
  the change, or when you break the code it covers.
- Bring each test you edit in line with these rules.
- Never cut a test that checks behaviour.
- Write no test for a branch that only a huge input reaches, and cut one you find, as
  [Huge inputs](./references/slow-tests.md#huge-inputs) says. Only this rule overrides the others
  here.

## Where a test lives

Here a module is one source file, and the unit is the code a test calls.

- Put a test beside the module or script it tests: `src/record-payment.test.ts`.
- Put a test that imports several packages beside the module it tests, in the package that wires
  those packages together, which already depends on each one. `chex test-layout` refuses an
  `integration/` folder, which belongs to no package and has no dependency list.
- Look for a shared helper in
  [`@zgeoff/testing`](https://github.com/zgeoff/tools/tree/main/packages/testing) first. Put a new
  one, with its own test, in `src/test-utils/` of the package that owns what it starts, builds or
  fakes. Put a shared harness under `testing/`, as [architecture](../architecture/SKILL.md) says.
- Put any other kind of test, such as an end-to-end test, where
  [Package layout](./references/system-tests.md#package-layout) shows.
- Without a project-testing skill, take each test's command from
  [Where each test runs](./references/slow-tests.md#where-each-test-runs).
- Run [`bun x @zgeoff/chex test-layout`](https://github.com/zgeoff/tools/tree/main/packages/chex)
  after you add a test file.

## Running tests

- Run only the test files you're working on, by naming them. When the repo's pre-push hook runs its
  related-tests command, leave that run to the hook. Leave folders, lanes and suites to CI.
- When a run takes over a minute or two, stop it and report it as friction; see
  [The tests for a change](./references/slow-tests.md#the-tests-for-a-change).

## Test shape

- Write top-level `test()` calls, with no `describe`. Hooks in a `describe` couple its tests.
- Name the behaviour a caller sees in each title, as verb, outcome, condition:
  `it rejects a title longer than 120 characters`. In a file that tests several units, write `#` and
  the unit's name in place of `it`: `#archiveNote rejects …`.
- Arrange, act, assert. Write one act per test, except in an `e2e/` test, as
  [Files and shared hosts](./references/system-tests.md#files-and-shared-hosts) says, in a test of
  [several failed calls](./references/boundaries.md#failure-branches), and in a
  [property test](./references/system-tests.md#property-tests). Treat an earlier act the test
  depends on as arrangement, and don't assert on it.
- Use `test.each` only for cases that differ in values, with rows of plain data or
  [seed functions](./references/seeding.md#table-driven-tests).
- Never loop over assertions, beyond the cases
  [Property tests](./references/system-tests.md#property-tests) allows: you can't tell which case
  failed. Use `test.each`, or one collection matcher, such as `toSatisfyAll`.

## setupTest

- Put per-test setup in one local `setupTest()` that each test calls, never a hook such as
  `beforeEach`. Skip it when a test needs no setup, such as a test of a pure function.
- In `setupTest()`, wire the unit and what it needs, such as the test's temp folder, the database,
  the clock and the [seeder](./references/seeding.md#buildseeder-and-setuptest). Leave the MSW
  network to the [test preload](./references/http.md#the-test-network).
- Give `setupTest()` no `if`, and no argument that decides the outcome, such as a record's state.
  The reader must see that in the test.
- Create each test's data in the test, even when every test needs the same. Set the time in each
  test whose code reads it.
- Declare only imports, `setupTest()` and tests at module level, plus the
  [Docker probe](./references/boundaries.md#containers) in a file whose `skipIf` reads it.
- Write at most one `setupTest()` per file, and never share it between files. Bind its result to one
  `const ctx`, never destructured.

Both helpers below live in `src/test-utils/`.

```ts
async function setupTest() {
  const db = await createTestDatabase('transaction');
  const deps = { db, clock: buildStubClock() };

  return { ...deps, service: createNotesService(deps), seed: buildSeeder(deps) };
}

test('it lists the notes of a user with none as empty', async () => {
  const ctx = await setupTest();
  const user = await ctx.seed.user();

  expect(await ctx.service.listNotes({ userID: user.id })).toStrictEqual([]);
});
```

## Cleanup

- Register `onTestFinished` right after you open a resource, such as a server or a temp folder, so a
  later throw still closes it. Only a
  [listener that reads a free port](./references/cleanup.md#ordered-cleanup) needs none.
- Reset state that outlives a test, such as a cache or a changed process setting, as
  [The test preload](./references/cleanup.md#the-test-preload) says. Change an environment variable
  only with `updateEnv` from `@zgeoff/testing`.
- Give each test its own temp folder, and keep its rows apart with the repo's
  [test-database helper](./references/database.md).

## Test data

- Keep plain inputs inline: write the literal again in the next test, never a shared fixture or a
  named constant.
- For a type that crosses a module boundary, such as an SDK result, write a tested `buildMock<Type>`
  [factory](./references/factories.md) in `src/test-utils/`.

## Stored state

Seed and read database rows and files through the module that creates them, even in tests of a
module that only changes them, such as `approve-invoice.ts` beside `create-invoice.ts`. Write them
directly only where [Seeding](./references/seeding.md) allows.

- Outside the creating module's tests, read through its read function, and get a file's path from
  its path function. When none exists, add one, with a test.
- Seed only the state the test starts in, with one seed per value of the module's state type, such
  as `ctx.seed.archivedNote()`. Make the call under test and each clock move in the test body.

## Assertions

- Assert the full result with `toStrictEqual`, never `toEqual`, with an asymmetric matcher for a
  field the test doesn't decide, such as an ID.
- Assert less than the full result only for:
  - an error, as [Errors](#errors) says;
  - a raw row in the creating module's own test, with `toMatchObject`;
  - a parsed log line or workflow file, with `toMatchObject` on the fields you check: the rest
    changes on every run, or belongs to another test;
  - the read-back state, with one `toBe` on the changed field.
- Assert the parts of one result in one `expect`, such as a command's exit code, stdout and stderr.
- Test a type with `expectTypeOf` from `bun:test`, such as
  `expectTypeOf<Draft>().not.toExtend<Order>()`, and run the type check, because the test run
  doesn't check types.
- Use a [jest-extended matcher](./references/matchers.md) over a hand-written check: it prints the
  received value.

## Errors

- Assert only as much of the error as callers rely on: `toThrow()`,
  `toThrowWithMessage(Error, /…/)`, or `toMatchObject({ code })`.
- Test each error that the unit throws or returns on purpose. For a throw that can't happen in
  production, delete the branch, or write `invariant()` from `tiny-invariant`.

## Narrowing

- Never branch in a test body, beyond the cases
  [Property tests](./references/system-tests.md#property-tests) allows. Give each path its own test.
- Assert on `value?.field` when the value may be missing. With a matcher that passes on `undefined`,
  call `invariant(value)` first, as [Matchers](./references/matchers.md#a-value-that-may-be-missing)
  says.

## Time and waiting

- Control time in the most explicit form the code allows:
  1. an argument: `expireSessions(store, { now })`;
  2. an injected clock: `ctx.clock.advance(30_000)`;
  3. fake timers, to move time forward in code the repo doesn't own, restored in `onTestFinished`.
- When you can't pass in a time the code records, assert a range around `Date.now()`, such as
  `toBeWithin`.
- Wait on a condition with `waitFor` from `@zgeoff/testing`. Never sleep to wait for one. A delay
  that is part of the scenario follows
  [Delays in a scenario](./references/system-tests.md#delays-in-a-scenario). When the code has
  nothing to wait on, add a signal, such as an event.

## Boundaries

- Answer a remote service's requests with its [shared fake](./references/http.md#shared-fakes). When
  it has none, write [MSW handlers](./references/http.md).
- Run database code against a [real database](./references/database.md).
- Never stub `fetch`, an HTTP client, or a service from the repo that the unit calls. Stub only an
  SDK client's single `send` method, as [Boundaries](./references/boundaries.md) says, or the vendor
  client behind your wrapper of a queue, a pub/sub or a job service, as
  [HTTP mocking](./references/http.md) says. Use MSW for any other SDK client.
- Reach a failure branch with a real failure, as
  [Failure branches](./references/boundaries.md#failure-branches) shows.
- Never call `mock.module` in a test file. It leaks into every later file in the worker.

## Speed

- Keep each test of `bun run test` under 5 s on CI. Fix a slower one from
  [Causes and fixes](./references/slow-tests.md#causes-and-fixes). When no fix makes it fast enough,
  split it or rewrite it, as
  [A test over its limit](./references/slow-tests.md#a-test-over-its-limit) says.
