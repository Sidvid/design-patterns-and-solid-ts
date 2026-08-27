# 🔀 CQRS (Command Query Responsibility Segregation)

> **One-liner:** Writing and reading are different jobs — stop forcing
> one model to do both.

---

## 📌 The Problem — one model serving two very different needs

```ts
class OrderService {
  placeOrder(order) { ... }              // needs: validation, business rules
  getOrderSummaryForDashboard(id) { ... } // needs: speed, joins, formatting
}
```

Writes care about **correctness** (validation, invariants, business
rules). Reads care about **speed and shape** (pre-joined, denormalized,
formatted for display). Cramming both into one model means compromises
on both sides.

---

## ✅ The Fix — split into a Command side and a Query side

```
              WRITE PATH                              READ PATH
                                                          
┌─────────────────────────┐             ┌─────────────────────────┐
│  PlaceOrderCommand         │             │  GetOrderSummaryQuery      │
│  (userId, total, ...)      │             │  (just an orderId)          │
└────────────┬──────────────┘             └────────────┬──────────────┘
             ▼                                          ▼
┌─────────────────────────┐             ┌─────────────────────────┐
│ PlaceOrderCommandHandler   │             │ GetOrderSummaryQueryHandler │
│  - validates business rules │             │  - just fetches & returns    │
│  - writes to WRITE model     │             │  - no business logic          │
└────────────┬──────────────┘             └────────────▲──────────────┘
             ▼                                          │
   ┌───────────────────┐                     ┌───────────────────┐
   │   Write DB           │ ── sync/async ──▶ │   Read DB (denormalized)│
   │  (normalized,          │      updates      │  (fast, pre-joined,      │
   │   source of truth)     │                    │   shaped for display)   │
   └───────────────────┘                     └───────────────────┘
```

Commands **change state** and return nothing (or just success/failure).
Queries **fetch state** and never change anything. Neither side has to
compromise for the other's needs.

---

## 🧠 The read model can look completely different

```
Write model (normalized):        Read model (denormalized, for display):

Order { id, userId, total }      OrderSummaryView {
User { id, name }                  orderId,
                                    customerName,      ← pre-joined
                                    totalFormatted,    ← pre-formatted "$149.50"
                                    status
                                  }
```

The read side can even live in a **different database technology**
entirely — Postgres for writes, Elasticsearch/Redis for reads — chosen
purely for query speed.

---

## ⚠️ Eventual consistency — the tradeoff

```
1. Command writes to WRITE db      → instantly consistent
2. Read model updates (often async, via an event)
3. Query reads from READ db        → might be MILLISECONDS stale
```

If write and read use the *same* database, you can skip this concern
entirely — a lightweight CQRS (separate command/query *classes*, same
DB, shown in the code here) gets you clarity without eventual
consistency headaches.

---

## ✅ When to use

- Read and write workloads have very different shapes or scaling needs
  (read-heavy dashboards vs. write-heavy transactional core)
- Complex business validation belongs on writes, but reads just need
  fast, flat, display-ready data
- You're already using Event Sourcing (CQRS pairs naturally with it)

## ❌ When it's overkill

- Simple CRUD apps where reads and writes are roughly symmetric — full
  CQRS with separate databases adds real operational complexity
  (synchronization, eventual consistency, more moving parts)

---

## 🔗 Related patterns

- **Event Sourcing** — commonly paired with CQRS: write-side events are
  the source of truth, and read models are built ("projected") from them
- **Repository Pattern** — the write side often still uses repositories
  internally for the source-of-truth data store

---

## 🧵 See it in code

Full runnable example: [`cqrs.ts`](./cqrs.ts)
