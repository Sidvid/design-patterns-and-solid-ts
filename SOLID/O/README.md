# 2️⃣ Open/Closed Principle (OCP)

> **One-liner:** Add new behavior without editing old, working code.

---

## 📌 The Problem — the ever-growing if/else chain

```ts
pay(type, amount) {
  if (type === "card")   { ... }
  else if (type === "upi")    { ... }
  else if (type === "paypal") { ... }
  // 🚨 adding "crypto" means opening THIS method again
}
```

```
              PaymentServiceBad.pay()
        ┌─────────────────────────────┐
        │  if card...                    │  ← already tested, working
        │  else if upi...                 │  ← already tested, working
        │  else if paypal...                │  ← already tested, working
        │  else if crypto...  🆕              │  ← NEW code, mixed in with
        │                                      │     the old, all re-tested
        └─────────────────────────────┘        together
```

Every new payment type means re-opening a method that already worked,
risking a typo or edge case that breaks card/UPI/PayPal payments that
had nothing to do with the change.

---

## ✅ The Fix — extend via new classes, not new branches

```
                    ┌───────────────────────┐
                    │     PaymentMethod         │  <-- interface (the "closed" contract)
                    │      pay(amount)            │
                    └───────────▲────────────────┘
                                 │ implements
     ┌────────────────┬──────────────────┬──────────────────┐
     ▼                ▼                  ▼                  ▼
┌───────────┐  ┌───────────┐    ┌───────────────┐   ┌───────────────┐
│CardPayment  │  │ UpiPayment  │    │ PayPalPayment    │   │ CryptoPayment 🆕 │
└───────────┘  └───────────┘    └───────────────┘   └───────────────┘

                          used by (never changes)
                                    │
                                    ▼
                        ┌────────────────────┐
                        │   PaymentService       │
                        │  pay(method, amount)      │  ← ONE line, forever
                        │    method.pay(amount)      │     unchanged
                        └────────────────────┘
```

Adding `CryptoPayment` is a **new file** — `PaymentService` is never
reopened, never re-tested, never at risk of a new regression.

---

## 🧠 "Closed for modification" doesn't mean "frozen forever"

It means: **existing, tested behavior shouldn't need to change just
because you're adding something new.**

```
❌ Violates OCP:                    ✅ Honors OCP:

Add a payment type                  Add a payment type
   → edit PaymentServiceBad            → write ONE new class
   → re-test the whole method          → PaymentService untouched
   → risk breaking card/upi/paypal     → zero risk to existing types
```

---

## 🔁 Before vs after, side by side

```
BEFORE (violates OCP)                    AFTER (honors OCP)

pay(type, amount) {                      pay(method: PaymentMethod, amount) {
  if (type === "card") {...}               method.pay(amount)
  else if (type === "upi") {...}         }
  else if (type === "paypal") {...}
  else if (type === "crypto") {...} 🆕      // adding crypto: just
}                                           // `class CryptoPayment
                                            //  implements PaymentMethod`
```

---

## ✅ When to apply

- You keep adding `if/else` or `switch` branches for the same kind of
  decision (payment type, notification channel, discount type, export
  format)
- New "kinds" of something are a recurring, expected part of the
  business (new payment providers, new report formats)

## ❌ When it's overkill

- The set of cases is genuinely fixed and will never grow (e.g. handling
  exactly the 7 days of the week) — an interface-per-case adds ceremony
  for no real benefit

---

## 🔗 Related patterns

- **Strategy Pattern** — this IS the Strategy Pattern; OCP is the
  principle, Strategy is the concrete technique that satisfies it
- **Factory Pattern** — often picks which concrete implementation to
  hand out, keeping the "which class" decision in one place too

---

## 🧵 See it in code

Full runnable example: [`Open-Closed-Principle.ts`](./Open-Closed-Principle.ts)
