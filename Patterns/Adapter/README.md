# 🔌 Adapter Pattern

> **One-liner:** A translator between an interface you have and an
> interface you need — like a power plug adapter when you travel.

---

## 📌 The Problem

```
Your app expects:              Third-party library gives you:

interface Logger {             class LegacyLoggerLibrary {
  info(msg): void                logMessage(level, msg, timestamp)
  error(msg): void              }
}
```

The shapes don't match. You **can't edit** the third-party library's
source (it's an npm package / legacy system), but your app code was
written to expect a clean `Logger` interface.

---

## ✅ The Fix — wrap it in an adapter

```
   Your app code                  Adapter                    3rd-party lib
┌────────────────┐    calls    ┌─────────────────┐  calls  ┌──────────────────┐
│ PaymentProcessor │ ─────────▶ │ LegacyLoggerAdapter│ ────▶ │ LegacyLoggerLibrary│
│  needs: Logger   │             │  implements Logger │       │  logMessage(...)  │
│  .info(msg)      │             │  .info() translates │       └──────────────────┘
│  .error(msg)     │             │   into .logMessage() │
└────────────────┘             └─────────────────┘
```

`PaymentProcessor` calls `logger.info("...")` exactly as it always would.
It has **no idea** an adapter is quietly translating that call into
`logMessage("INFO", "...", Date.now())` underneath.

---

## 🧠 Real-world analogy

```
 🇺🇸 US plug  ──▶ [ Travel Adapter ] ──▶  🇬🇧 UK socket

 Your device doesn't change. The socket doesn't change.
 The ADAPTER is the only thing that knows how to bridge them.
```

---

## 🔁 A second example: unit + naming mismatch

```
Your app:        pay(amountInDollars)
Stripe SDK:      createCharge(amountInCents)

StripeAdapter.pay(19.99)
      │
      ▼  (converts $ → ¢, renames method)
stripeSdk.createCharge(1999)
```

The adapter isn't just renaming methods — it can also translate data
formats, units, error shapes, even async patterns (callback API →
Promise API).

---

## ✅ When to use

- Integrating a third-party library/SDK whose interface doesn't match
  what your codebase expects
- Migrating from an old internal API to a new one gradually (adapter lets
  old and new coexist)
- Making unrelated classes work together without modifying either

## ❌ When it's overkill

- You control both interfaces and can just make them match directly
- The mismatch is trivial (e.g. only a rename) and used in one place —
  a simple wrapper function may be enough

---

## 🔗 Related patterns

- **Facade Pattern** — similar "wrapping" feel, but Facade *simplifies* a
  complex subsystem's API; Adapter *translates* between two existing,
  incompatible APIs
- **Decorator Pattern** — also wraps an object, but Decorator *adds
  behavior* while keeping the same interface; Adapter *changes the
  interface* to match what's expected

---

## 🧵 See it in code

Full runnable example: [`adapter.ts`](./adapter.ts)
