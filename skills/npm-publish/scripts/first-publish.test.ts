import { expect, test } from 'bun:test';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStubBin } from '@zgeoff/testing/bin';
import { createTempDir, writeTreeFiles } from '@zgeoff/testing/fs';
import { $ } from 'bun';

async function setupTest() {
  const directory = createTempDir('first-publish').path;
  const binDirectory = join(directory, 'bin');
  const scriptPath = fileURLToPath(new URL('first-publish.sh', import.meta.url));
  const planPath = join(directory, 'plan.json');

  await $`git init -q`.cwd(directory);
  await $`git remote add origin https://github.com/acme/kettle.git`.cwd(directory);
  await $`git -c user.name=tester -c user.email=tester@example.com -c commit.gpgsign=false commit -q --allow-empty -m init`.cwd(
    directory,
  );

  // stdin is a pipe or a file, never a terminal, so the publisher's run stops before it logs in.
  const runWithInput = async (input: string, ...args: readonly string[]) => {
    const result = await $`bash ${scriptPath} ${args} < ${new Response(input)}`
      .cwd(directory)
      .env({
        ...process.env,
        PATH: `${binDirectory}:${process.env.PATH}`,
        NPM_FIRST_PUBLISH_PLAN: planPath,
      })
      .nothrow()
      .quiet();

    return {
      exitCode: result.exitCode,
      stdout: result.stdout.toString(),
      stderr: result.stderr.toString().trim(),
    };
  };

  const run = async (...args: readonly string[]) => {
    const { exitCode, stderr } = await runWithInput('', ...args);

    return { exitCode, stderr };
  };

  // script gives the publisher a pseudo-terminal for stdin, so its run gets past the terminal check.
  const runInTerminal = async (input: string) => {
    const result = await $`script -qec ${`bash '${scriptPath}'`} /dev/null < ${new Response(input)}`
      .cwd(directory)
      .env({
        ...process.env,
        PATH: `${binDirectory}:${process.env.PATH}`,
        NPM_FIRST_PUBLISH_PLAN: planPath,
      })
      .nothrow()
      .quiet();

    return { exitCode: result.exitCode, stdout: result.stdout.toString() };
  };

  const trustCommand = ['-y', 'npm@>=11.15.0', 'trust'];

  return { binDirectory, directory, planPath, run, runInTerminal, runWithInput, trustCommand };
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

test('it prints the usage with --env and --replace for an unknown command', async () => {
  const ctx = await setupTest();

  expect(await ctx.run('publish')).toStrictEqual({
    exitCode: 1,
    stderr:
      '✗ usage: first-publish.sh [check <pkg-dir>... [workflow-file] [--trust] [--env <name>] | trust <pkg-dir>... [workflow-file] [--env <name>] [--replace]]',
  });
});

test.each([
  { title: '--env is the last argument', args: ['trust', 'packages/kettle', '--env'] },
  {
    title: '--env is followed by a flag',
    args: ['trust', 'packages/kettle', '--env', '--replace'],
  },
  { title: '--env= is empty', args: ['trust', 'packages/kettle', '--env='] },
])('it stops when $title', async ({ args }) => {
  const ctx = await setupTest();

  expect(await ctx.run(...args)).toStrictEqual({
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

test('it refuses --env on check without --trust', async () => {
  const ctx = await setupTest();

  expect(await ctx.run('check', 'packages/kettle', '--env', 'release')).toStrictEqual({
    exitCode: 1,
    stderr: '✗ --env works on check only with --trust',
  });
});

test.each([
  {
    title: 'the environment with --env',
    args: ['--trust', '--env', 'release'],
    env: 'release',
    trust: true,
  },
  { title: 'null without --env', args: [], env: null, trust: false },
])('it saves $title in the plan', async ({ args, env, trust }) => {
  const ctx = await setupTest();
  await writeTreeFiles(ctx.directory, {
    'packages/kettle/package.json': JSON.stringify({
      name: 'kettle',
      version: '1.0.0',
      repository: { url: 'git+https://github.com/acme/kettle.git' },
    }),
    '.github/workflows/main.yml': 'permissions:\n  id-token: write\n',
  });
  createStubBin(ctx.binDirectory, 'bun', {
    script: `#!/usr/bin/env bash
if [[ $1 == pm ]]; then
  mkdir -p "$4.src" && echo hi > "$4.src/index.js"
  tar czf "$4/kettle-1.0.0.tgz" -C "$4.src" index.js
fi
`,
  });
  createStubBin(ctx.binDirectory, 'npm', {
    answers: [
      { args: ['view'], exitCode: 1 },
      { args: ['publish'], exitCode: 0 },
    ],
  });

  const result = await ctx.run('check', 'packages/kettle', ...args);

  expect({ exitCode: result.exitCode, plan: await Bun.file(ctx.planPath).json() }).toStrictEqual({
    exitCode: 0,
    plan: {
      repo: ctx.directory,
      slug: 'acme/kettle',
      ref: expect.any(String),
      workflow: 'main.yml',
      env,
      trust,
      packages: [{ dir: 'packages/kettle', name: 'kettle', version: '1.0.0' }],
    },
  });
});

test('it adds the publisher with the environment saved in the plan', async () => {
  const ctx = await setupTest();
  const head = (await $`git rev-parse --short HEAD`.cwd(ctx.directory).text()).trim();
  await writeTreeFiles(ctx.directory, {
    'packages/kettle/package.json': JSON.stringify({
      name: 'kettle',
      version: '1.0.0',
      repository: { url: 'git+https://github.com/acme/kettle.git' },
    }),
    '.github/workflows/main.yml': 'permissions:\n  id-token: write\n',
  });
  await writeFile(
    ctx.planPath,
    JSON.stringify({
      repo: ctx.directory,
      slug: 'acme/kettle',
      ref: head,
      workflow: 'main.yml',
      env: 'release',
      trust: true,
      packages: [{ dir: 'packages/kettle', name: 'kettle', version: '1.0.0' }],
    }),
  );
  createStubBin(ctx.binDirectory, 'bun', {
    script: `#!/usr/bin/env bash
if [[ $1 == pm ]]; then
  mkdir -p "$4.src" && echo hi > "$4.src/index.js"
  tar czf "$4/kettle-1.0.0.tgz" -C "$4.src" index.js
fi
`,
  });
  createStubBin(ctx.binDirectory, 'npm', {
    answers: [
      { args: ['whoami'], stdout: 'acme\n' },
      { args: ['view'], exitCode: 1 },
      { args: ['publish'], exitCode: 0 },
    ],
  });
  const npx = createStubBin(ctx.binDirectory, 'npx', {
    answers: [{ args: [...ctx.trustCommand, 'github'] }],
  });

  const result = await ctx.runInTerminal('y\n');

  expect({
    exitCode: result.exitCode,
    step: result.stdout.includes('trusted publishing for main.yml (environment release)'),
    argv: npx.readCalls().map((call) => call.argv.slice(2).join(' ')),
  }).toStrictEqual({
    exitCode: 0,
    step: true,
    argv: [
      'trust github kettle --repo acme/kettle --file main.yml --env release --allow-publish --yes',
    ],
  });
});

test('it adds the publisher with the environment when none exists', async () => {
  const ctx = await setupTest();
  await writeTreeFiles(ctx.directory, {
    'packages/kettle/package.json': JSON.stringify({ name: '@acme/kettle', version: '1.0.0' }),
  });
  createStubBin(ctx.binDirectory, 'npm', { answers: [{ args: ['whoami'], stdout: 'acme\n' }] });
  const npx = createStubBin(ctx.binDirectory, 'npx', {
    answers: [
      { args: [...ctx.trustCommand, 'list'], stdout: '' },
      { args: [...ctx.trustCommand, 'github'] },
    ],
  });

  const result = await ctx.runWithInput(
    '',
    'trust',
    'packages/kettle',
    'main.yml',
    '--env',
    'release',
  );

  expect({
    exitCode: result.exitCode,
    step: result.stdout.includes('acme/kettle → main.yml (environment release)'),
    argv: npx.readCalls().map((call) => call.argv.slice(2).join(' ')),
  }).toStrictEqual({
    exitCode: 0,
    step: true,
    argv: [
      'trust list @acme/kettle --json',
      'trust github @acme/kettle --repo acme/kettle --file main.yml --env release --allow-publish --yes',
    ],
  });
});

test('it refuses to touch a different publisher without --replace', async () => {
  const ctx = await setupTest();
  await writeTreeFiles(ctx.directory, {
    'packages/kettle/package.json': JSON.stringify({ name: '@acme/kettle', version: '1.0.0' }),
  });
  createStubBin(ctx.binDirectory, 'npm', { answers: [{ args: ['whoami'], stdout: 'acme\n' }] });
  const npx = createStubBin(ctx.binDirectory, 'npx', {
    answers: [
      {
        args: [...ctx.trustCommand, 'list'],
        stdout: JSON.stringify(
          {
            id: 'id-old',
            type: 'github',
            file: 'release.yml',
            repository: 'acme/kettle',
            permissions: ['createPackage'],
          },
          null,
          2,
        ),
      },
    ],
  });

  const result = await ctx.runWithInput(
    '',
    'trust',
    'packages/kettle',
    'main.yml',
    '--env',
    'release',
  );

  expect({
    exitCode: result.exitCode,
    stderr: result.stderr,
    argv: npx.readCalls().map((call) => call.argv.slice(2).join(' ')),
  }).toStrictEqual({
    exitCode: 1,
    stderr:
      '✗ @acme/kettle already trusts acme/kettle → release.yml. To move it to acme/kettle → main.yml (environment release), add --replace: npm-first-publish trust packages/kettle main.yml --env release --replace',
    argv: ['trust list @acme/kettle --json'],
  });
});

test('it revokes the old publisher, then adds the new one, with --replace', async () => {
  const ctx = await setupTest();
  await writeTreeFiles(ctx.directory, {
    'packages/kettle/package.json': JSON.stringify({ name: '@acme/kettle', version: '1.0.0' }),
    'packages/teapot/package.json': JSON.stringify({ name: '@acme/teapot', version: '1.0.0' }),
  });
  createStubBin(ctx.binDirectory, 'npm', { answers: [{ args: ['whoami'], stdout: 'acme\n' }] });
  const oldPublisher = JSON.stringify(
    {
      id: 'id-old',
      type: 'github',
      file: 'release.yml',
      repository: 'acme/kettle',
      permissions: ['createPackage'],
    },
    null,
    2,
  );
  const npx = createStubBin(ctx.binDirectory, 'npx', {
    answers: [
      { args: [...ctx.trustCommand, 'list'], stdout: `${oldPublisher}\n\n` },
      { args: [...ctx.trustCommand, 'revoke'] },
      { args: [...ctx.trustCommand, 'github'] },
    ],
  });

  const result = await ctx.runWithInput(
    '',
    'trust',
    'packages/kettle',
    'packages/teapot',
    'main.yml',
    '--env=release',
    '--replace',
  );

  expect({
    exitCode: result.exitCode,
    revoking: result.stdout.includes('revoking acme/kettle → release.yml from @acme/kettle'),
    argv: npx.readCalls().map((call) => call.argv.slice(2).join(' ')),
  }).toStrictEqual({
    exitCode: 0,
    revoking: true,
    argv: [
      'trust list @acme/kettle --json',
      'trust revoke @acme/kettle --id=id-old',
      'trust github @acme/kettle --repo acme/kettle --file main.yml --env release --allow-publish --yes',
      'trust list @acme/teapot --json',
      'trust revoke @acme/teapot --id=id-old',
      'trust github @acme/teapot --repo acme/kettle --file main.yml --env release --allow-publish --yes',
    ],
  });
});

test('it adds a matching publisher again, with --replace, because an expired one still matches', async () => {
  const ctx = await setupTest();
  await writeTreeFiles(ctx.directory, {
    'packages/kettle/package.json': JSON.stringify({ name: '@acme/kettle', version: '1.0.0' }),
  });
  createStubBin(ctx.binDirectory, 'npm', { answers: [{ args: ['whoami'], stdout: 'acme\n' }] });
  const npx = createStubBin(ctx.binDirectory, 'npx', {
    answers: [
      {
        args: [...ctx.trustCommand, 'list'],
        stdout: JSON.stringify({
          id: 'id-same',
          type: 'github',
          file: 'main.yml',
          repository: 'acme/kettle',
          environment: 'release',
          permissions: ['createPackage', 'createStagedPackage'],
        }),
      },
      { args: [...ctx.trustCommand, 'revoke'] },
      { args: [...ctx.trustCommand, 'github'] },
    ],
  });

  const result = await ctx.runWithInput(
    '',
    'trust',
    'packages/kettle',
    'main.yml',
    '--env',
    'release',
    '--replace',
  );

  expect({
    exitCode: result.exitCode,

    argv: npx.readCalls().map((call) => call.argv.slice(2).join(' ')),
  }).toStrictEqual({
    exitCode: 0,
    argv: [
      'trust list @acme/kettle --json',
      'trust revoke @acme/kettle --id=id-same',
      'trust github @acme/kettle --repo acme/kettle --file main.yml --env release --allow-publish --yes',
    ],
  });
});

test('it replaces a matching publisher that cannot publish', async () => {
  const ctx = await setupTest();
  await writeTreeFiles(ctx.directory, {
    'packages/kettle/package.json': JSON.stringify({ name: '@acme/kettle', version: '1.0.0' }),
  });
  createStubBin(ctx.binDirectory, 'npm', { answers: [{ args: ['whoami'], stdout: 'acme\n' }] });
  const npx = createStubBin(ctx.binDirectory, 'npx', {
    answers: [
      {
        args: [...ctx.trustCommand, 'list'],
        stdout: JSON.stringify({
          id: 'id-staged',
          type: 'github',
          file: 'main.yml',
          repository: 'acme/kettle',
          environment: 'release',
          permissions: ['createStagedPackage'],
        }),
      },
      { args: [...ctx.trustCommand, 'revoke'] },
      { args: [...ctx.trustCommand, 'github'] },
    ],
  });

  const result = await ctx.runWithInput(
    '',
    'trust',
    'packages/kettle',
    'main.yml',
    '--env',
    'release',
    '--replace',
  );

  expect({
    exitCode: result.exitCode,
    argv: npx.readCalls().map((call) => call.argv.slice(2).join(' ')),
  }).toStrictEqual({
    exitCode: 0,
    argv: [
      'trust list @acme/kettle --json',
      'trust revoke @acme/kettle --id=id-staged',
      'trust github @acme/kettle --repo acme/kettle --file main.yml --env release --allow-publish --yes',
    ],
  });
});

test('it asks for a one-time password when the list needs one, then lists again with it', async () => {
  const ctx = await setupTest();
  await writeTreeFiles(ctx.directory, {
    'packages/kettle/package.json': JSON.stringify({ name: '@acme/kettle', version: '1.0.0' }),
  });
  createStubBin(ctx.binDirectory, 'npm', { answers: [{ args: ['whoami'], stdout: 'acme\n' }] });
  const npx = createStubBin(ctx.binDirectory, 'npx', {
    answers: [
      { args: [...ctx.trustCommand, 'list'], exitCode: 1, stderr: 'npm error code EOTP\n' },
      { args: [...ctx.trustCommand, 'list'], stdout: '' },
      { args: [...ctx.trustCommand, 'github'] },
    ],
    recordEnv: ['NPM_CONFIG_OTP'],
  });

  const result = await ctx.runWithInput('123456\n', 'trust', 'packages/kettle');

  expect({
    exitCode: result.exitCode,
    otps: npx.readCalls().map((call) => call.env.NPM_CONFIG_OTP ?? null),
  }).toStrictEqual({ exitCode: 0, otps: [null, '123456', null] });
});

test('it names the package and the rerun command when the add fails after a revoke', async () => {
  const ctx = await setupTest();
  await writeTreeFiles(ctx.directory, {
    'packages/kettle/package.json': JSON.stringify({ name: '@acme/kettle', version: '1.0.0' }),
    'packages/teapot/package.json': JSON.stringify({ name: '@acme/teapot', version: '1.0.0' }),
  });
  createStubBin(ctx.binDirectory, 'npm', { answers: [{ args: ['whoami'], stdout: 'acme\n' }] });
  const npx = createStubBin(ctx.binDirectory, 'npx', {
    answers: [
      {
        args: [...ctx.trustCommand, 'list'],
        stdout: JSON.stringify({
          id: 'id-old',
          type: 'github',
          file: 'release.yml',
          repository: 'acme/kettle',
          permissions: ['createPackage'],
        }),
      },
      { args: [...ctx.trustCommand, 'revoke'] },
      { args: [...ctx.trustCommand, 'github'], exitCode: 1 },
    ],
  });

  const result = await ctx.runWithInput(
    '',
    'trust',
    'packages/kettle',
    'packages/teapot',
    'main.yml',
    '--env',
    'release',
    '--replace',
  );

  expect({
    exitCode: result.exitCode,
    stderr: result.stderr,
    argv: npx.readCalls().map((call) => call.argv.slice(2).join(' ')),
  }).toStrictEqual({
    exitCode: 1,
    stderr:
      '✗ could not add the publisher for @acme/kettle. @acme/kettle now has no GitHub publisher. Rerun: npm-first-publish trust packages/kettle packages/teapot main.yml --env release --replace',
    argv: [
      'trust list @acme/kettle --json',
      'trust revoke @acme/kettle --id=id-old',
      'trust github @acme/kettle --repo acme/kettle --file main.yml --env release --allow-publish --yes',
    ],
  });
});

test('it starts the rerun command at the package whose add failed', async () => {
  const ctx = await setupTest();
  await writeTreeFiles(ctx.directory, {
    'packages/kettle/package.json': JSON.stringify({ name: '@acme/kettle', version: '1.0.0' }),
    'packages/teapot/package.json': JSON.stringify({ name: '@acme/teapot', version: '1.0.0' }),
  });
  createStubBin(ctx.binDirectory, 'npm', { answers: [{ args: ['whoami'], stdout: 'acme\n' }] });
  createStubBin(ctx.binDirectory, 'npx', {
    answers: [
      { args: [...ctx.trustCommand, 'list'] },
      { args: [...ctx.trustCommand, 'github', '@acme/teapot'], exitCode: 1 },
      { args: [...ctx.trustCommand, 'github'] },
    ],
  });

  const result = await ctx.runWithInput(
    '',
    'trust',
    'packages/kettle',
    'packages/teapot',
    'main.yml',
    '--env',
    'prod west',
    '--replace',
  );

  expect({ exitCode: result.exitCode, stderr: result.stderr }).toStrictEqual({
    exitCode: 1,
    stderr:
      '✗ could not add the publisher for @acme/teapot. Rerun: npm-first-publish trust packages/teapot main.yml --env prod\\ west --replace',
  });
});

async function setupMatchAndStale() {
  const ctx = await setupTest();
  await writeTreeFiles(ctx.directory, {
    'packages/kettle/package.json': JSON.stringify({ name: '@acme/kettle', version: '1.0.0' }),
  });
  createStubBin(ctx.binDirectory, 'npm', { answers: [{ args: ['whoami'], stdout: 'acme\n' }] });
  const publishers = [
    {
      id: 'id-same',
      type: 'github',
      file: 'main.yml',
      repository: 'acme/kettle',
      environment: 'release',
      permissions: ['createPackage'],
    },
    {
      id: 'id-old',
      type: 'github',
      file: 'release.yml',
      repository: 'acme/kettle',
      permissions: ['createPackage'],
    },
  ];
  const npx = createStubBin(ctx.binDirectory, 'npx', {
    answers: [
      {
        args: [...ctx.trustCommand, 'list'],
        stdout: publishers.map((p) => JSON.stringify(p, null, 2)).join('\n'),
      },
      { args: [...ctx.trustCommand, 'revoke'] },
      { args: [...ctx.trustCommand, 'github'] },
    ],
  });

  return { ctx, npx };
}

test('it revokes every publisher, and adds the new one, when one already matches, with --replace', async () => {
  const { ctx, npx } = await setupMatchAndStale();

  const result = await ctx.runWithInput(
    '',
    'trust',
    'packages/kettle',
    'main.yml',
    '--env',
    'release',
    '--replace',
  );

  expect({
    exitCode: result.exitCode,
    argv: npx.readCalls().map((call) => call.argv.slice(2).join(' ')),
  }).toStrictEqual({
    exitCode: 0,
    argv: [
      'trust list @acme/kettle --json',
      'trust revoke @acme/kettle --id=id-same',
      'trust revoke @acme/kettle --id=id-old',
      'trust github @acme/kettle --repo acme/kettle --file main.yml --env release --allow-publish --yes',
    ],
  });
});

test('it refuses a stale publisher beside a matching one without --replace', async () => {
  const { ctx, npx } = await setupMatchAndStale();

  const result = await ctx.runWithInput(
    '',
    'trust',
    'packages/kettle',
    'main.yml',
    '--env',
    'release',
  );

  expect({
    exitCode: result.exitCode,
    argv: npx.readCalls().map((call) => call.argv.slice(2).join(' ')),
  }).toStrictEqual({
    exitCode: 1,
    argv: ['trust list @acme/kettle --json'],
  });
});

test('it skips a matching publisher without --replace', async () => {
  const ctx = await setupTest();
  await writeTreeFiles(ctx.directory, {
    'packages/kettle/package.json': JSON.stringify({ name: '@acme/kettle', version: '1.0.0' }),
  });
  createStubBin(ctx.binDirectory, 'npm', { answers: [{ args: ['whoami'], stdout: 'acme\n' }] });
  const npx = createStubBin(ctx.binDirectory, 'npx', {
    answers: [
      {
        args: [...ctx.trustCommand, 'list'],
        stdout: JSON.stringify({
          id: 'id-same',
          type: 'github',
          file: 'main.yml',
          repository: 'acme/kettle',
          permissions: ['createPackage'],
        }),
      },
    ],
  });

  const result = await ctx.runWithInput('', 'trust', 'packages/kettle', 'main.yml');

  expect({
    exitCode: result.exitCode,
    twoFactorNote: result.stdout.includes('npm asks for 2FA'),
    argv: npx.readCalls().map((call) => call.argv.slice(2).join(' ')),
  }).toStrictEqual({
    exitCode: 0,
    twoFactorNote: false,
    argv: ['trust list @acme/kettle --json'],
  });
});

test('it refuses a publisher whose name only starts the name of an org member', async () => {
  const ctx = await setupTest();
  await writeTreeFiles(ctx.directory, {
    'packages/kettle/package.json': JSON.stringify({ name: '@acme/kettle', version: '1.0.0' }),
  });
  createStubBin(ctx.binDirectory, 'npm', {
    answers: [
      { args: ['whoami'], stdout: 'ada\n' },
      { args: ['org', 'ls', 'acme', '--json'], stdout: '{\n  "ada-bot": "developer"\n}\n' },
      // without --json, npm lists each member as "<user> - <role>"
      { args: ['org', 'ls', 'acme'], stdout: 'ada-bot - developer\n' },
    ],
  });
  const npx = createStubBin(ctx.binDirectory, 'npx', { answers: [] });

  const result = await ctx.runWithInput('', 'trust', 'packages/kettle', 'main.yml');

  expect({ exitCode: result.exitCode, stderr: result.stderr }).toStrictEqual({
    exitCode: 1,
    stderr:
      '✗ ada is not a member of the @acme org. An owner adds you at https://www.npmjs.com/settings/acme/members',
  });
  expect(npx.readCalls()).toStrictEqual([]);
});

test('it lets an org member through when the org also has a member whose name starts with theirs', async () => {
  const ctx = await setupTest();
  await writeTreeFiles(ctx.directory, {
    'packages/kettle/package.json': JSON.stringify({ name: '@acme/kettle', version: '1.0.0' }),
  });
  createStubBin(ctx.binDirectory, 'npm', {
    answers: [
      { args: ['whoami'], stdout: 'ada\n' },
      {
        args: ['org', 'ls', 'acme', '--json'],
        stdout: '{\n  "ada-bot": "developer",\n  "ada": "owner"\n}\n',
      },
      { args: ['org', 'ls', 'acme'], stdout: 'ada - owner\nada-bot - developer\n' },
    ],
  });
  createStubBin(ctx.binDirectory, 'npx', {
    answers: [
      { args: [...ctx.trustCommand, 'list'], stdout: '' },
      { args: [...ctx.trustCommand, 'github'] },
    ],
  });

  const result = await ctx.runWithInput('', 'trust', 'packages/kettle', 'main.yml');

  expect({
    exitCode: result.exitCode,
    stderr: result.stderr,
    member: result.stdout.includes('ada is a member of @acme'),
  }).toStrictEqual({ exitCode: 0, stderr: '', member: true });
});

test('it shows the npm error, not a membership refusal, when the org list fails', async () => {
  const ctx = await setupTest();
  await writeTreeFiles(ctx.directory, {
    'packages/kettle/package.json': JSON.stringify({ name: '@acme/kettle', version: '1.0.0' }),
  });
  createStubBin(ctx.binDirectory, 'npm', {
    answers: [
      { args: ['whoami'], stdout: 'ada\n' },
      {
        args: ['org', 'ls', 'acme'],
        exitCode: 1,
        stderr: 'npm error code ECONNRESET\n',
      },
    ],
  });

  const result = await ctx.runWithInput('', 'trust', 'packages/kettle', 'main.yml');

  expect({ exitCode: result.exitCode, stderr: result.stderr }).toStrictEqual({
    exitCode: 1,
    stderr:
      "npm error code ECONNRESET\n\n  ✗ npm org ls @acme failed, with npm's error above. Check npm login and the network, then run this again",
  });
});

test('it shows the error npm printed on stdout when the org list fails', async () => {
  const ctx = await setupTest();
  await writeTreeFiles(ctx.directory, {
    'packages/kettle/package.json': JSON.stringify({ name: '@acme/kettle', version: '1.0.0' }),
  });
  createStubBin(ctx.binDirectory, 'npm', {
    answers: [
      { args: ['whoami'], stdout: 'ada\n' },
      // with loglevel silent, npm writes nothing to stderr
      { args: ['org', 'ls', 'acme'], exitCode: 1, stdout: '{ "error": { "code": "E503" } }\n' },
    ],
  });

  const result = await ctx.runWithInput('', 'trust', 'packages/kettle', 'main.yml');

  expect({ exitCode: result.exitCode, stderr: result.stderr }).toStrictEqual({
    exitCode: 1,
    stderr:
      '{ "error": { "code": "E503" } }\n\n  ✗ npm org ls @acme failed, with npm\'s error above. Check npm login and the network, then run this again',
  });
});
