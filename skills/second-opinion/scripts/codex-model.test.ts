import { expect, test } from 'bun:test';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStubBin, linkCommands } from '@zgeoff/testing/bin';
import { createTempDir } from '@zgeoff/testing/fs';
import { $ } from 'bun';

type CachedModel = { slug: string; visibility: string };

async function setupTest() {
  const directory = createTempDir('codex-model-').path;
  const codexHome = join(directory, 'codex-home');
  const binDirectory = join(directory, 'bin');
  const cachePath = join(codexHome, 'models_cache.json');

  await mkdir(codexHome);
  await mkdir(binDirectory);

  // PATH holds this folder alone, so no test reaches the machine's own codex.
  linkCommands(binDirectory, ['bash', 'jq', 'rm', 'sleep', 'timeout']);

  const writeCache = (models: readonly CachedModel[]) =>
    writeFile(cachePath, JSON.stringify({ models }));

  const scriptPath = fileURLToPath(new URL('codex-model.sh', import.meta.url));

  const run = async (name: string, timeoutSeconds = '1') => {
    const result = await $`bash ${scriptPath} ${name}`
      .env({ PATH: binDirectory, CODEX_HOME: codexHome, CODEX_MODEL_TIMEOUT: timeoutSeconds })
      .nothrow()
      .quiet();
    return {
      exitCode: result.exitCode,
      stdout: result.stdout.toString(),
      stderr: result.stderr.toString(),
    };
  };

  return { binDirectory, cachePath, run, writeCache };
}

test('it prints the newest listed model of a name, comparing versions as numbers', async () => {
  const ctx = await setupTest();
  await ctx.writeCache([
    { slug: 'gpt-4.9-comet', visibility: 'list' },
    { slug: 'gpt-4.10-comet', visibility: 'list' },
    { slug: 'gpt-5-comet', visibility: 'hide' },
    { slug: 'gpt-4.10-nova', visibility: 'list' },
  ]);

  expect(await ctx.run('comet')).toStrictEqual({
    exitCode: 0,
    stdout: 'gpt-4.10-comet\n',
    stderr: '',
  });
});

test('it passes a model ID through without reading the cache', async () => {
  const ctx = await setupTest();

  expect(await ctx.run('gpt-4.9-comet')).toStrictEqual({
    exitCode: 0,
    stdout: 'gpt-4.9-comet\n',
    stderr: '',
  });
});

test('it fails when the cache lists no model by that name', async () => {
  const ctx = await setupTest();
  await ctx.writeCache([
    { slug: 'gpt-4.9-comet', visibility: 'list' },
    { slug: 'gpt-5-nova', visibility: 'hide' },
  ]);

  expect(await ctx.run('nova')).toStrictEqual({
    exitCode: 1,
    stdout: '',
    stderr: `codex-model: ${ctx.cachePath} lists no nova model\n`,
  });
});

test('it builds a missing cache with codex, and prints only the model ID', async () => {
  const ctx = await setupTest();
  const codex = createStubBin(ctx.binDirectory, 'codex', {
    script: `#!/bin/sh
echo '{"models":[{"slug":"gpt-5-comet","visibility":"list"}]}'
echo '{"models":[{"slug":"gpt-4.9-comet","visibility":"list"}]}' > "$CODEX_HOME/models_cache.json"
`,
  });

  expect(await ctx.run('comet')).toStrictEqual({
    exitCode: 0,
    stdout: 'gpt-4.9-comet\n',
    stderr: '',
  });
  expect(codex.readCalls().map((call) => call.argv)).toStrictEqual([['debug', 'models']]);
});

test('it leaves an existing cache alone, without calling codex', async () => {
  const ctx = await setupTest();
  await ctx.writeCache([{ slug: 'gpt-4.9-comet', visibility: 'list' }]);
  const codex = createStubBin(ctx.binDirectory, 'codex', {
    script: '#!/bin/sh\necho overwritten > "$CODEX_HOME/models_cache.json"\n',
  });

  expect(await ctx.run('comet')).toStrictEqual({
    exitCode: 0,
    stdout: 'gpt-4.9-comet\n',
    stderr: '',
  });
  expect(codex.readCalls()).toStrictEqual([]);
  expect(await Bun.file(ctx.cachePath).json()).toStrictEqual({
    models: [{ slug: 'gpt-4.9-comet', visibility: 'list' }],
  });
});

test('it fails when there is no cache and no codex', async () => {
  const ctx = await setupTest();

  expect(await ctx.run('comet')).toStrictEqual({
    exitCode: 1,
    stdout: '',
    stderr: `codex-model: no model cache at ${ctx.cachePath}, and no codex on PATH to build it\n`,
  });
});

test('it fails when there is no cache and no timeout command to bound codex with', async () => {
  const ctx = await setupTest();
  const codex = createStubBin(ctx.binDirectory, 'codex', { answers: [] });
  await rm(join(ctx.binDirectory, 'timeout'));

  expect(await ctx.run('comet')).toStrictEqual({
    exitCode: 1,
    stdout: '',
    stderr: `codex-model: no model cache at ${ctx.cachePath}, and no timeout on PATH to build it\n`,
  });
  expect(codex.readCalls()).toStrictEqual([]);
});

test('it refuses a wait of 0, which would never end', async () => {
  const ctx = await setupTest();
  const codex = createStubBin(ctx.binDirectory, 'codex', { answers: [] });

  expect(await ctx.run('comet', '0')).toStrictEqual({
    exitCode: 1,
    stdout: '',
    stderr: 'codex-model: CODEX_MODEL_TIMEOUT must be a whole number of seconds above 0\n',
  });
  expect(codex.readCalls()).toStrictEqual([]);
});

test('it fails and removes the broken cache when codex stops partway through writing it', async () => {
  const ctx = await setupTest();
  createStubBin(ctx.binDirectory, 'codex', {
    script: `#!/bin/sh
printf '{"models":[' > "$CODEX_HOME/models_cache.json"
exit 2
`,
  });

  expect(await ctx.run('comet')).toStrictEqual({
    exitCode: 1,
    stdout: '',
    stderr: `codex-model: no model cache at ${ctx.cachePath}, and 'codex debug models' exited 2\n`,
  });
  expect(await Bun.file(ctx.cachePath).exists()).toBe(false);
});

test('it fails when codex caches nothing, as it does signed out', async () => {
  const ctx = await setupTest();
  createStubBin(ctx.binDirectory, 'codex', {
    answers: [{ args: ['debug', 'models'], stdout: '{"models":[]}\n' }],
  });

  expect(await ctx.run('comet')).toStrictEqual({
    exitCode: 1,
    stdout: '',
    stderr: `codex-model: no model cache at ${ctx.cachePath}, and 'codex debug models' cached no model list; check that codex is signed in and online\n`,
  });
});

test("it fails with codex's own error when codex fails", async () => {
  const ctx = await setupTest();
  createStubBin(ctx.binDirectory, 'codex', {
    answers: [{ args: ['debug', 'models'], exitCode: 2, stderr: 'error: bad config\n' }],
  });

  expect(await ctx.run('comet')).toStrictEqual({
    exitCode: 1,
    stdout: '',
    stderr: `error: bad config\ncodex-model: no model cache at ${ctx.cachePath}, and 'codex debug models' exited 2\n`,
  });
});

test('it stops waiting for a codex that hangs', async () => {
  const ctx = await setupTest();
  createStubBin(ctx.binDirectory, 'codex', { script: '#!/bin/sh\nexec sleep 60\n' });

  expect(await ctx.run('comet')).toStrictEqual({
    exitCode: 1,
    stdout: '',
    stderr: `codex-model: no model cache at ${ctx.cachePath}, and 'codex debug models' didn't finish in 1s\n`,
  });
});
