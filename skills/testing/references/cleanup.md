# Cleanup

`onTestFinished` hooks run first-in, first-out, after every `afterEach` hook, the resets in the
[test preload](#the-test-preload) included. An `AsyncDisposableStack` runs its callbacks last-in,
first-out. A test that runs past its timeout still runs its cleanup. No cleanup runs when something
outside stops the run, such as a CI job timeout.

- [The test preload](#the-test-preload)
- [Helpers that register cleanup](#helpers-that-register-cleanup)
- [Ordered cleanup](#ordered-cleanup)
- [Cleanup after the resets](#cleanup-after-the-resets)
- [Concurrent tests](#concurrent-tests)
- [A test that fails only in the full run](#a-test-that-fails-only-in-the-full-run)
- [Leftovers of a killed run](#leftovers-of-a-killed-run)

## The test preload

- Put each reset of shared state in an `afterEach` hook in the test preload, the file that
  `bunfig.toml` lists under `[test] preload`. When you add state to production code that outlives a
  test, such as a cache, add its reset there.
- When a test changes process state that the preload doesn't reset, register `onTestFinished` right
  after the change.
- Start a shared resource, such as the MSW network, in the preload's `beforeAll`, never at import.
- In the preload, call `afterEach(removeEnvOverrides)` from `@zgeoff/testing`, which puts back each
  variable that `updateEnv` changed.

## Helpers that register cleanup

Call a helper that registers `onTestFinished` from inside a test, or from a `setupTest()` that a
test calls. At the top level of a test file, Bun throws
`Cannot call onTestFinished() outside of a test`.

Give each such helper a test that proves its cleanup ran. Call the helper, then register an
`onTestFinished` hook of your own that asserts. Your hook runs second, because it was registered
later:

```ts
test('it removes its checkout when the test finishes', async () => {
  const { dir } = await createTempCheckout();

  onTestFinished(() => {
    expect(existsSync(dir)).toBe(false);
  });
});
```

This proof hook is the one place to assert outside the test body.

Skip the proof when the helper's cleanup only stops work that a passing test always waits for, such
as a build that the test awaits.

## Ordered cleanup

When one resource must close before another, put both on an `AsyncDisposableStack`. Register the
stack's disposal right after you create it.

```ts
async function setupTest() {
  const stack = new AsyncDisposableStack();

  onTestFinished(() => stack.disposeAsync());

  const dir = await mkdtemp(join(tmpdir(), 'ledger-'));

  stack.defer(() => rm(dir, { recursive: true, force: true }));

  const db = new Database(join(dir, 'ledger.db'));

  stack.defer(() => db.close());
  applyLedgerMigrations(db);

  return { dir, db, stack };
}
```

- Never hold the stack, or a resource on it, with `using` or `await using`, which disposes it when
  `setupTest()` returns.
- Never call `move()` on the stack: the registered disposal then closes nothing.
- Start each process that a test starts as the leader of its own process group, with
  `detached: true` in `Bun.spawn`. In cleanup, stop the whole group with
  `process.kill(-pid, 'SIGTERM')`, so a child it forks, such as a server, stops with it.

## Cleanup after the resets

By the time `onTestFinished` runs, the preload's `removeEnvOverrides` has put back each variable
that `updateEnv` changed. When you point `HOME` at a temp folder, remove the folder through a
variable that holds its path:

```ts
const home = await mkdtemp(join(tmpdir(), 'notes-home-'));

updateEnv('HOME', home);
onTestFinished(() => rm(home, { recursive: true, force: true }));
```

Never read `process.env` in cleanup.

## Concurrent tests

Run a test that calls `onTestFinished` serially. Bun refuses `onTestFinished` in a `test.concurrent`
test. Never turn on `test.concurrent`, `--concurrent` or `concurrentTestGlob` for such a test.

## A test that fails only in the full run

When a test passes alone and fails beside others, another test leaves state behind. Rerun with the
flags of the repo's test script and, after a failure under CI's `--randomize`, the printed
`--seed=<seed>`. Halve the set of other test files until one is left, and find the state that file
never restores.

For module state, add its reset to the test preload. For a stored row or a file, give each test its
own copy, as [Database testing](./database.md) describes.

Never reorder the tests. That hides the leak until a later test fails on it.

## Leftovers of a killed run

When something kills a run, its temp folders and database clones stay behind. On a host where `/tmp`
or the database's data sits on tmpfs, each leftover holds RAM.

Start the name of each folder and database clone that a run makes with a prefix, such as
`pid4182-ns4026531836-`. Build it from the PID of the test process that made it and that process's
PID namespace. On Linux, `readlink /proc/self/ns/pid` prints `pid:[<namespace>]`. A sandbox with its
own PID namespace can share the temp folder, and there the same PID belongs to another process.

Then sweep at the start of each run, in the repo's test script before `bun test` starts, so the
sweep runs once per run. Remove each leftover from the sweep's own namespace whose PID no longer
runs, and never touch a leftover from another namespace. When `process.kill(pid, 0)` throws anything
but `ESRCH`, such as `EPERM`, treat the process as still running. In the sweep, remove:

- temp folders, such as a test's `HOME`;
- the database clones that the test-database helper makes, as
  [Postgres isolation](./database.md#postgres-isolation) describes;
- a template's lock file whose builder no longer runs, read from the prefix written inside the file;
- templates whose hash no longer matches their inputs, as
  [Per-run templates](./slow-tests.md#per-run-templates) describes.

Never remove the template for the current hash, or anything a run that is still going uses. Test the
sweep on what it must keep, such as `it never removes the files of a run that is still going`.
