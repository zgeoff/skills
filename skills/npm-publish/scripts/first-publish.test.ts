import { expect, onTestFinished, test } from 'bun:test';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { $ } from 'bun';

async function setupTest() {
  const directory = await mkdtemp(join(tmpdir(), 'first-publish-'));

  onTestFinished(() => rm(directory, { recursive: true, force: true }));

  const scriptPath = fileURLToPath(new URL('first-publish.sh', import.meta.url));
  const planPath = join(directory, 'plan.json');

  // stdin is a pipe, never a terminal, so the publisher's run stops before it logs in.
  const run = async (...args: readonly string[]) => {
    const result = await $`bash ${scriptPath} ${args} < /dev/null`
      .cwd(directory)
      .env({ ...process.env, NPM_FIRST_PUBLISH_PLAN: planPath })
      .nothrow()
      .quiet();

    return { exitCode: result.exitCode, stderr: result.stderr.toString().trim() };
  };

  return { directory, planPath, run, scriptPath };
}

test('it stops the publisher when no check saved a plan', async () => {
  const ctx = await setupTest();

  expect(await ctx.run()).toStrictEqual({
    exitCode: 1,
    stderr: '✗ no plan to publish. Ask the agent to run the check first',
  });
});

test('it stops the publisher outside a terminal, before it logs in', async () => {
  const ctx = await setupTest();
  await writeFile(
    ctx.planPath,
    JSON.stringify({
      repo: ctx.directory,
      slug: 'acme/kettle',
      ref: 'abc1234',
      workflow: 'release.yml',
      trust: false,
      packages: [{ dir: 'packages/kettle', name: '@acme/kettle', version: '0.0.1' }],
    }),
  );

  expect(await ctx.run()).toStrictEqual({
    exitCode: 1,
    stderr: '✗ run this in a terminal: npm needs one for login and 2FA',
  });
});

test('it asks for a package folder when check names none', async () => {
  const ctx = await setupTest();

  expect(await ctx.run('check', 'release.yml')).toStrictEqual({
    exitCode: 1,
    stderr: '✗ name at least one package folder, such as packages/core',
  });
});

test('it rejects a flag it does not know', async () => {
  const ctx = await setupTest();

  expect(await ctx.run('trust', 'packages/kettle', '--force')).toStrictEqual({
    exitCode: 1,
    stderr: '✗ unknown flag: --force',
  });
});

const usage =
  '✗ usage: first-publish.sh [check <pkg-dir>... [workflow-file] [--trust] [--env <name>] | trust <pkg-dir>... [workflow-file] [--env <name>] [--replace]]';

test('it prints the usage with --env and --replace for an unknown command', async () => {
  const ctx = await setupTest();

  expect(await ctx.run('publish')).toStrictEqual({ exitCode: 1, stderr: usage });
});

test('it stops when --env has no value', async () => {
  const ctx = await setupTest();

  expect(await ctx.run('trust', 'packages/kettle', '--env')).toStrictEqual({
    exitCode: 1,
    stderr: '✗ --env needs an environment name, such as --env release',
  });
  expect(await ctx.run('trust', 'packages/kettle', '--env', '--replace')).toStrictEqual({
    exitCode: 1,
    stderr: '✗ --env needs an environment name, such as --env release',
  });
  expect(await ctx.run('trust', 'packages/kettle', '--env=')).toStrictEqual({
    exitCode: 1,
    stderr: '✗ --env needs an environment name, such as --env release',
  });
});

test('it refuses --replace on check', async () => {
  const ctx = await setupTest();

  expect(await ctx.run('check', 'packages/kettle', '--replace')).toStrictEqual({
    exitCode: 1,
    stderr: '✗ --replace works only with trust',
  });
});

// A fake npm and npx on PATH record each call and answer `trust list --json` from a canned file.
async function setupTrust(options: { readonly list: string; readonly failOn?: string }) {
  const ctx = await setupTest();
  const bin = join(ctx.directory, 'bin');
  const callsPath = join(ctx.directory, 'calls.log');
  await mkdir(bin);
  await writeFile(join(ctx.directory, 'list.out'), options.list);
  await writeFile(
    join(bin, 'npm'),
    '#!/usr/bin/env bash\n[[ $1 == whoami ]] && echo acme\nexit 0\n',
    { mode: 0o755 },
  );
  await writeFile(
    join(bin, 'npx'),
    `#!/usr/bin/env bash
# npx -y npm@... trust <sub> <pkg> ...
shift 2
printf '%s\\n' "$*" >> "$CALLS"
case $2 in
  list) cat "$LIST" ;;
  *) [[ $2 == "$FAIL_ON" ]] && [[ $3 == "$FAIL_PKG" ]] && exit 1 ;;
esac
exit 0
`,
    { mode: 0o755 },
  );
  for (const name of ['kettle', 'teapot']) {
    await mkdir(join(ctx.directory, 'packages', name), { recursive: true });
    await writeFile(
      join(ctx.directory, 'packages', name, 'package.json'),
      JSON.stringify({ name: `@acme/${name}`, version: '1.0.0' }),
    );
  }
  await $`git init -q && git remote add origin https://github.com/acme/kettle.git`.cwd(
    ctx.directory,
  );

  const runTrust = async (...args: readonly string[]) => {
    const result = await $`bash ${ctx.scriptPath} trust ${args} < /dev/null`
      .cwd(ctx.directory)
      .env({
        ...process.env,
        PATH: `${bin}:${process.env.PATH}`,
        CALLS: callsPath,
        LIST: join(ctx.directory, 'list.out'),
        FAIL_ON: options.failOn ?? '',
        FAIL_PKG: '@acme/kettle',
        NPM_FIRST_PUBLISH_PLAN: ctx.planPath,
      })
      .nothrow()
      .quiet();
    const calls = await Bun.file(callsPath)
      .text()
      .catch(() => '');

    return {
      exitCode: result.exitCode,
      stdout: result.stdout.toString(),
      stderr: result.stderr.toString().trim(),
      calls: calls.split('\n').filter(Boolean),
    };
  };

  return { runTrust };
}

// npm prints one pretty-printed object per publisher, with a blank line between them.
const oldPublisher = JSON.stringify(
  { id: 'id-old', type: 'github', file: 'release.yml', repository: 'acme/kettle' },
  null,
  2,
);

test('it adds the publisher with the environment when none exists', async () => {
  const ctx = await setupTrust({ list: '' });

  const result = await ctx.runTrust('packages/kettle', 'main.yml', '--env', 'release');

  expect(result.exitCode).toBe(0);
  expect(result.stdout).toContain('acme/kettle → main.yml (environment release)');
  expect(result.calls).toStrictEqual([
    'trust list @acme/kettle --json',
    'trust github @acme/kettle --repo acme/kettle --file main.yml --env release --allow-publish --yes',
  ]);
});

test('it refuses to touch a different publisher without --replace', async () => {
  const ctx = await setupTrust({ list: `${oldPublisher}\n` });

  const result = await ctx.runTrust('packages/kettle', 'main.yml', '--env', 'release');

  expect(result.exitCode).toBe(1);
  expect(result.stderr).toContain('@acme/kettle already trusts acme/kettle → release.yml');
  expect(result.stderr).toContain('add --replace');
  expect(result.calls).toStrictEqual(['trust list @acme/kettle --json']);
});

test('it revokes the old publisher, then adds the new one, with --replace', async () => {
  const ctx = await setupTrust({ list: `${oldPublisher}\n\n` });

  const result = await ctx.runTrust(
    'packages/kettle',
    'packages/teapot',
    'main.yml',
    '--env=release',
    '--replace',
  );

  expect(result.exitCode).toBe(0);
  expect(result.stdout).toContain('revoking acme/kettle → release.yml from @acme/kettle');
  expect(result.calls).toStrictEqual([
    'trust list @acme/kettle --json',
    'trust revoke @acme/kettle --id=id-old',
    'trust github @acme/kettle --repo acme/kettle --file main.yml --env release --allow-publish --yes',
    'trust list @acme/teapot --json',
    'trust revoke @acme/teapot --id=id-old',
    'trust github @acme/teapot --repo acme/kettle --file main.yml --env release --allow-publish --yes',
  ]);
});

test('it skips a publisher that already matches', async () => {
  const matching = JSON.stringify({
    id: 'id-same',
    type: 'github',
    file: 'main.yml',
    repository: 'acme/kettle',
    environment: 'release',
  });
  const ctx = await setupTrust({ list: `${matching}\n` });

  const result = await ctx.runTrust('packages/kettle', 'main.yml', '--env', 'release', '--replace');

  expect(result.exitCode).toBe(0);
  expect(result.stdout).toContain('@acme/kettle already trusts acme/kettle → main.yml');
  expect(result.calls).toStrictEqual(['trust list @acme/kettle --json']);
});

test('it names the package and the rerun command when the add fails after a revoke', async () => {
  const ctx = await setupTrust({ list: `${oldPublisher}\n`, failOn: 'github' });

  const result = await ctx.runTrust(
    'packages/kettle',
    'packages/teapot',
    'main.yml',
    '--env',
    'release',
    '--replace',
  );

  expect(result.exitCode).toBe(1);
  expect(result.stderr).toContain('@acme/kettle now has no GitHub publisher');
  expect(result.stderr).toContain(
    'npm-first-publish trust packages/kettle main.yml --env release --replace',
  );
  expect(result.calls).toHaveLength(3);
});
