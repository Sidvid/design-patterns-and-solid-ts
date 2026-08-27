# 🏭 Factory Pattern

> **One-liner:** Don't `new` it yourself — ask a factory to build it for you.

---

## 📌 The Problem

Object creation logic scattered everywhere:

```
fileA.ts:  const n = new EmailNotifier();
fileB.ts:  const n = new EmailNotifier();
fileC.ts:  if (env === "test") new FakeNotifier(); else new EmailNotifier();
```

If you add a new type (`SlackNotifier`) or change how one is constructed
(needs an API key now?), you have to hunt down **every** `new X()` call site.

---

## ✅ The Fix — Centralize Creation

```
                     "I need a notifier of type X"
                                │
                                ▼
                   ┌─────────────────────────┐
                   │     NotifierFactory      │
                   │   create(type): Notifier │
                   └────────────┬─────────────┘
                                │  decides which class to build
              ┌─────────────────┼─────────────────┐
              ▼                 ▼                 ▼
       ┌─────────────┐  ┌─────────────┐   ┌─────────────┐
       │EmailNotifier│  │ SmsNotifier │   │PushNotifier │
       └─────────────┘  └─────────────┘   └─────────────┘
```

The **caller** only ever sees the `Notifier` interface. It never types the
name of a concrete class.

---

## 🧠 Mental model

```
Client code:  "Give me a payment processor for 'stripe'"
                          │
                          ▼
Factory:      "OK — here's a fully constructed StripeProcessor,
               wired up with API keys, configured, ready to use."
```

The factory can hide arbitrarily complex setup:
- reading config / env vars
- picking an implementation based on a feature flag
- validating inputs before construction
- caching/reusing instances

None of that leaks into the calling code.

---

## 🎛️ Variants

```
Simple Factory     → one static method with a switch (shown in the code)
Factory Method     → subclasses override a `createX()` method
Abstract Factory   → a factory OF factories, producing families of
                      related objects (e.g. LightThemeFactory vs
                      DarkThemeFactory, each producing Button+Checkbox)
```

---

## ✅ When to use

- You have multiple implementations of an interface and pick one at runtime
- Construction logic is non-trivial (config, validation, env-based choice)
- You want new types added without touching every call site (Open/Closed
  Principle in action)

## ❌ When it's overkill

- Only one implementation exists and isn't likely to change
- Construction is truly just `new Thing()` with no branching logic

---

## 🔗 Related patterns

- **Strategy Pattern** — factory often *builds* the strategy you'll use
- **Dependency Injection** — DI containers are essentially factories that
  wire up entire object graphs
- **Builder Pattern** — for step-by-step construction of *complex* single
  objects (Factory picks *which* class; Builder assembles *one* object piece
  by piece)

---

## 🧵 See it in code

Full runnable example: [`factory.ts`](./factory.ts)
