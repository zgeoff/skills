# An event in the same transaction

Void an invoice and record why in one transaction. Write the event only after the change happened,
and return the expected failure as a value. Read [SKILL.md](../SKILL.md#data-and-state) first.

```ts
return withWriteTransaction(db, async (tx) => {
  const voided = await tx
    .updateTable('invoices')
    .set({ voidedAt: nowMs })
    .where('id', '=', invoiceID)
    .executeTakeFirst();

  if (voided.numUpdatedRows === 0n) {
    return { kind: 'not-found' } as const;
  }

  await writeEvent(tx, { kind: 'invoice-voided', invoiceID, reason });

  return { kind: 'voided' } as const;
});
```
