# 👀 Observer Pattern

> **One-liner:** When something happens, automatically tell everyone who
> cares — without knowing who they are.

---

## 📌 The Problem

```ts
placeOrder(orderId, total) {
  sendConfirmationEmail(orderId);   // 🚨
  reduceInventory(orderId);         // 🚨
  logAnalyticsEvent(orderId, total);// 🚨
  // every new "side effect" of placing an order = editing this method
}
```

`placeOrder` becomes a dumping ground for every reaction to the event,
and it's tightly coupled to all of them.

---

## ✅ The Fix — subject broadcasts, observers react independently

```
                     ┌─────────────────────┐
                     │     OrderSubject      │
                     │  observers: []         │
                     │  subscribe(observer)   │
                     │  placeOrder(id, total) │ ── notifies all observers
                     └──────────┬────────────┘
                                │  "order placed!" (broadcast)
           ┌─────────────────────┼─────────────────────┐
           ▼                     ▼                     ▼
 ┌───────────────────┐ ┌───────────────────┐ ┌────────────────────┐
 │ EmailNotifierObs.  │ │ InventoryObserver   │ │ AnalyticsObserver    │
 │  send email         │ │  reduce stock        │ │  log event            │
 └───────────────────┘ └───────────────────┘ └────────────────────┘
```

`OrderSubject` just loops through its observer list and calls
`onOrderPlaced()` on each. It has **no idea** what any of them actually
do.

---

## 🔁 Subscribing / unsubscribing

```
subject.subscribe(emailObserver)
subject.subscribe(inventoryObserver)
subject.subscribe(analyticsObserver)

subject.placeOrder("order-1", 250)
   → fires all 3 observers

subject.unsubscribe(inventoryObserver)

subject.placeOrder("order-2", 99)
   → fires only 2 observers (email + analytics)
```

Observers can be added/removed dynamically — the subject's core logic
never changes.

---

## 🧠 You already use this pattern daily

```
DOM:           element.addEventListener("click", handler)
Node.js:       emitter.on("data", handler)
RxJS:          observable.subscribe(handler)
React:         useEffect(() => {...}, [dependency])  ← reacts to change
```

All of these are Observer under the hood: *"notify me when X happens,
and I'll decide what to do."*

---

## ✅ When to use

- One event needs to trigger multiple independent reactions
- You want to add new reactions without modifying the event source
- Building any kind of event system, UI reactivity, or webhook dispatcher

## ❌ When it's overkill

- Only one thing ever needs to react — just call it directly
- The "notification" needs guaranteed delivery / retries / persistence
  across process restarts — that's a job for a real message queue /
  **Pub/Sub** pattern instead, not an in-memory Observer list

---

## 🔗 Related patterns

- **Pub/Sub** — Observer's distributed cousin: instead of subject holding
  direct references to observers, a broker sits in between, allowing
  publishers/subscribers to live in different processes/services entirely
- **Event-Driven Architecture** — Observer is the in-process building
  block; EDA is the same idea applied system-wide
- **Mediator Pattern** *(not covered here)* — centralizes communication
  between objects, similar spirit but different structure

---

## 🧵 See it in code

Full runnable example: [`observer.ts`](./observer.ts)
