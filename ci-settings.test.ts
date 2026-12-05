import { expect, test } from 'bun:test';
import { join } from 'node:path';

async function setupTest() {
  const manifest: { scripts?: Record<string, string> } = await Bun.file(
    join(import.meta.dir, 'package.json'),
  ).json();

  return { scriptNames: Object.keys(manifest.scripts ?? {}) };
}

// The shared checks run in CI itself, so a check:* script beside the docs one is dead.
test('it keeps no check script but check:docs', async () => {
  const ctx = await setupTest();

  expect(ctx.scriptNames.filter((name) => name.startsWith('check:'))).toStrictEqual(['check:docs']);
});
