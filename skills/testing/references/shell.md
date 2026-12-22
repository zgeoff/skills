# Shell script testing

Write a `<script>.test.ts` file beside the script, which runs the real script through
`runBashScript` from `@zgeoff/testing/bin`, as [Running the script](#running-the-script) says.
Follow the rules in [SKILL.md](../SKILL.md) for it, as for any other test. Write a stand-in for each
program the script calls and the test can't use, such as `gh` against GitHub.

Never add bats, ShellSpec or a hand-written runner, which is a `test-*.sh` file that runs cases and
counts failures itself. Each one is a second test tool to install, time out and keep in CI. Check
every script with [ShellCheck](#shellcheck).

## Running the script

`runBashScript` gives the script only what the test names, so a script can't reach a real host or
pass because of something on your machine. Add `@zgeoff/testing` to the repo's dev dependencies if
it isn't there. Make the test's folder with `createTempDir` from `@zgeoff/testing/fs`, which removes
it after the test, and pass:

- `script`: the script's path, built with `join(import.meta.dir, '<script>.sh')`;
- `args`: one array element for each argument, with no quoting of your own;
- `tempDirectory`: the test's folder. The script starts there unless you pass `cwd`. Its `HOME` and
  `TMPDIR` are folders inside it;
- `stubDirectory`: a `bin` folder inside the test's folder, which `createStubBin` writes the
  stand-in programs into. It is the script's whole `PATH`;
- `commands`: each real program the script calls, such as `git` or `jq`. Any other program without a
  stand-in fails as `command not found`;
- `env`: every environment variable the script needs. The script sees none of the test process's;
- `stdin`: the text the script reads on standard input, when it reads any.

It returns `{ exitCode, stdout, stderr }`, and never throws when the script fails. Assert all three
in one `expect`.

Run a setup command, such as `git init`, through Bun's `$` without `.nothrow()`. Then the test
throws at the setup step that fails, and the failure never shows up later as a wrong result.

## Programs the script calls

When the script calls a program that the test can't run, write a stand-in for it with
`createStubBin` from `@zgeoff/testing/bin`.

1. Call `createStubBin(stubDirectory, '<program>', { answers })`, with one answer for each call the
   test expects, such as `{ args: ['pr', 'view'], stdout: '{"number":7}\n' }`. An answer matches a
   call whose arguments start with its `args`, and can also set `exitCode` and `stderr`. The first
   unused answer that matches answers each call, and the last one answers again once all are used. A
   call that no answer matches exits 97.
2. Read the calls the script made with the stand-in's `readCalls()`, and assert their `argv`, which
   holds the arguments without the program's name.

When the stand-in must run its own logic, pass `{ script }` in place of `answers`, with the
stand-in's own shell script.

`runBashScript` stands in for `ssh`, `scp`, `sftp`, `rsync` and `tailscale` itself when the test
doesn't, and its stand-in exits 97. `runBashScript` refuses any of them in `commands`, because
OpenSSH reads your own config whatever `HOME` holds.

When the script waits, such as between polls, make it read the wait from an environment variable,
with the real wait as the default. In the test, set the variable to `0`, so the test never waits in
real time.

## A test of an exit code

A made-up `tag-release.sh` takes a version and exits 2 on one that is not a version.

```ts
import { expect, test } from 'bun:test';
import { join } from 'node:path';
import { runBashScript } from '@zgeoff/testing/bin';
import { createTempDir } from '@zgeoff/testing/fs';

function setupTest() {
  const tempDirectory = createTempDir('tag-release-').path;

  return { tempDirectory, stubDirectory: join(tempDirectory, 'bin') };
}

test('it refuses a version with a space in it', async () => {
  const ctx = setupTest();

  const result = await runBashScript({
    ...ctx,
    script: join(import.meta.dir, 'tag-release.sh'),
    args: ['1.2 beta'],
    commands: [],
    env: {},
  });

  expect(result).toStrictEqual({
    exitCode: 2,
    stdout: '',
    stderr: "tag-release: '1.2 beta' is not a version\n",
  });
});
```

## ShellCheck

Fix each ShellCheck finding in the script. Disable one only when the fix would change what the
script does. Name its code and give the reason on the same line, as in
`# shellcheck disable=SC2053 # the pattern is a glob on purpose`.

When the repo calls `checks.yml` from zgeoff/tools, CI runs ShellCheck and shfmt over every `.sh`
file that git tracks. The `@zgeoff/chex` pre-push hook runs both over the `.sh` files a branch
changes, and skips both when either tool isn't installed, so install `shellcheck` and `shfmt`
locally. To check one script sooner, run `shellcheck <script>`.
