# An event in the same transaction

Here, one transaction voids an invoice and records why. Write the event only after the change
happened, and return the expected failure as a value.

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
