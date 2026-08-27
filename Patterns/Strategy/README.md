# ♟️ Strategy Pattern

> **One-liner:** Swap the *algorithm*, not the *class*.

---

## 📌 The Problem — the if/else explosion

```ts
checkout(price, discountType) {
  if (discountType === "none") { ... }
  else if (discountType === "percentage") { ... }
  else if (discountType === "flat") { ... }
  else if (discountType === "buyOneGetOne") { ... }
  // 🚨 every new discount = editing this function again
}
```

This violates the **Open/Closed Principle**: the class should be open for
extension, but closed for modification.

---

## ✅ The Fix — one interface, many interchangeable algorithms

```
                 ┌───────────────────────┐
                 │   DiscountStrategy     │   <-- shared interface
                 │  + applyDiscount(price)│
                 └───────────▲────────────┘
                              │ implements
        ┌─────────────────────┼─────────────────────┐
        ▼                     ▼                     ▼
┌───────────────┐   ┌───────────────────┐   ┌───────────────┐
│  NoDiscount    │   │ PercentageDiscount │   │ FlatDiscount  │
└───────────────┘   └───────────────────┘   └───────────────┘

                     "plugged into" ▼

                ┌────────────────────────┐
                │      ShoppingCart       │
                │  (holds a strategy,     │
                │   calls .applyDiscount) │
                └────────────────────────┘
```

`ShoppingCart` never asks "which discount is this?" — it just calls
`strategy.applyDiscount(price)` and trusts whichever strategy was handed
to it.

---

## 🔁 Runtime swapping

```
cart = new ShoppingCart(new NoDiscount())
cart.checkout(1000)              → 1000

cart.setStrategy(new PercentageDiscount(10))
cart.checkout(1000)              → 900

cart.setStrategy(new FlatDiscount(150))
cart.checkout(1000)              → 850
```

Same `ShoppingCart`, same `checkout()` method, completely different
behavior — because the *strategy object* changed, not the *cart's code*.

---

## 🧠 Strategy vs plain functions

In TypeScript/JS you could pass a plain function instead of a class:

```ts
type DiscountFn = (price: number) => number;
```

Strategy-as-class is worth it when the algorithm needs **its own state or
config** (like `PercentageDiscount(10)` carrying `percent`). For pure,
stateless logic, a function callback is a perfectly valid lightweight
Strategy.

---

## ✅ When to use

- Multiple ways to do the *same conceptual thing* (discount rules, sorting
  algorithms, pricing tiers, payment routing, compression algorithms)
- You want to add new behaviors without touching existing tested code
- The choice of algorithm should be configurable / swappable at runtime

## ❌ When it's overkill

- Only one algorithm exists and there's no realistic second one coming
- The "algorithm" is a single `if` with no growth potential

---

## 🔗 Related patterns

- **Factory Pattern** — often builds/picks *which* strategy to hand out
- **Dependency Injection** — strategies are commonly injected into the
  context class
- **State Pattern** — structurally identical to Strategy, but intent
  differs: State represents an object's internal state machine transitions;
  Strategy represents an interchangeable algorithm choice

---

## 🧵 See it in code

Full runnable example: [`strategy.ts`](./strategy.ts)
