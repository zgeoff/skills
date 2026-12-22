# Slow tests and where each test runs

Keep each test that `bun run test` runs under 5 s on CI. Keep each test that another command runs
under that command's timeout in [Where each test runs](#where-each-test-runs). You pay for a slow
test again in every later run. Never raise the timeout or add a sleep to hide that cost. The oxlint
rules in `@zgeoff/oxlint-config` enforce this: `zgeoff/max-test-timeout` refuses a timeout above the
one for the file's command, and `zgeoff/no-test-sleep` refuses a fixed sleep outside the
[scenario delays](./system-tests.md#delays-in-a-scenario) of an end-to-end test.

When a test is slow, find its cause in [Causes and fixes](#causes-and-fixes) and make that fix. When
no fix there brings it under its command's timeout, split it or rewrite it, as
[A test over its limit](#a-test-over-its-limit) says. Never move a test to another command only
because it is slow.

- [Causes and fixes](#causes-and-fixes)
- [Tests that need a real system](#tests-that-need-a-real-system)
- [Per-run templates](#per-run-templates)
- [Where each test runs](#where-each-test-runs)
- [The tests for a change](#the-tests-for-a-change)
- [A test over its limit](#a-test-over-its-limit)
- [Huge inputs](#huge-inputs)
- [The run mode and workers](#the-run-mode-and-workers)

## Causes and fixes

| The test                                                                       | The cause                     | The fix                                                                                                                              |
| ------------------------------------------------------------------------------ | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| starts the app, a server or a CLI to reach the code under test                 | a real process start          | Call the code in the test process.                                                                                                   |
| waits for a deadline, an idle limit or a retry delay that the repo's code sets | a real timer                  | Make the delay an option, and pass a short one.                                                                                      |
| sleeps to let something settle                                                 | no signal to wait on          | Wait on a condition with `waitFor` from `@zgeoff/testing`.                                                                           |
| proves that something does not happen                                          | it waits out a timeout        | Wait for a later event.                                                                                                              |
| migrates a database, builds a bundle or makes certificates or keys             | a fixture built in each test  | Use a [per-run template](#per-run-templates).                                                                                        |
| drives a program the repo starts, such as a VM guest agent or a worker         | a real process start          | Use a [stateful stand-in](./system-tests.md#stateful-stand-ins): a fake of the program that keeps its state and speaks its protocol. |
| runs a linter or checker binary over text the code builds                      | a real process start          | Check the text with a script in `scripts/`.                                                                                          |
| needs a real system that `bun run test` can't host                             | a VM, the kernel or a browser | Put it where [Where each test runs](#where-each-test-runs) says.                                                                     |

Make each fix this way:

- To call the code in the test process, call one of these:
  - its handler;
  - its main function, with a test argv;
  - an in-memory RPC link;
  - an injected transport.

  Start the program under test as a process only in `e2e/`. A script is any file under `scripts/`,
  or a script that a CI step runs. A command-line program that the package ships is the program
  under test, so only `e2e/` starts it. Use `run` from `@zgeoff/testing/process` for a program that
  exits, and `start` for one that keeps running, as
  [End-to-end suites](./system-tests.md#end-to-end-suites) says.

  The test of a script is the exception: it starts its script as a process outside `e2e/`. Keep it
  beside its script, where it runs in `bun run test` under the 5 s timeout. Start the script this
  way:
  - a shell script, with `runBashScript`, as [Running the script](./shell.md#running-the-script)
    says;
  - a TypeScript script that a CI step runs, with Bun's `$`, as
    [Test the step through its script](./workflows.md#test-the-step-through-its-script) says.

- To shorten a timer that the repo's code sets, make the delay an option of the code that sets it,
  pass a short one, and wait on the event the delay causes. For a timer that a library, Bun, Node or
  the kernel sets, follow
  [Native timers and scenario delays](./system-tests.md#native-timers-and-scenario-delays). When
  that test still takes longer than 5 s, split it or rewrite it, as
  [A test over its limit](#a-test-over-its-limit) says.
- When the code has nothing to wait on, add an event, a log marker or a state flag, and wait on
  that.
- When a test waits on code whose clock and services are all stubs, pass `intervalMs: 1` to
  `waitFor`. The code finishes almost at once, and the default interval of 20 ms then makes up most
  of the test's time.
- To prove that something does not happen, wait for an event that comes only after it could have
  happened, such as the reply to a second request sent after the first.
- Look for a stateful stand-in in `src/test-utils/` of the package that owns the program it fakes.
  When the repo has a project-testing skill, look there too. When none exists, write one in
  `src/test-utils/`, as [Stateful stand-ins](./system-tests.md#stateful-stand-ins) describes.
- To check text that a linter or a checker reads, such as a generated shell script, export the
  function that builds the text. Never run the binary in a test. Run it from a script in CI and in
  the pre-push hook:
  - Write the script in `scripts/<ci-job>/` at the repo root, where `<ci-job>` is the CI job that
    runs it. The script calls the function and runs the binary on its output.
  - Add a `ci:<name>` package script that runs it, where `<name>` names the check, such as a made-up
    `ci:check-boot-script`. Add a CI step that runs `bun run --silent ci:<name>`, as
    [Step scripts](../../ci-design/SKILL.md#step-scripts) in the ci-design skill says.
  - Add a lefthook job that runs the same command under `pre-push` in the repo's `lefthook.yml`.
    Give it a name that doesn't start with `chex-`. Each
    [pre-push baseline](https://github.com/zgeoff/tools/blob/2855d0d5/docs/architecture/pre-push-baseline.md#limits-of-the-baseline)
    job has a `chex-` name, and a baseline job replaces the repo's lefthook job of the same name.

- When the repo writes its own lint rules, test each rule's logic in the test process, through
  ESLint's `Linter`. Such a repo may start the real linter in a test, but only for what the process
  can't show: the shipped config, plugin loading, disable comments and `--fix`. Lint every example
  that shares a config in one run, and assert the full map of file to reports, so a failure names
  its example.

Measure a test's time in the log of a CI run. `bun run test` runs `bun test` through rig, and
`bun test` prints each test's time. A host that swaps memory or shares its cores runs the same test
slower.

## Tests that need a real system

When everything a test needs starts in milliseconds and gives each test its own copy, keep the test
in `bun run test`. An in-memory store, a database template copied per test and a stateful stand-in
each pass this check.

Move a test out of `bun run test` only when it needs:

- a real system that `bun run test` can't host, such as a VM, the kernel or root, a browser, a
  container image, the Claude Agent SDK subprocess or a live API;
- the product's own process, to test its start-up, signals or exit codes.

Put such a test in the folder, or give it the file suffix, that
[Where each test runs](#where-each-test-runs) names for what it needs.

## Per-run templates

When a fixture costs more to build than a test costs to run, such as a migrated database, a built
bundle or a set of certificates and keys, build it once per run as a template. Copy it in each test
that writes to it. Read it in place in each test that only reads it.

- Build it in the first worker that needs it. Take a lock first: create a lock file with
  `open(path, 'wx')` from `node:fs/promises`, which fails when the file exists. Write the prefix
  from [Leftovers of a killed run](./cleanup.md#leftovers-of-a-killed-run) into the lock file, so a
  sweep can tell whether its builder still runs. Build into a temporary name. Rename it into place
  when it is done.
- When the build throws, remove the lock file before you rethrow, so the next run can build the
  template.
- In each other worker, wait with `waitFor` from `@zgeoff/testing` until the template appears. When
  something kills the builder, the waiting tests fail at their timeout. The sweep at the start of
  the next run then removes the lock file.
- Never keep it in a module-level variable. Each worker would build it again, and the workers race
  on one output folder.
- Put a hash of its inputs, such as the migration files, in its name. Then the run builds a new
  template when an input changes, and reuses the last one otherwise.
- Keep it in a git-ignored folder inside the repo, such as `node_modules/.cache/`, never in `/tmp`.
  When `/tmp` is tmpfs, it holds every file in RAM.
- Sweep what earlier runs left: temp folders, database clones, lock files and old templates. Run the
  sweep from the `test` script in `package.json`, before `rig unit`, such as
  `bun scripts/<sweep>.ts && rig unit`. rig runs no setup step of the repo's before the unit run,
  and `rig init` keeps an existing `test` script.
  [Leftovers of a killed run](./cleanup.md#leftovers-of-a-killed-run) describes the sweep. Hash the
  inputs in the sweep the same way the build does, and never remove the template for that hash. A
  run that is still going may be copying it.

For each engine's template, see the Postgres isolation and SQLite isolation sections of
[Database testing](./database.md).

## Where each test runs

Find the row for what the test needs. Put the test where the row says, and run it with the row's
command and the test's path. A test that runs past the row's timeout fails. Put a file with a suffix
beside the module it tests, or in `e2e/` when it drives the program from outside. The rig command
column names the `rig` command that each `bun run` script calls.

| rig command | Put it in                                                                  | Timeout | The test needs                                                                      | Run it with              |
| ----------- | -------------------------------------------------------------------------- | ------- | ----------------------------------------------------------------------------------- | ------------------------ |
| unit        | every other test file, such as `<name>.test.ts` beside the module it tests | 5 s     | no real system: code in the test process, a per-run template or a stateful stand-in | `bun run test`           |
| e2e         | `e2e/` in the package that builds the program                              | 15 s    | the program, run as a process and driven from outside                               | `bun run test:e2e`       |
| browser     | `<name>.browser.test.ts`                                                   | 10 s    | a real browser                                                                      | `bun run test:browser`   |
| docker      | `<name>.docker.test.ts`                                                    | 15 s    | a container engine                                                                  | `bun run test:docker`    |
| host        | `<name>.host.test.ts`                                                      | 15 s    | the host kernel, root or the network stack                                          | `bun run test:host`      |
| agent-sdk   | `<name>.agent-sdk.test.ts`                                                 | 5 s     | the Claude Agent SDK subprocess, against a scripted model                           | `bun run test:agent-sdk` |
| model-api   | `<name>.model-api.test.ts`                                                 | 120 s   | a live model API                                                                    | `bun run test:model-api` |

<!-- Tests in zgeoff/tools parse the first three columns of this table: keep their shape. -->

[`@zgeoff/rig`](https://github.com/zgeoff/tools/tree/main/packages/rig) runs each command.
`rig init` writes the `test:<name>` scripts into `package.json`, and `bun run test` runs `rig unit`,
which leaves out every file that another command runs. Outside CI, pass each command the test files
you're working on. The pre-push hook runs only the `bun run test` files that a branch's changes
reach, and leaves every other command to CI, as the
[pre-push baseline](https://github.com/zgeoff/tools/blob/2855d0d5/docs/architecture/pre-push-baseline.md#the-related-tests)
describes. For the CI job that runs each command, see the ci-design skill.

- rig runs a file with a suffix only under that suffix's command, wherever the file sits, `e2e/`
  included. In a made-up repo, `bun run test:kvm` runs `e2e/boot.kvm.test.ts`, and
  `bun run test:e2e` skips it.
- In an `.agent-sdk` test, never call the live API. Start a scripted model: a local server that
  answers the model API with the replies the test queues. Point the SDK at it with
  `ANTHROPIC_BASE_URL` in the SDK's `env` option. `@zgeoff/testing` has no scripted model. Look for
  one in `src/test-utils/` and in the repo's project-testing skill. When none exists, write one in
  `src/test-utils/` of the package whose tests use it, with its own test beside it.
- Run `bun run test:model-api` as a `daily` slow test in `main.yml`. On the branch of a pull request
  that bumps the Agent SDK, run `gh workflow run main.yml --ref <branch> -f tests=<job>`, with the
  job's name: a dispatch with no `tests` skips `daily` tests. Never run it on every pull request.
  Set up the job as the [ci-design](../../ci-design/SKILL.md) skill describes.
- Give each test that calls a live model the `.model-api` suffix, wherever it lives.
- Give a test that calls another live API a suffix and a command named for that API, such as a
  made-up `.payments` that `bun run test:payments` runs.
- Name one real system in a suffix, never a speed. When a suffix names the system the test needs,
  such as a made-up `.kvm` for a test that boots a VM, give the test that suffix in place of the
  generic `.host`.
- Add a suffix of the repo's own only for a real system from the list in
  [Tests that need a real system](#tests-that-need-a-real-system). rig calls each command a lane. In
  a repo with no `rig.config.ts`, run `rig init` first, which writes a starter config. Declare the
  lane under `lanes` in `rig.config.ts`, keyed by the command's name without `test:`, such as `kvm`.
  Give it its `suffix` and its timeout in `limit`, such as `'15s'`, as the
  [rig README](https://github.com/zgeoff/tools/tree/main/packages/rig#configuration) shows. The
  repo's lint rules read each timeout from `rig.config.ts`. Then run `rig init`, which adds the
  `test:<name>` script. List the suffix, its command and its timeout in the Facts table of the
  repo's project-testing skill. Put the measured test times in the pull request that adds the
  suffix.
- Put the code that starts the real system, such as the code that starts a VM, in a helper with its
  own test beside it. Keep the helper in `src/test-utils/` of the package that owns what it starts,
  as [Where a test lives](../SKILL.md#where-a-test-lives) says.

For a Rust crate, run these tests through cargo-nextest, as
[Rust tests that need a real system](./system-tests.md#rust-tests-that-need-a-real-system)
describes.

When you add a lane, measure its tests on CI and set the lane's limit about a quarter above the
slowest.

## The tests for a change

Run only what your change reaches, because an agent's host may be a small sandbox, where a run over
a folder, a lane or the whole suite is slow and can time out tests the change didn't break. Leave
those runs to CI.

- When the repo's pre-push hook runs its related-tests command, such as `bun run test:related`,
  leave that run to the hook. When the script runs `rig related` with no paths, rig compares your
  branch with its merge base on `origin/main`, takes committed, staged, unstaged and untracked
  files, and runs up to 50 unit test files they reach. When `origin/main` is missing, rig exits 2
  and prints the fetch command to run.
- To rerun the test files you're working on, name each one: `bun run test <file>` for a unit test,
  or the lane's script for a lane file, such as `bun run test:browser <file>`. `rig unit` and each
  lane command select only the files git tracks, so `git add` a new test file first.
- Expect a related run to take seconds to a minute or two. When one runs longer, stop it and report
  it as friction.

Outside CI, rig exits 2 on `rig unit` or a lane command unless it names at least one test file and
every path names a test file, and says why. This check never applies to `rig related`. Leave
`RIG_ALLOW_WIDE_RUN=1`, which lifts the refusal, to a person who means a wide run. Never run a bare
`bun test` over a folder: it runs every lane's files there under the unit tests' settings, and the
other lanes' files fail.

## A test over its limit

When a test is slow and [Causes and fixes](#causes-and-fixes) has a fix for it, make the fix in the
pull request where you find the test slow, even when your change doesn't touch its file. When the
fix belongs in another repo, such as a library option for a delay, make that fix first.

When a test still can't finish within the timeout of its command, rewrite it, or split it into tests
that each finish within that timeout. Never move it to another command, and never add a lane to hold
it. Each lane holds the tests that need one real system, and its limit applies to every test in it.
When the test is slow because it builds a huge input, follow [Huge inputs](#huge-inputs) in place of
this paragraph.

Never decide to raise a lane's limit yourself: the decision is the owner's. Ask for a raise only
when the lane's real system gets slower, such as a VM image that now takes 18 s to boot on CI. When
you think a lane needs a higher limit:

1. Stop, and ask the owner to decide, with the measured CI times of the lane's slowest tests. Leave
   the task blocked until the owner answers, because a blocked task costs less than a limit raised
   without the owner.
2. When the owner approves, set `limit` in `rig.config.ts` about a quarter above the slowest time.

The `zgeoff/max-test-timeout` rule refuses a test timeout above its command's, and the
`lint-overrides` check of [`@zgeoff/chex`](https://github.com/zgeoff/tools/tree/main/packages/chex)
refuses an oxlint config that turns that rule off or down to a warning.

## Huge inputs

Count an input as huge when the smallest one that reaches the branch holds more than 100,000 items,
or takes more than 10 MB of memory to build. Test data for any other branch stays far below both. A
test that builds a huge input pays for it in every run, and the workers of `bun run test` share one
memory budget with every other test.

- When the repo's own code sets the limit that the input must pass, make the limit an option, and
  test the branch with a small limit. The branch then needs no huge input, so the rest of this
  section doesn't apply to it.
- When the runtime or a library sets the limit, write no test for that branch. Beside the code,
  write a comment that names the input that breaks the obvious alternative, as the code-style skill
  allows for a runtime quirk. Here the comment holds what code-style would put in a test name.
- When you find a test case that builds a huge input, cut that case alone, with each helper that
  only it used, and add that comment when the code has none. Keep every other case in the file. You
  may cut this case, though it checks behaviour, because the comment keeps its reason and every run
  pays for its input.

## The run mode and workers

- `bun run test` runs `rig unit`, which runs the files in random order, with no isolation between
  them. To set the worker count, set `TEST_WORKERS`. Otherwise rig picks it from the host's cores
  and memory.
- When a script calls `bun test` without rig, pass `--randomize`. Pass `--no-isolate` with every
  `--parallel=<N>`. `--parallel` implies `--isolate`, which runs each test file in a fresh global
  object. With isolation on, the suite runs slower, and a leak between files never fails a test.
  With isolation off, the resets in the [test preload](./cleanup.md#the-test-preload) and
  `--randomize` make that leak fail a test.
- Never pass a bare `--parallel`, which starts one worker per core and takes memory the workers
  need.
- Name a resource that each worker keeps across its files, such as a database cloned from the
  per-run template, after the worker's process ID. In the helper that hands it out, open it when it
  exists and create it when it doesn't. Never drop it in `afterAll`, because that hook can run after
  every file. The cleanup at the start of the next run, in [Per-run templates](#per-run-templates),
  removes it.
