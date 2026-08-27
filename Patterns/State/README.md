# 🚦 State Pattern

> **One-liner:** Give each state of an object its own class, so behavior
> changes automatically as the state changes.

---

## 📌 The Problem — the status if/else minefield

```ts
pay() {
  if (this.status === "pending") { charge(); this.status = "paid"; }
  else if (this.status === "paid") { console.log("already paid"); }
  else if (this.status === "shipped") { console.log("already paid+shipped"); }
  else if (this.status === "cancelled") { console.log("cancelled, can't pay"); }
}
// ...now repeat a near-identical if/else chain inside ship(), cancel()...
```

Every action × every status = another branch. Add one new status and you
have to hunt down and update every method.

---

## ✅ The Fix — one class per state

```
                    ┌──────────────────────┐
                    │      OrderState         │   <-- interface
                    │  pay() ship() cancel()   │
                    └───────────▲──────────────┘
                                 │ implements
     ┌─────────────────┬─────────────────┬─────────────────┐
     ▼                 ▼                 ▼                 ▼
┌──────────────┐┌──────────────┐┌───────────────┐┌───────────────────┐
│ PendingState  ││  PaidState    ││ ShippedState    ││ CancelledState       │
│ pay()→Paid     ││ ship()→Shipped││ (all actions      ││ (all actions          │
│ cancel()→Canc. ││ cancel()→Canc.││  rejected)         ││  rejected)             │
└──────────────┘└──────────────┘└───────────────┘└───────────────────┘
```

`OrderContext` just delegates: `this.state.pay()`. Each state class only
implements what makes sense *for that state* — `ShippedState.pay()`
simply says "already paid," no giant conditional required.

---

## 🔁 States transition themselves

```
order.ship()     → PendingState.ship() → "cannot ship, not paid" (stays Pending)
order.pay()      → PendingState.pay()  → order.setState(new PaidState(order))
order.ship()     → PaidState.ship()    → order.setState(new ShippedState(order))
order.cancel()   → ShippedState.cancel() → "cannot cancel, already shipped"
```

```
   [Pending] ──pay()──▶ [Paid] ──ship()──▶ [Shipped]
       │                   │
    cancel()            cancel()
       ▼                   ▼
  [Cancelled]         [Cancelled]
```

Each state object knows exactly which transitions are legal *from
itself* — illegal ones are simply rejected with a clear message, never
silently allowed.

---

## 🧠 State vs Strategy — same shape, different intent

| | State | Strategy |
|---|---|---|
| Who picks the implementation | The object transitions itself (`setState`) | Caller chooses explicitly from outside |
| Awareness between implementations | States often know about each other (Pending knows about Paid) | Strategies are usually unaware of each other |
| Changes over time? | Yes — that's the whole point (a state machine) | Not necessarily — could stay fixed for the object's lifetime |

---

## ✅ When to use

- An object's behavior depends heavily on its current status/phase
  (orders, workflow approvals, connection states, game character states)
- You're fighting a growing `if (status === ...)` chain repeated across
  multiple methods

## ❌ When it's overkill

- Only 2 states with trivial differences — a boolean flag and a couple of
  `if`s is simpler
- States never actually change once set

---

## 🔗 Related patterns

- **Strategy Pattern** — structural twin, different intent (see table)
- **Saga Pattern** — a distributed-systems relative: coordinates a
  multi-step process across services, often implemented as a state
  machine of its own

---

## 🧵 See it in code

Full runnable example: [`state.ts`](./state.ts)
