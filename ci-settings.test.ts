import { expect, test } from 'bun:test';
import { join } from 'node:path';

function readStringList(value: unknown): string[] {
  if (!Array.isArray(value) || !value.every((item) => typeof item === 'string')) {
    throw new Error('expected a list of strings');
  }

  return value;
}

async function setupTest() {
  const settingsText = await Bun.file(join(import.meta.dir, '.github/ci.yml')).text();
  const manifest: { scripts?: Record<string, string> } = await Bun.file(
    join(import.meta.dir, 'package.json'),
  ).json();
  const settings: { scripts?: unknown } = Bun.YAML.parse(settingsText);

  return {
    listed: readStringList(settings.scripts),
    scriptNames: Object.keys(manifest.scripts ?? {}),
  };
}

test('it lists in .github/ci.yml only scripts that package.json holds', async () => {
  const ctx = await setupTest();

  expect(ctx.listed.length).toBeGreaterThan(0);
  expect(ctx.listed.filter((name) => !ctx.scriptNames.includes(name))).toStrictEqual([]);
});
