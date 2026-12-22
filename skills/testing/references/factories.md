# Factories

Make a factory return plain data, and write no database row and no file in it. For stored state,
call the seeds of the module that creates the state, as [Stored state](../SKILL.md#stored-state)
says. Inside each seed, build the input with these factories.

## Writing a factory

- Keep the factory, with its own test file, in `src/test-utils/` of the package that defines the
  type. For a type from a third-party package, such as an SDK result, keep it in the package that
  wraps that package. When no package wraps it, keep it in the package whose tests use it. From
  another package, import the factory by package name, through the package's `"./test-utils/*"`
  export, with a `workspace:*` dev dependency.
- Name the file `build-mock-<type>.ts`, and export `buildMock<Type>` from it: `OrderLine` gets
  `build-mock-order-line.ts` and `buildMockOrderLine`.
- Take one argument of overrides. Return a complete value, with every optional field filled. Return
  the object literal itself, with no cast, so the return type checks each field:

  ```ts
  export function buildMockOrderLine(overrides: Partial<OrderLine> = {}): OrderLine {
    return {
      id: faker.string.uuid(),
      orderID: faker.string.uuid(),
      status: 'open',
      quantity: faker.number.int({ min: 1, max: 9 }),
      note: faker.lorem.sentence(),
      ...overrides,
    };
  }
  ```

- To leave an optional field out in a test, take it off the factory's result:
  `const { note, ...line } = buildMockOrderLine();`. The lint config allows the unused `note`, and
  `exactOptionalPropertyTypes` refuses an `undefined` override.
- Write one factory per type. For a variant, pass its overrides in the test, such as
  `buildMockInvoice({ status: 'paid' })`, so the reader sees them.
- In a package with a golden test, default every field of the package's own factories to a literal
  value. A golden test pins output in an inline snapshot or a committed file. One new faker call in
  any test file changes every faker value after it.
- Outside a package with a golden test, default a field to a `@faker-js/faker` value when no test
  depends on its value.
- Call `faker.seed()` with a fixed number in the [test preload](./cleanup.md#the-test-preload) of
  each package that uses faker, so a rerun of the same files gives the same values again.
- Default an enum or a discriminator to the value most tests need.
- Outside a package with a golden test, default each foreign key to a new `faker.string.uuid()`.
  Never require a parent.
- When the type is a class, return an instance in place of the object literal. Pass the merged
  fields to its constructor, so `toStrictEqual` against a real instance passes.
- Build a nested object with its own factory, and pass it the nested override. Never write merge
  code for a list field: an override replaces the whole list.

  ```ts
  type ShipmentOverrides = Partial<Omit<Shipment, 'address'>> & { address?: Partial<Address> };

  export function buildMockShipment(overrides: ShipmentOverrides = {}): Shipment {
    const { address, ...rest } = overrides;

    return {
      id: faker.string.uuid(),
      carrier: 'post',
      address: buildMockAddress(address),
      ...rest,
    };
  }
  ```

- When a record has one type for its database row and another for the API, write a factory for each
  type, such as `buildMockOrderLineRow` for `OrderLineRow` and `buildMockOrderLine` for `OrderLine`.

## A factory's own test

Put the test beside the factory, as `build-mock-<type>.test.ts`, with these 2 tests:

- `test('it builds a default order line', …)`, with the type's name in place of order line. Assert
  the whole shape with `toStrictEqual` and asymmetric matchers.
- `test('it applies overrides on top of the defaults', …)`.

Add one more test for each of these parts of the factory:

- a field that the factory works out from another field;
- a nested override that the factory passes to another factory, such as `address` in
  `buildMockShipment`.

Never add a test of faker's output, or a second test of the plain merge of overrides.
