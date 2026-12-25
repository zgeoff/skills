import { expect, test } from 'bun:test';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { linkCommands } from '@zgeoff/testing/bin';
import { createTempDir } from '@zgeoff/testing/fs';
import { $ } from 'bun';

async function setupTest() {
  const tempDirectory = createTempDir('codex-otel-').path;
  const configPath = join(tempDirectory, 'config.toml');
  const binDirectory = join(tempDirectory, 'bin');

  await mkdir(binDirectory);

  // A version manager's python3 shim needs the real HOME, so link the interpreter behind it.
  const python = await $`python3 -c 'import sys; print(sys.executable)'`.text();
  await $`ln -s ${python.trim()} ${join(binDirectory, 'python3')}`;

  linkCommands(binDirectory, ['bash']);

  const scriptPath = fileURLToPath(new URL('codex-otel.sh', import.meta.url));

  const run = async () => {
    const result = await $`bash ${scriptPath}`
      .env({ PATH: binDirectory, CODEX_HOME: tempDirectory })
      .nothrow()
      .quiet();
    return {
      exitCode: result.exitCode,
      stdout: result.stdout.toString(),
      stderr: result.stderr.toString(),
    };
  };

  return { configPath, run };
}

test.each([
  [
    'an exporter on one line',
    '[otel]\nexporter = { otlp-http = { endpoint = "http://collector.test/v1/logs", protocol = "json" } }\n',
    'otel={"exporter" = {"otlp-http" = {"endpoint" = "http://collector.test/v1/logs", "protocol" = "json"}}}\n',
  ],
  [
    'an exporter in a table of its own',
    '[otel.exporter.otlp-http]\nendpoint = "http://collector.test/v1/logs"\nprotocol = "json"\n',
    'otel={"exporter" = {"otlp-http" = {"endpoint" = "http://collector.test/v1/logs", "protocol" = "json"}}}\n',
  ],
  [
    'limits beside the exporter',
    '[otel]\nexporter = "statsig"\nlog_user_prompt = false\ntool_result.max_bytes = 0\n',
    'otel={"exporter" = "statsig", "log_user_prompt" = false, "tool_result" = {"max_bytes" = 0}}\n',
  ],
])('it prints %s as one value', async (_name, config, stdout) => {
  const ctx = await setupTest();
  await writeFile(ctx.configPath, config);

  expect(await ctx.run()).toStrictEqual({ exitCode: 0, stdout, stderr: '' });
});

test('it ignores an exporter outside the otel table', async () => {
  const ctx = await setupTest();
  await writeFile(
    ctx.configPath,
    'notes = """\n[otel]\nexporter = "statsig"\n"""\n\n[profiles.demo.otel]\nexporter = "statsig"\n',
  );

  expect(await ctx.run()).toStrictEqual({ exitCode: 0, stdout: '', stderr: '' });
});

test('it prints nothing when there is no config', async () => {
  const ctx = await setupTest();

  expect(await ctx.run()).toStrictEqual({ exitCode: 0, stdout: '', stderr: '' });
});

test('it prints no value that codex would refuse to parse', async () => {
  const ctx = await setupTest();
  // TOML allows an escaped delete character, and refuses the raw one that JSON writes.
  await writeFile(ctx.configPath, '[otel]\nenvironment = "demo\\u007F"\n');

  expect(await ctx.run()).toStrictEqual({
    exitCode: 0,
    stdout: '',
    stderr: `codex-otel: can't read ${ctx.configPath}: TOMLDecodeError\n`,
  });
});

test('it names a config it cannot parse without quoting it, and still exits 0', async () => {
  const ctx = await setupTest();
  await writeFile(ctx.configPath, '[otel]\nexporter = demo-token\n');

  expect(await ctx.run()).toStrictEqual({
    exitCode: 0,
    stdout: '',
    stderr: `codex-otel: can't read ${ctx.configPath}: TOMLDecodeError\n`,
  });
});
