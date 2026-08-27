# 🕸️ Event-Driven Architecture (EDA)

> **One-liner:** Services don't call each other directly — they react to
> things that already happened.

---

## 📌 The Problem — the brittle call chain

```ts
async function placeOrder(order) {
  await inventoryService.reserveStock(order);   // 🚨 direct call
  await paymentService.charge(order);           // 🚨 direct call
  await shippingService.scheduleDelivery(order); // 🚨 direct call
  await notificationService.notify(order);      // 🚨 direct call
  await analyticsService.record(order);         // 🚨 direct call
}
```

`OrderService` needs to know about, import, and call FIVE other services
directly. Adding a sixth means editing this function again. If
`shippingService` is slow, the whole chain is slow. If it goes down, the
whole chain breaks.

---

## ✅ The Fix — react to events, don't call directly

```
  OrderService
       │  emits
       ▼
 ┌───────────────┐
 │  OrderPlaced     │───────────────────────────────┐
 └───────────────┘                                  │
       │  reacted to by                              │  reacted to by
       ▼                                              ▼
┌────────────────────┐                      ┌────────────────────┐
│  InventoryService     │                      │  AnalyticsService     │
│  reserves stock, emits │                      │  (independent, off     │
│  StockReserved          │                      │   to the side)          │
└──────────┬──────────┘                      └────────────────────┘
           ▼
    ┌───────────────┐
    │ StockReserved    │
    └───────────────┘
           │  reacted to by
           ▼
   ┌────────────────────┐
   │   PaymentService       │
   │  charges, emits         │
   │  PaymentCompleted        │
   └──────────┬──────────┘
              ▼
      ┌───────────────────┐
      │  PaymentCompleted     │
      └───────────────────┘
              │  reacted to by BOTH, independently
    ┌──────────┴──────────┐
    ▼                     ▼
┌────────────────┐  ┌───────────────────────┐
│ ShippingService   │  │  NotificationService     │
└────────────────┘  └───────────────────────┘
```

`OrderService` only ever does ONE thing: emit `OrderPlaced`. It has no
idea Inventory, Payment, Shipping, Notification, or Analytics even exist.

---

## 🧠 This chapter is really a remix of earlier patterns

| Piece of the picture | Pattern that explains it |
|---|---|
| One event, many independent reactors | **Pub/Sub** |
| Never losing an event, even on a crash | **Outbox Pattern** |
| A chain of services each reacting to the previous one's event | **Saga (choreography style)** |
| Read side built from a stream of facts | **Event Sourcing** (if you go further and persist the events themselves as the source of truth) |

Event-Driven Architecture is less "one more pattern to memorize" and
more "the payoff for combining Pub/Sub + Outbox + choreographed Sagas at
the whole-system level."

---

## ⚖️ The real tradeoff

```
✅ Gained:                          ⚠️ Paid for:

- Services deploy/scale             - Tracing "what happened when I
  independently                       placed order X" now means
- Adding a new reactor = zero          following events across MANY
  changes to existing services          services, not reading one function
- No single point of failure         - Eventual consistency: Shipping
  chaining every step together         might react a few ms/seconds
                                        after Payment completed, not
                                        instantly in the same call
```

This is the fundamental EDA tradeoff: **decoupling in exchange for
harder-to-trace, eventually-consistent flows.** Distributed tracing tools
(correlation IDs threaded through every event) exist specifically to
tame the debugging side of this tradeoff.

---

## ✅ When to use

- Microservices that need to stay independently deployable and scalable
- Workflows naturally modeled as "when X happens, do Y" across team/service
  boundaries
- Systems where new features often mean "add one more reaction to an
  existing event" rather than "modify a core service"

## ❌ When it's overkill

- A monolith or small system where a direct function call chain is easy
  to read, trace, and reason about
- Workflows that need strict, synchronous, immediately-consistent results
  (the caller needs to know the *final* outcome before responding)

---

## 🔗 Related patterns

- **Pub/Sub** — the broadcast mechanism this architecture runs on
- **Outbox Pattern** — makes each event's publication reliable
- **Saga Pattern** — the choreographed, multi-step workflow style shown
  here is one of the two main Saga coordination styles
- **Message Queue** — often the underlying transport for point-to-point
  parts of an event-driven system
- **CQRS / Event Sourcing** — natural extensions once events become the
  system's backbone rather than just a broadcasting mechanism

---

## 🧵 See it in code

Full runnable example: [`event-driven-architecture.ts`](./event-driven-architecture.ts)

---

## 🎓 You've now covered all 30 patterns in this series

```
Must-learn (10):        DI · Factory · Strategy · Repository ·
                         Service Layer · Adapter · Observer ·
                         Decorator · Facade · Builder

Production backend (8): Singleton · Proxy · Chain of Responsibility ·
                         Command · Template Method · State ·
                         Specification · Unit of Work

Distributed systems (12): CQRS · Event Sourcing · Saga · Outbox ·
                         Circuit Breaker · Retry · Bulkhead ·
                         Rate Limiter · Cache-Aside · Pub/Sub ·
                         Message Queue · Event-Driven Architecture
```

Revisit any folder's README + `.ts` file whenever you need a refresher —
each one is self-contained and runnable on its own.
