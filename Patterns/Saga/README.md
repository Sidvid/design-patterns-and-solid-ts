# 🔄 Saga Pattern

> **One-liner:** No single transaction can span microservices — so undo
> manually, step by step, when something fails.

---

## 📌 The Problem — no ACID transaction across services

```
   PaymentService DB      InventoryService DB      ShippingService DB
   ┌───────────────┐     ┌───────────────┐        ┌───────────────┐
   │  its own DB     │     │  its own DB     │        │  its own DB     │
   └───────────────┘     └───────────────┘        └───────────────┘

   There is NO "BEGIN TRANSACTION ... COMMIT" that spans all three —
   they're independent services. If step 3 fails, steps 1 and 2 already
   permanently happened in their own databases.
```

---

## ✅ The Fix — a sequence of local transactions + compensating undos

```
  Step 1: Charge payment  ──✅──▶  Step 2: Reserve inventory ──✅──▶  Step 3: Schedule shipping ──❌──▶  FAILS
                                                                                     │
                          ◀────────────────── compensate in REVERSE order ──────────┘
                          │
        ┌──────────────────┴──────────────────┐
        ▼                                      ▼
  release inventory                     refund payment
  (compensates step 2)                  (compensates step 1)
```

Each forward step has a matching **compensating action** — not a real
rollback (impossible across separate databases), but a deliberate,
opposite operation that undoes its effect.

---

## 🧩 A saga step, concretely

```ts
{
  name: "Charge payment",
  action: () => paymentService.charge(userId, amount),
  compensate: () => paymentService.refund(userId, amount),
}
```

Every step MUST define both halves — you can't have a forward action
without knowing how to undo it if a later step fails.

---

## 🎭 Two ways to coordinate a saga

```
ORCHESTRATION (shown in the code)          CHOREOGRAPHY
┌─────────────────────┐                    No central coordinator —
│  SagaOrchestrator      │                    each service listens for
│  drives every step,     │                    events and reacts on its
│  in order, centrally     │                    own:
└──────────┬──────────┘
           │ tells each service what to do   PaymentCharged event
           ▼                                        │
   Payment → Inventory → Shipping                    ▼
                                              InventoryService reserves,
                                              then emits InventoryReserved
                                                        │
                                                        ▼
                                              ShippingService schedules...
```

Orchestration is easier to reason about (one place to read the whole
flow). Choreography is more decoupled but harder to trace end-to-end —
see **Event-Driven Architecture** / **Pub/Sub** for that style.

---

## 🧠 Real-world analogy

```
 ✈️ Booking a flight + hotel + rental car as one trip

 If the rental car booking fails, you don't want to be stuck having
 already paid for the flight and hotel — you cancel (compensate) those
 too, even though they were separate successful bookings.
```

---

## ✅ When to use

- A business process spans multiple services/databases with no shared
  transaction possible (classic microservices problem)
- Each step can be meaningfully "undone" by a compensating action

## ❌ When it's overkill

- Everything lives in one database — just use a real transaction (see
  **Unit of Work**) instead of building compensation logic by hand
- A step's effects genuinely CAN'T be undone (e.g. an email already sent)
  — sagas work best when compensations are realistic

---

## 🔗 Related patterns

- **Unit of Work** — the single-database answer to the same underlying
  problem ("make these changes succeed or fail together")
- **Outbox Pattern** — often used to reliably trigger the NEXT step of a
  saga via an event, even if the service crashes right after its local
  transaction
- **Event-Driven Architecture** — choreography-style sagas are built
  entirely on top of this

---

## 🧵 See it in code

Full runnable example: [`saga.ts`](./saga.ts)
