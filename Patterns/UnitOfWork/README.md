# 📦 Unit of Work Pattern

> **One-liner:** Stage every change from a business operation, then commit
> — or roll back — all of it together, as one atomic unit.

---

## 📌 The Problem — partial failure leaves inconsistent data

```ts
orderRepo.save(order);        // ✅ succeeds — order now exists
inventoryRepo.save(item);     // ❌ fails (network blip / DB error)

// Now you have an order in the DB with NO matching inventory decrement.
// There's no automatic way to undo the order save. Data is inconsistent.
```

Multiple repositories, each committing independently, means a failure
partway through leaves the system in a half-done state.

---

## ✅ The Fix — stage everything, commit as one transaction

```
        ┌───────────────────────┐
        │       OrderService       │
        │  placeOrder(order, item) │
        └────────────┬─────────────┘
                      │ registers changes (doesn't write yet!)
                      ▼
        ┌───────────────────────┐
        │      UnitOfWork          │
        │                           │
        │  newOrders: []            │  ← staged, not yet persisted
        │  updatedInventory: []      │  ← staged, not yet persisted
        │                           │
        │  commit() {                │
        │    BEGIN TRANSACTION        │
        │    write all staged changes │
        │    COMMIT (or ROLLBACK)     │
        │  }                          │
        └───────────────────────┘
```

Nothing actually hits the database until `commit()` runs — and when it
does, **every staged change succeeds together, or none of them do.**

---

## 🔁 The flow

```
1. uow.registerNewOrder(order)             — staged, not written
2. uow.registerInventoryUpdate(item)        — staged, not written
3. uow.commit()
      │
      ├─ BEGIN TRANSACTION
      ├─ INSERT order            ─┐
      ├─ UPDATE inventory         ├── all-or-nothing
      └─ COMMIT (or ROLLBACK) ────┘
```

If step 3's inventory write fails, the order insert is rolled back too —
you never end up with one without the other.

---

## 🧠 Real-world analogy

```
 🛒 Online checkout with multiple items in a cart

 You don't want: charge the card ✅, but fail to reserve stock ❌
 You want:       charge AND reserve happen together, or NEITHER happens
```

---

## 🔌 In real apps

`commit()` typically wraps an actual database transaction:

```ts
await prisma.$transaction(async (tx) => {
  await tx.order.create({ data: order });
  await tx.inventory.update({ where: { id }, data: { quantity } });
});
```

The Unit of Work is the pattern *name* for this "stage changes, commit as
one transaction" idea — regardless of which ORM/driver implements the
actual transaction mechanics underneath.

---

## ✅ When to use

- A business operation touches multiple repositories/tables and they must
  succeed or fail together
- You want to avoid manually managing `BEGIN`/`COMMIT`/`ROLLBACK` in every
  service method

## ❌ When it's overkill

- Single-repository, single-write operations — no coordination needed,
  just save directly
- Your ORM already gives you a clean per-operation transaction API you
  use directly without needing an extra abstraction layer

---

## 🔗 Related patterns

- **Repository Pattern** — Unit of Work coordinates changes ACROSS one or
  more repositories
- **Service Layer Pattern** — typically the one creating/using a Unit of
  Work per business operation
- **Saga Pattern** — the distributed-systems answer to the same problem
  when the "transaction" spans multiple services/databases and a real
  ACID transaction isn't possible

---

## 🧵 See it in code

Full runnable example: [`unit-of-work.ts`](./unit-of-work.ts)
