import { expect, test } from 'bun:test';

async function lint(message: string) {
  const proc = Bun.spawn(['node_modules/.bin/commitlint'], {
    cwd: import.meta.dir,
    stdin: new Blob([message]),
    stdout: 'pipe',
    stderr: 'pipe',
  });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);

  return { output: stdout + stderr, exitCode };
}

test.each([
  'fix: add a cache',
  'fix(testing): add a cache',
  'docs(skills): reword the intro',
  'chore(deps): bump lefthook',
  'ci: pin the workflows',
])('it accepts "%s"', async (message) => {
  const result = await lint(message);

  expect(result.exitCode).toBe(0);
});

test.each([
  ['fix: added a cache', 'imperative'],
  ['fix: adding a cache', 'imperative'],
  ['fix: adds a cache', 'imperative'],
  ['fix: wrote a cache', 'imperative'],
  ['fix: built a cache', 'imperative'],
  ['fix(invented): add a cache', 'scope'],
  ['fix: add a cache\n\nCo-authored-by: Pat Doe <pat@example.com>', 'attribution'],
  ['fix: add a cache\n\nGenerated with a tool', 'attribution'],
  ['Fix: add a cache', 'type'],
])('it rejects "%s"', async (message, reason) => {
  const result = await lint(message);

  expect(result.exitCode).not.toBe(0);
  expect(result.output).toContain(reason);
});
