---
name: architecture
description:
  "Architecture rules for zgeoff repos: the folder layout, which package may import which, ports and
  adapters, the composition root, config and start-up, background work, contracts, agent-first CLIs
  and MCP tools, expected failures, data and state, and where fakes and test servers plug in. Load
  it before you design, build or review a change that adds a package, a dependency between packages,
  an outside system, a contract, a CLI command, a table or a background loop. Load code-style beside
  it for code inside a file, and the repo's project skills for its departures."
metadata:
  kind: rule-set
---

# Architecture

## References

- [Event in a transaction](./references/event-in-transaction.md): writing an event.

## Layout

- In a repo that runs an app or a service, put each package in one of six folders:
  - `apps/` for a client a person or an agent runs, such as a CLI or a web app;
  - `services/` for a deployed server or daemon;
  - `modules/` for one domain area each, with no I/O;
  - `adapters/` for one outside system each;
  - `libs/` for code that belongs to no domain, such as a contract;
  - `testing/` for a private package only tests import, such as a test harness or a local stack.
- In a repo that only publishes npm packages, put each one in `packages/<name>/`, as the
  [repo-standard](../repo-standard/SKILL.md) skill says.
- Name a package `@<repo>/<folder>`. Name an adapter `<port>-<system>`, such as `store-sqlite` or
  `mail-postmark`.
- Export TypeScript source through the `exports` map, with no build step, unless the package ships
  to npm, where you build it as repo-standard says. Import another package only through an entry its
  `exports` lists, never a path into its `src/`.
- Pin every outside version once, exactly, in the root `workspaces.catalog`. Write `catalog:` and
  `workspace:*` in each package.
- Release every package outside `testing/` at one version through release-please.
- Split a large service into ordered layer folders, each of which imports only itself and the layers
  below it. Give each new folder its slot in the order.

## Dependency edges

- Let a module depend on modules and libs, an adapter on the one module whose port it implements and
  on libs, and a lib on libs. Let an app or a service depend on any of those, never on another app
  or service. Let a `testing/` package depend on any package, and import it only from test code.
- Never form a cycle. When a module needs work from a module that depends on it, declare a port in
  the caller, and pass the work in from the composition root.
- Tag every package, and list the allowed edges between packages in `turbo boundaries`. List the
  allowed edges between folders inside a package in the `zgeoff/import-zones` lint rule.
- Confine each outside client library, such as a database driver, Kysely or a vendor SDK, to the one
  package that wraps it. Enforce this with a `zgeoff/import-zones` entry, and write the reason in
  it.
- Keep modules and libs free of I/O, time and randomness, so a test drives their rules with plain
  values. Enforce this with the `zgeoff/no-domain-io` lint rule. It lets `node:crypto` through, so
  take each ID and random value from the ID source passed in.

## Ports and adapters

Reach every outside system through a port, whether a database, an HTTP API, the file system, a
subprocess such as `git`, the clock or a model API. Do it even with one real adapter: a test's fake
is another. In `testing/`, you may skip the port.

- Declare a port as an interface in the module that calls it, never in a shared lib. Type the clock
  as `Clock` from `@zgeoff/std`, the one port that a shared package declares.
- Put each real adapter in its own package under `adapters/`. Put the port's fake in the owning
  module's `src/test-utils/`. When no [shared fake](../testing/references/http.md#shared-fakes)
  exists, put MSW handlers in the adapter's `src/test-utils/`.
- Make an adapter report the outside system's real outcomes as values, never a boolean. Report
  `{ kind: 'unknown' }` when the request may have gone out and no reply came.
- Wire `systemClock` from `@zgeoff/std` in the composition root, and take every wait and timer from
  the clock.
- Pass each outside power an adapter uses, such as `fetch`, the clock or the ID source, into its
  factory. Never read `Date.now()`, `new Date()`, the global `fetch` or `Bun.spawn` in an app or a
  service outside its `src/main.ts` or `src/start-<name>.ts`. Enforce this with the
  `zgeoff/no-unported-call` lint rule. Both rules skip `testing/`.
- Let a provider declare what it can do, and refuse config that asks for more. Never branch on a
  provider's ID outside the composition root.

## Assembly

- Build every real adapter in one composition root, the `start<Thing>` function in
  `src/start-<name>.ts` of the app or service, and nowhere else.
- Keep `main.ts` to signals, config parsing and one call into `start<Thing>(deps)` or
  `run<Thing>(deps, argv)`. Leave `process.exit` to `main.ts`.
- Parse all config once, with a strict zod schema. Read `process.env` only in the entry point, and
  read secrets apart from config.
- Return a start-up refusal as a value. Name the field to fix in its message, and never a secret.
- Have `start<Thing>` return a handle with `stop()`. Start parts as named steps. When a step fails,
  stop the parts that started, in reverse.
- Switch an optional feature on when its config section is present. When it is off, wire a null
  object or `null`, and leave no tool, loop, table read or page behind.
- Run background work as in-process loops, each started from one table in the composition root.
  Start a loop's next pass one interval after its last pass ends, so the loop never overlaps itself.
  Log a failed pass and go on. Stop a loop after its pass in flight ends. Run no workflow engine.
- When work changes something outside the database, such as a VM or a file, run it as ordered steps
  that each record how to undo them. Put a step that can't be undone, such as sending an email,
  last.

## Contracts

- Define every API once, as an oRPC contract of zod schemas in its own lib, with each typed error
  declared on its procedure. Implement the contract in the server, and call it from every client
  through the typed client.
- Put a rule that belongs to an operation in the procedure every front door calls, never in one
  front door.
- Commit a snapshot of each contract, such as its OpenAPI document, and fail CI when the snapshot
  differs from the code.
- Never keep backwards compatibility. Treat every contract as one that other people depend on: mark
  each break with `!` in the PR title, so release-please releases it as a breaking version, and
  remove the old shape in the same change. A project at version 99 is fine. Make one exception, for
  a renamed or removed setting in a config file that a user keeps.
- When you rename or remove a setting in a config file that a user keeps, migrate the file
  automatically, so an upgrade needs no step by hand. At each load, run an ordered list of small
  migrations on the raw file before you validate it. Write the new form back, keep the old file
  beside it, and log each change. When you can't write the file, use the migrated copy in memory.
  Refuse a file that sets both the old and the new name, and say which one to delete.
- When a release ships images, migrations or a config schema for a deployment, attach a
  `release.json` that validates against
  [`@zgeoff/release-manifest`](https://github.com/zgeoff/tools/tree/main/packages/release-manifest).
- Version a stored or wire format with an explicit field, such as `v: 1`. When two languages read
  it, generate both sides from one schema file, and test both against one golden fixture. Leave the
  field out of a config file that a user keeps while no old name is also a current one, because the
  names alone show which migrations to run.

## CLIs and MCP tools

- Build each CLI for agents first. Print JSON by default, and readable text only with `--human`.
- Generate each CLI command from its procedure with
  [`@zgeoff/orpc-cli`](https://github.com/zgeoff/tools/tree/main/packages/orpc-cli). Set its
  positionals, short flags, `-file` flags and `--human` text in the CLI app, never in the contract,
  which every other client shares. Write a command by hand only for work no procedure backs.
- Commit the CLI's snapshot with the test that fails when it is stale, and review its diff for a
  break.
- Generate each MCP tool from its procedure. Write the tool's name and description by hand in the
  procedure's metadata, as [Tool descriptions](../code-style/references/tool-descriptions.md) says.
  The CLI's help shows the same description.
- Name a procedure `<group>.<verb>`, and name its tool as Tool descriptions says.
- Serve a hosted MCP route behind
  [`@zgeoff/mcp-auth`](https://github.com/zgeoff/tools/tree/main/packages/mcp-auth), with the
  service's own scopes.

## Expected failures

- Return an expected failure as a member of a `kind`-tagged union, such as `{ kind: 'not-found' }`,
  and branch on it with `match().exhaustive()`. Never use an `ok` Result, and never throw a coded
  error class for an expected outcome.
- Map each refusal to the contract's typed error in one function at the API edge.
- In an adapter, throw the adapter's own error class only when the request never went out, such as
  on a refused connection. Call `invariant()` for a state that only a bug reaches.

## Data and state

- Keep each service's state in one database, reached through Kysely and opened by one adapter
  package. Pick the engine that fits, such as Postgres or SQLite on `bun:sqlite` with the dialect
  from
  [`@zgeoff/kysely-bun-sqlite`](https://github.com/zgeoff/tools/tree/main/packages/kysely-bun-sqlite).
- Hold the state in ordinary tables, and write an event row in the same transaction as each change,
  as [this example](./references/event-in-transaction.md) shows. Write the event only for a change
  that happened. Add a check, such as a trigger, that flags a write to a logged table that no event
  in its transaction describes. When the event log is the product, such as a store of facts that
  other services replay, make every table a projection the log rebuilds.
- Give each kind of fact one write path that every flow calls.
- Derive a status from the facts when you can. Store one only as
  [State](../code-style/references/state-and-processes.md#state) in code-style says.
- Number each migration, run migrations forward only, and never edit a released one.
- Generate the row types from the migrations, and fail the type check when a module's view of a
  table drifts.
- Hand an outside reader a file, such as `status.json`, only as a projection the service writes.

## Where tests plug in

- Build the test app on the same composition root, through a helper such as `startTestServer`. Pass
  in a fake for each port whose system can't run in a test, and keep the real database and the
  adapters that MSW answers, as the [testing](../testing/SKILL.md) skill says.
- In an app repo, put a shared harness under `testing/`, and keep a port's fake in its module's
  `src/test-utils/`, even when shared.
- Give each port one shared contract suite in the owning module's `src/test-utils/`, and run it
  against both the fake and every real adapter.
- Never import a test helper from production code. Enforce this with `zgeoff/import-zones` edges
  that allow `**/test-utils/**` and `testing/` packages only from test code: test files, helpers in
  `**/test-utils/**`, the test preload and `testing/` itself.

## Generated code

- Generate derived code with a script, commit the output, and keep a test that fails when it is
  stale.
