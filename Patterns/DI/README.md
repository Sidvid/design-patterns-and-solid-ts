# 💉 Dependency Injection (DI)

> **One-liner:** Don't build your own dependencies — have them *handed to you*.

---

## 📌 The Problem

```
┌─────────────────────────────┐
│         UserService         │
│                              │
│   paymentService = new      │
│   StripePaymentService()  ◄─┼── hard-coded! welded together!
│                              │
└─────────────────────────────┘
```

If `UserService` creates its own `PaymentService` internally:

- ❌ You can't test it without hitting the *real* Stripe API
- ❌ You can't swap Stripe → PayPal without editing `UserService`
- ❌ Every class that needs payments re-implements the same wiring

---

## ✅ The Fix — Inject It From Outside

```
        ┌──────────────────────┐
        │   PaymentService     │   <-- interface / contract
        │   + charge(amount)   │
        └──────────▲───────────┘
                    │ implements
      ┌─────────────┼─────────────┐
      │             │             │
┌───────────┐ ┌───────────┐ ┌───────────┐
│  Stripe   │ │  PayPal   │ │   Fake    │
│  Service  │ │  Service  │ │ (for tests)│
└───────────┘ └───────────┘ └───────────┘

              injected into
                    │
                    ▼
        ┌──────────────────────┐
        │     UserService      │
        │  constructor(payment │
        │    Service) { ... }  │
        └──────────────────────┘
```

`UserService` now only knows the **interface** `PaymentService`. It has no idea — and doesn't care — whether it's talking to Stripe, PayPal, or a test double.

---

## 🔁 Who does the wiring?

Someone has to actually call `new UserService(stripe)`. That's the **composition root** — usually your app's entry point (`main.ts`, `index.ts`) or a **DI container** (e.g. NestJS, InversifyJS, tsyringe).

```
composition root (app startup)
        │
        ├── new StripePaymentService()
        │
        └── new UserService(stripe)   ◄── wiring happens ONCE, outside business logic
```

---

## 🧠 The core idea: Inversion of Control (IoC)

| Without DI | With DI |
|---|---|
| Class controls *what* it depends on | Caller controls *what* gets passed in |
| Class calls `new X()` itself | Class receives `X` as a parameter |
| Hard to test | Easy to test (swap in a fake) |
| Hard to change providers | Trivial to change providers |

> DI is *how* you achieve the **D**ependency **I**nversion Principle (the "D" in SOLID) in practice.

---

## 🎛️ Three flavors of injection

```
1. Constructor Injection (most common, used in example)
   constructor(private paymentService: PaymentService) {}

2. Setter Injection
   setPaymentService(p: PaymentService) { this.paymentService = p }

3. Property Injection (often via decorators / DI frameworks)
   @Inject() paymentService: PaymentService
```

---

## ✅ When to use

- Any class with an external dependency (DB, API, payment gateway, logger, cache)
- Whenever you want unit tests without real I/O
- Building anything with swappable "strategies" for infra concerns

## ❌ When it's overkill

- Tiny scripts / one-off utilities with no real dependencies to swap
- Pure functions with no side effects — nothing to inject

---

## 🔗 Related patterns

- **Factory Pattern** — often used *to create* the dependency being injected
- **Strategy Pattern** — DI is frequently used to inject different strategies
- **Service Layer Pattern** — service layers are prime DI consumers

---

## 🧵 See it in code

Full runnable example: [`dependency-injection.ts`](./dependency-injection.ts)
