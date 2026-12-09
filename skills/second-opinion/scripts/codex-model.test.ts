import { expect, onTestFinished, test } from 'bun:test';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { $ } from 'bun';

type CachedModel = { slug: string; visibility: string };

async function setupTest() {
  const codexHome = await mkdtemp(join(tmpdir(), 'codex-model-'));

  onTestFinished(() => rm(codexHome, { recursive: true, force: true }));

  const writeCache = (models: readonly CachedModel[]) =>
    writeFile(join(codexHome, 'models_cache.json'), JSON.stringify({ models }));

  const scriptPath = fileURLToPath(new URL('codex-model.sh', import.meta.url));

  const run = async (name: string) => {
    const result = await $`bash ${scriptPath} ${name}`
      .env({ ...process.env, CODEX_HOME: codexHome })
      .nothrow()
      .quiet();
    return {
      exitCode: result.exitCode,
      stdout: result.stdout.toString().trim(),
      failed: result.stderr.toString().startsWith('codex-model: '),
    };
  };

  return { run, writeCache };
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
    stdout: 'gpt-4.10-comet',
    failed: false,
  });
});

test('it passes a model ID through without reading the cache', async () => {
  const ctx = await setupTest();

  expect(await ctx.run('gpt-4.9-comet')).toStrictEqual({
    exitCode: 0,
    stdout: 'gpt-4.9-comet',
    failed: false,
  });
});

test('it fails when the cache lists no model by that name', async () => {
  const ctx = await setupTest();
  await ctx.writeCache([
    { slug: 'gpt-4.9-comet', visibility: 'list' },
    { slug: 'gpt-5-nova', visibility: 'hide' },
  ]);

  expect(await ctx.run('nova')).toStrictEqual({ exitCode: 1, stdout: '', failed: true });
});

test('it fails when there is no cache', async () => {
  const ctx = await setupTest();

  expect(await ctx.run('comet')).toStrictEqual({ exitCode: 1, stdout: '', failed: true });
});
