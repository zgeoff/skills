# Database testing

Test a package that owns tables, through its migrations or its queries, against the real engine:
Postgres for a Postgres package, SQLite for a SQLite package. Never use an engine reimplemented in
JavaScript, such as `pg-mem`: it misses SQL errors, constraint violations and migration mistakes. An
in-memory SQLite database (`:memory:`) is the real engine.

- [Postgres isolation](#postgres-isolation)
- [SQLite isolation](#sqlite-isolation)
- [Booting a service](#booting-a-service)
- [Reading results back](#reading-results-back)
- [Timestamps and order](#timestamps-and-order)
- [Access rules](#access-rules)
- [Configuration stored in the database](#configuration-stored-in-the-database)
- [SQL built from identifiers](#sql-built-from-identifiers)

## Postgres isolation

In `setupTest()`, get a test database from the repo's test-database helper in `src/test-utils/`, and
pass its connection to the code under test. The helper builds the schema once per run as a template,
as [Per-run templates](./slow-tests.md#per-run-templates) describes. Never drop the helper's
databases yourself. At the start of each run, the sweep in
[Leftovers of a killed run](./cleanup.md#leftovers-of-a-killed-run) removes the ones that earlier
runs left.

Pick one isolation mode for each test file, and pass it to the helper. These modes are the helper's,
not Postgres transaction isolation levels such as `SERIALIZABLE`:

- Use `transaction` by default. Each test runs in one transaction on a copy of the template that
  belongs to its test runner worker process, and the helper rolls it back after the test.
- Use `clone` when the code does one of these. Each test then gets its own copy of the template,
  which the helper drops after the test:
  - commits;
  - opens a transaction of its own, which can't run inside the test's transaction;
  - carries on after a constraint violation it caught, since one failed statement aborts the test's
    transaction and every later query in it fails;
  - uses database-wide state, such as advisory locks, `LISTEN`/`NOTIFY` or DDL statements;
  - opens its own connection, which you point at the clone.

In a file that uses `clone`, comment on what the code under test does that needs it, such as
`// the job commits its claim before it runs`.

## SQLite isolation

Give each test a copy of a migrated template file.

The test-database helper migrates the template once per run. Before any test copies the template,
the helper closes its connection to the template or checkpoints the template's write-ahead log.
Otherwise a copy of the main file misses the changes still in the log, migrations included.

Choose how the test gets its copy:

- When the code opens its own connection by path, or the test depends on file behaviour, such as a
  read-only connection or write-ahead logging, copy the file into the test's temp folder.
- When the code takes the connection as an argument, load the template's bytes into an in-memory
  database with `Database.deserialize` from `bun:sqlite`.

Open SQLite with `synchronous = off` in the helper, because a sync on each commit costs time. In a
test of what survives a crash, use production's setting.

## Booting a service

Give a service one function that builds it, such as `createNotesService({ db })`, and call it from
the production entrypoint and from every test. Never copy the service's configuration into a test's
setup: the copy drifts from production.

In `setupTest()`, boot the service through that function. When the service refuses to start until
its data exists, boot it in the test body, after the test creates that data.

## Reading results back

In the tests of the module that creates the rows, query the table directly. With Kysely, read a row
that must exist with `executeTakeFirstOrThrow()`, and select only the column under test when only
that column matters. Assert absence with `executeTakeFirst()` and `toBeUndefined()`.

```ts
// archive-note.test.ts, in the module that creates notes
await archiveNote(ctx.db, note.id, ctx.clock.now());

const row = await ctx.db
  .selectFrom('notes')
  .select('archived_at')
  .where('id', '=', note.id)
  .executeTakeFirstOrThrow();

expect(row.archived_at).toBeValidDate();
```

To test several failed calls, make them one after another in one test, and turn each rejection into
a value as [Failure branches](./boundaries.md#failure-branches) shows. Then read the final state
back. In this example, a job gives up after its third failed run:

```ts
const runJobOnce = () => toSettledResult(ctx.service.runJob({ jobID: 'job_1' }));

const outcomes = [await runJobOnce(), await runJobOnce(), await runJobOnce()];
const job = await ctx.service.readJob({ jobID: 'job_1' });

expect(outcomes).toMatchObject([
  { status: 'rejected', reason: { code: 'WRITE_FAILED' } },
  { status: 'rejected', reason: { code: 'WRITE_FAILED' } },
  { status: 'rejected', reason: { code: 'GAVE_UP' } },
]);
expect(job.status).toBe('failed');
```

## Timestamps and order

When a test asserts an order, or a winner, among rows, pass explicit, distinct timestamps.
Timestamps that a `buildMock<Type>` factory fills from the JavaScript clock can share a millisecond.
Under `transaction` isolation, Postgres also pins `now()` to the start of the transaction, so every
timestamp the database fills in within one test is the same.

When callers of a production query ordered by a timestamp need a stable result, add a tiebreaker to
the query that gives a total order, such as `.orderBy('created_at', 'desc').orderBy('id', 'desc')`.
Give the tie its own test, with two rows that share the timestamp.

## Access rules

Write the tests that [Access rules](./schemas-and-access.md#access-rules) lists. In the test body,
build the client the caller calls through, such as an API client signed in as that user, or the
test's connection switched to that Postgres role.

To test as a Postgres role under `transaction` isolation, run `SET LOCAL ROLE` on the test's
connection, with one role per test. Never open a second connection as the role: it can't see the
rows that the test's open transaction seeded.

## Configuration stored in the database

When a service reads its configuration from a table, seed the configuration rows, and never stub the
read. Which row wins, such as the most specific match, is the behaviour under test.

## SQL built from identifiers

When a utility puts an identifier, such as a table or column name, into SQL, make it check the name
against the list of names the code expects. Give that check its own test, with a name outside the
list.
