# 5️⃣ Dependency Inversion Principle (DIP)

> **One-liner:** Business logic shouldn't depend on implementation
> details — both should depend on an abstraction in between.

---

## 📌 The Problem — high-level policy welded to a low-level detail

```
        HIGH-LEVEL (business policy)         LOW-LEVEL (implementation detail)

        ┌───────────────────────┐          ┌───────────────────────────┐
        │   CheckoutServiceBad      │ ───────▶ │  StripePaymentServiceBad     │
        │  "the policy of              │  new()   │  "a specific SDK               │
        │   checking out"               │          │   integration"                   │
        └───────────────────────┘          └───────────────────────────┘

        Direction of dependency: HIGH-LEVEL depends DOWNWARD on LOW-LEVEL.
```

Want PayPal too? Want to unit-test checkout without hitting Stripe's real
API? You can't — the important business policy (`CheckoutServiceBad`) is
permanently welded to one specific vendor's SDK.

---

## ✅ The Fix — invert the dependency through an abstraction

```
                    ┌───────────────────────┐
                    │      PaymentMethod         │   <-- the abstraction
                    │       pay(amount)            │        (owned by the
                    └───────────▲───────────────┘         business policy,
                                 │ implements                not by any SDK)
                ┌─────────────────┼─────────────────┐
                ▼                                    ▼
      ┌───────────────┐                    ┌───────────────┐
      │  CardPayment       │                    │  PayPalPayment    │   ← LOW-LEVEL
      └───────────────┘                    └───────────────┘        details

                          used by (injected)
                                 │
                                 ▼
                    ┌───────────────────────┐
                    │     CheckoutService         │   ← HIGH-LEVEL policy
                    │  constructor(paymentMethod)   │
                    └───────────────────────┘

        Direction of dependency: BOTH sides point UPWARD at the abstraction.
```

Neither `CheckoutService` nor `CardPayment` depends on the other
directly anymore — they both depend on `PaymentMethod`. That's the
"inversion": the low-level detail now depends on an abstraction that
sits conceptually on the high-level side, instead of the high-level
policy depending on the low-level detail.

---

## 🔁 Same policy, any provider — even a fake

```ts
new CheckoutService(new CardPayment())    → real card charge
new CheckoutService(new PayPalPayment())  → real PayPal charge
new CheckoutService(new FakePayment())    → no real charge, just records it
```

`CheckoutService.checkout()` is IDENTICAL in all three cases — it never
changes, never knows which one it got.

---

## 🧠 DIP vs Dependency Injection — principle vs technique

| | Dependency Inversion Principle | Dependency Injection |
|---|---|---|
| What it is | A design **principle**: depend on abstractions, not concretions | A **technique**: pass the concrete implementation in from outside (usually via constructor) |
| Answers | "What should my code depend on?" | "How does the concrete object actually get there?" |

DIP tells you *what to depend on* (an interface). DI is *how* the actual
object gets handed to you (constructor/setter/property injection). They
show up together constantly, but they're not the same thing.

---

## ✅ When to apply

- Any class that talks to something external or swappable: a database, a
  payment provider, an email service, a third-party API
- You want to unit-test business logic without hitting real
  infrastructure

## ❌ When it's overkill

- A dependency will realistically never change and never need faking in
  tests (e.g. `Math`, a pure utility function) — introducing an interface
  purely for DIP's sake with no real second implementation adds ceremony
  without payoff

---

## 🔗 Related patterns

- **Dependency Injection** — the mechanism that makes DIP practical (see
  the `Patterns/DI` folder for the full breakdown)
- **Repository Pattern** — DIP applied specifically to data access
- **Strategy Pattern** — DIP applied specifically to interchangeable
  algorithms/behaviors

---

## 🧵 See it in code

Full runnable example: [`dependency-inversion.ts`](./dependency-inversion.ts)
