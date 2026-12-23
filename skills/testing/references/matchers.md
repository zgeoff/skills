# Matchers

Pick a matcher by the kind of value it checks. The jest-extended matchers reach Bun through the
`@zgeoff/bun-test-extended` package. When the package isn't set up yet:

- When a matcher throws `TypeError` at run time, put the package at the start of the `preload` array
  of `bunfig.toml`. A preload file listed before it that calls a matcher at load time, such as
  `expect.toBeOneOf`, throws that `TypeError`. The
  [package README](https://github.com/zgeoff/tools/tree/main/packages/bun-test-extended) gives the
  `preload` entry.
- When `tsc` reports a matcher as unknown, add the package to `compilerOptions.types` in
  `tsconfig.json`.

| Value             | Matcher                           |
| ----------------- | --------------------------------- |
| Array             | `toIncludeAllMembers`             |
| Array             | `toIncludeSameMembers`            |
| Array             | `toIncludeAllPartialMembers`      |
| Array             | `toPartiallyContain`              |
| Array             | `toSatisfyAll`                    |
| Object            | `toContainEntry`                  |
| Object            | `toContainEntries`                |
| Object            | `toContainAllKeys`                |
| Object            | `toBeFrozen`                      |
| String            | `toStartWith`                     |
| String            | `toEndWith`                       |
| String            | `toInclude`                       |
| String            | `toEqualCaseInsensitive`          |
| String            | `toEqualIgnoringWhitespace`       |
| Number            | `toBeWithin`                      |
| Any value         | `toBeNil`                         |
| Any value         | `toBeOneOf`                       |
| Any value         | `toSatisfy`                       |
| Any value         | `toBeEmpty`                       |
| Date              | `toBeAfter`                       |
| Date              | `toBeBefore`                      |
| Date              | `toBeBetween`                     |
| Date              | `toBeValidDate`                   |
| Mock              | `toHaveBeenCalledOnce`            |
| Mock              | `toHaveBeenCalledExactlyOnceWith` |
| Mock              | `toHaveBeenCalledBefore`          |
| Mock              | `toHaveBeenCalledAfter`           |
| Error and promise | `toThrowWithMessage`              |
| Error and promise | `toResolve`                       |
| Error and promise | `toReject`                        |

- Always `await` Bun's own `.rejects` and `.resolves`, `toThrow()` on an async function, and the
  package's `toResolve()` and `toReject()`. Each returns a promise. When the test doesn't await that
  promise, the code after it runs first, and the test can end before the check runs.
- For a field the test doesn't decide, put an asymmetric matcher in the value you pass to
  `toStrictEqual`, such as `status: expect.toBeOneOf(['open', 'held'])`.
- Pass `toPartiallyContain` an object, and `toIncludeAllPartialMembers` an array of objects. When
  you pass `expect.toStartWith('a')` in place of the object, either matcher matches any non-empty
  array. To find an element by a matcher, use `toContainEqual(expect.toStartWith('a'))`.

## A value that may be missing

When you assert on a field of a value that may be missing:

- With a matcher that passes on `undefined`, such as `toBeUndefined`, `toBeFalsy`, `toBeNil` or
  `.not.toBe('paid')`, write `invariant(value)` first, then assert on `value.field`. Otherwise the
  matcher passes, so `value?.field` hides a missing value.
- With any other matcher, assert on `value?.field`. A missing value fails that matcher.

To check that the value is absent, assert on it, with no `invariant`.
