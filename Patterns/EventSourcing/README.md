# 📜 Event Sourcing

> **One-liner:** Don't store *what things are* — store *everything that
> happened*, and derive "what things are" from that history.

---

## 📌 The Problem — traditional storage overwrites history

```
Traditional CRUD row:

  accounts table
  ┌────────────┬─────────┐
  │ accountId   │ balance   │
  ├────────────┼─────────┤
  │ acc-1        │ 120        │   ← only the CURRENT value survives
  └────────────┴─────────┘

  The fact that the balance was ever $100, or $150 for a moment, is GONE.
  UPDATE overwrote it. No audit trail, no "how did we get here?".
```

---

## ✅ The Fix — store the sequence of events, not the end result

```
   EVENT STORE (append-only log — the SOURCE OF TRUTH)

   ┌───────────────────────────────────────────────────────────┐
   │ 1. AccountOpened      { accountId: acc-1 }                    │
   │ 2. MoneyDeposited     { amount: 100 }                          │
   │ 3. MoneyDeposited     { amount: 50 }                           │
   │ 4. MoneyWithdrawn     { amount: 30 }                           │
   └───────────────────────────────────────────────────────────┘
                              │
                              │  replay() folds events → current state
                              ▼
                 ┌─────────────────────────┐
                 │  balance = 0 + 100 + 50 - 30 │
                 │        = 120                  │
                 └─────────────────────────┘
```

The balance isn't stored anywhere as a number you can overwrite — it's
**computed** by replaying every event, every time.

---

## ⏳ The superpower: time travel

```
replay(all 4 events)              → balance = 120  (current state)
replay(just events 1–2)           → balance = 100  (state after 1st deposit)
replay(just event 1)              → balance = 0    (state right after opening)
```

Because nothing is ever overwritten, you can reconstruct the exact state
of the system **at any point in its history** — invaluable for debugging
("why is this balance wrong? replay and watch it drift"), compliance,
and financial audit trails.

---

## 🧠 Events are FACTS, named in the past tense

```
✅ AccountOpened          (a fact — it happened)
✅ MoneyDeposited          (a fact — it happened)
❌ OpenAccount              (a command — hasn't happened yet)
❌ DepositMoney              (a command — hasn't happened yet)
```

Commands *request* a change; Events *record* that a change already
occurred. Event Sourcing stores the latter, permanently, and never edits
or deletes them.

---

## ⚠️ The tradeoffs

```
Problem: replaying THOUSANDS of events every time you need "current
         state" gets slow.
Fix:     periodic SNAPSHOTS — save the computed state every N events,
         then only replay events AFTER the last snapshot.

Problem: "find all accounts with balance > $1000" is awkward to ask
         directly of a raw event log.
Fix:     build a separate READ MODEL (a projection) from the events,
         optimized for queries — this is exactly why Event Sourcing is
         so often paired with CQRS.
```

---

## ✅ When to use

- Financial systems, audit-heavy domains, anything where "what exactly
  happened and when" matters as much as the current value
- You need reliable replay/debugging of exactly how a bug or bad state
  occurred
- Undo/redo or "as of a point in time" views are a real requirement

## ❌ When it's overkill

- Simple CRUD apps with no audit/compliance/time-travel requirement —
  the added complexity (replay logic, snapshots, eventual read models)
  isn't worth it

---

## 🔗 Related patterns

- **CQRS** — near-inseparable partner: events are the write-side source
  of truth, and read models are projected from them for fast queries
- **Outbox Pattern** — solves the related problem of reliably publishing
  events to *other* services after a local write
- **Command Pattern** — commands (requests to change something) are what
  typically get validated and turned into events (facts that changed)

---

## 🧵 See it in code

Full runnable example: [`event-sourcing.ts`](./event-sourcing.ts)
