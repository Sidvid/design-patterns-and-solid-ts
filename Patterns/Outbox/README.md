# 📤 Outbox Pattern

> **One-liner:** Save your data AND the "notify everyone" event in the
> same breath — so you never lose one while the other succeeds.

---

## 📌 The Problem — the dual-write race condition

```ts
await db.save(order);              // ✅ succeeds — order is saved
await messageBroker.publish(...);  // ❌ broker is down / network blip

// Result: the order exists in YOUR database, but no other service
// (shipping, notifications, analytics) ever finds out. Silent data loss.
```

Two separate systems (your DB, the message broker) can't be updated
atomically with a normal transaction — one can succeed while the other
fails.

---

## ✅ The Fix — write the event as a row, in the SAME transaction

```
              ONE local database, ONE local transaction
        ┌──────────────────────────────────────────────┐
        │  BEGIN TRANSACTION                                │
        │                                                    │
        │   orders table          outbox table                │
        │  ┌───────────┐        ┌─────────────────────┐    │
        │  │ order-1     │        │ evt-1: "OrderPlaced"    │    │
        │  │ total: 199   │        │ published: false          │    │
        │  └───────────┘        └─────────────────────┘    │
        │                                                    │
        │  COMMIT  (both rows saved together, or NEITHER is)  │
        └──────────────────────────────────────────────┘
```

Because both tables live in the **same physical database**, a normal
ACID transaction guarantees: either the order AND the outbox event both
get saved, or neither does. No distributed transaction required.

---

## 🚚 The Outbox Relay — a separate, patient publisher

```
        ┌───────────────────┐
        │   OutboxRelay          │  (runs on a loop / schedule)
        │                        │
        │  1. read unpublished    │──▶  outbox table
        │     rows                │
        │  2. publish to broker   │──▶  message broker (Kafka/SQS/RabbitMQ)
        │  3. mark row published  │──▶  outbox table
        └───────────────────┘
```

```
relay.processOnce()
  → finds evt-1 (unpublished)
  → publishes "OrderPlaced" to broker  ✅
  → marks evt-1 as published
```

If the broker is down during step 2, the row simply **stays
unpublished** — the next poll retries it. Nothing is ever silently lost.

---

## 🧠 Why not just publish directly and retry on failure?

```
Publish-then-retry (fragile):        Outbox (durable):

if publish fails, retry in-memory    the "need to publish" fact is a
   → but if the PROCESS CRASHES         durable DATABASE ROW
     before the retry, the event         → survives crashes, restarts,
     is gone forever                        deploys — it's just sitting
                                             there until marked published
```

The outbox row is durable, transactional proof that "this event needs to
go out" — independent of whether the process publishing it happens to
stay alive.

---

## ✅ When to use

- Any time a service must both persist data AND notify other
  services/systems about it (near-universal in event-driven
  microservices)
- Implementing reliable choreography-style Sagas
- Ensuring "at-least-once" event delivery without losing events on crash

## ❌ When it's overkill

- A monolith with no other services that need to know about the change —
  just save the data, no publishing needed
- You already have a transactional outbox built into your infrastructure
  (some managed platforms provide this natively)

---

## 🔗 Related patterns

- **Event-Driven Architecture** — Outbox is the reliability mechanism
  that makes publishing events from a service trustworthy
- **Saga Pattern** — choreography-style sagas depend on Outbox to
  reliably trigger each next step via events
- **Message Queue / Pub/Sub** — the broker that the Outbox Relay
  ultimately publishes into

---

## 🧵 See it in code

Full runnable example: [`outbox.ts`](./outbox.ts)
