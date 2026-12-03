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

async function readYaml(path: string): Promise<Record<string, unknown>> {
  const parsed: unknown = Bun.YAML.parse(await Bun.file(join(import.meta.dir, path)).text());

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(`expected ${path} to hold a mapping`);
  }

  return Object.fromEntries(Object.entries(parsed));
}

function readMapping(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return {};
  }

  return Object.fromEntries(Object.entries(value));
}

test('it runs the main workflow on a schedule, on push to main and on dispatch', async () => {
  const workflow = await readYaml('.github/workflows/main.yml');
  const triggers = readMapping(workflow.on);
  const schedule = triggers.schedule;

  expect(Array.isArray(schedule) && schedule.length > 0).toBe(true);
  expect(Object.keys(triggers)).toContain('push');
  expect(Object.keys(triggers)).toContain('workflow_dispatch');
});

test('it runs the pull request workflow on each pull request', async () => {
  const workflow = await readYaml('.github/workflows/pr.yml');

  expect(Object.keys(readMapping(workflow.on))).toContain('pull_request');
  expect(Object.keys(readMapping(workflow.jobs))).toContain('checks');
});

test('it runs the chex baseline and the checks hook before a push', async () => {
  const hooks = await readYaml('lefthook.yml');
  const prePush = readMapping(hooks['pre-push']);

  expect(readStringList(hooks.extends)).toContain('node_modules/@zgeoff/chex/lefthook.yml');
  expect(JSON.stringify(prePush.jobs)).toContain('chex-baseline');
});

test('it lints each commit message', async () => {
  const hooks = await readYaml('lefthook.yml');
  const commitMsg = readMapping(hooks['commit-msg']);

  expect(JSON.stringify(commitMsg.jobs)).toContain('commitlint');
});
