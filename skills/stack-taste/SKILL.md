---
name: stack-taste
description:
  "The owner's test for choosing a runtime, framework, library or tool, with the choices that pass
  it and the ones that fail. Load it before you add a dependency, pick a framework or a database
  layer, or compare tools."
metadata:
  kind: rule-set
---

# Stack taste

## The test

Pick the minimal, well-designed abstraction for the job. Avoid both the broad framework that tries
to please everyone and the raw layer that leaves you to build everything. Check each candidate
against these:

- Pick a library that does one job, in one idiomatic way. When a library offers several ways to do
  the same thing, a codebase ends up using each of them, and agents make it worse.
- Prefer types that flow end to end by inference over types you write by hand.
- Prefer zero dependencies, or close to it. Count the runtime cost too: don't spend four times the
  memory for the same result.
- Prefer a design that learned from what earlier tools got wrong, with modern, functional patterns.
- Accept a small library that hasn't published in years. It may be finished. Ask for active
  maintenance only from a large library, such as a server framework or a database layer, because the
  platform under it keeps moving.
- Use something new when the payoff is clear, and pick interesting over safe. Experimental APIs are
  welcome. Check a new API against its current docs, because it may be newer than what you know.

## What passes

- Run on Bun, which is fast and lean, and use its built-ins where they're well judged, such as
  `bun:sqlite`.
- Serve with Elysia, and build the API with oRPC. Never hand-roll REST.
- Query SQL with Kysely, with `bun:sqlite` as the driver for SQLite. Use `bun:sqlite` directly only
  for a small store with a few statements.
- Build the frontend with TanStack Start and TanStack Query. Style it with Panda CSS, build
  components on Ark UI, and keep client state in zustand.
- Validate with zod, match with ts-pattern, and assert with tiny-invariant.
- Model a process that has states as an xstate machine.
- Build a CLI with gunshi, and log with logtape.
- Bundle a package with tsdown.
- Define infrastructure with Pulumi.
- Type-check with tsrs, and run the type-aware lint rules through `tsrs-lint`. Lint with oxlint and
  format with oxfmt.
- Find dead code with knip, and run git hooks with lefthook.

## What fails

- Avoid Next.js, Remix and React Router's framework mode. Each tries to please everyone, with
  several rendering modes, caching layers and a blurry line between server and client.
- Avoid TypeORM and Drizzle. Each offers several ways to query, and none of them is good.
- Use a raw database driver only for low-level work. Anywhere else, it leaves you to build what
  Kysely does well.
