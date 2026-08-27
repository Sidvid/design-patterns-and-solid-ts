# 🏛️ Facade Pattern

> **One-liner:** One simple front door in front of a messy, complicated
> building.

---

## 📌 The Problem

To place an order, a caller would otherwise need to know about — and
correctly sequence — FOUR separate subsystems:

```
caller
  ├── inventory.checkStock(itemId)
  ├── payment.authorize(userId, amount)
  ├── inventory.reserveStock(itemId)
  ├── payment.capture(userId, amount)
  ├── shipping.createShipment(itemId, address)
  └── notifications.notifyOrderConfirmed(userId, trackingId)
```

Every caller (controller, CLI, test, cron job) has to reproduce this
exact sequence correctly, in order, forever. Miss a step or reorder it
and you get bugs.

---

## ✅ The Fix — one entry point hides the complexity

```
                    caller
                      │
                      │  placeOrder(userId, itemId, amount, address)
                      ▼
        ┌───────────────────────────────┐
        │          OrderFacade            │  ← the ONE simple entry point
        └───────────────┬─────────────────┘
                         │  coordinates internally
      ┌──────────────────┼──────────────────┬──────────────────┐
      ▼                  ▼                  ▼                  ▼
┌─────────────┐  ┌─────────────┐   ┌──────────────┐   ┌──────────────────┐
│ Inventory     │  │  Payment      │   │  Shipping      │   │  Notification      │
│ Service       │  │  Service      │   │  Service       │   │  Service           │
└─────────────┘  └─────────────┘   └──────────────┘   └──────────────────┘
```

The caller now says one thing: *"place this order"*. All the
coordination — check stock, authorize, reserve, capture, ship, notify —
happens **inside** the facade, invisible to the outside.

---

## 🧠 Real-world analogy

```
 🏨 Hotel concierge desk
    "I'd like dinner reservations, a taxi, and theatre tickets."

 You don't call the restaurant, cab company, and box office yourself —
 the concierge (facade) coordinates all three behind one simple request.
```

---

## ✅ When to use

- A subsystem has many classes/steps that are almost always used together
  in the same sequence
- You want to give new team members (or other services) a simple API
  without them needing to learn the whole subsystem
- Wrapping a complex third-party library/SDK with a simpler internal API

## ❌ When it's overkill

- The subsystem is already simple (one or two calls) — a facade adds an
  unnecessary layer
- Callers genuinely need fine-grained control over each subsystem step
  independently (a facade that hides too much can become a bottleneck)

---

## 🔗 Related patterns

- **Service Layer Pattern** — very close cousin; a service layer is
  usually also a facade over your domain logic/repositories
- **Adapter Pattern** — Adapter changes an interface to match what's
  expected; Facade simplifies/unifies access to multiple interfaces
- **Mediator Pattern** *(not covered here)* — similar "coordination hub"
  feel, but Mediator focuses on communication *between* peer objects

---

## 🧵 See it in code

Full runnable example: [`facade.ts`](./facade.ts)
