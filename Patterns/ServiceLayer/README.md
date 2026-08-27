# 🧱 Service Layer Pattern

> **One-liner:** Business logic gets its own layer — not stuffed into
> controllers, not stuffed into repositories.

---

## 📌 The Problem — the "fat controller"

```ts
app.post("/orders", (req, res) => {
  if (req.body.total <= 0) return res.status(400).send("bad total");
  const charged = stripe.charge(req.body.userId, req.body.total); // 🚨
  if (!charged) return res.status(400).send("payment failed");
  db.save(req.body);                                              // 🚨
  mailer.send(req.body.userId, "Order placed!");                  // 🚨
  res.send("ok");
});
```

- ❌ Business rules are trapped inside an HTTP handler
- ❌ Can't reuse this logic from a CLI, cron job, or queue worker
- ❌ Can't unit-test without spinning up an HTTP server

---

## ✅ The Fix — a dedicated layer for use cases

```
┌────────────────────┐     ┌────────────────────┐     ┌───────────────────┐
│     CLI command      │     │  HTTP Controller    │     │   Queue Worker      │
└──────────┬──────────┘     └──────────┬──────────┘     └──────────┬──────────┘
           │                            │                            │
           └────────────────┬───────────┴────────────┬───────────────┘
                             ▼                        ▼
                  ┌───────────────────────────────────────┐
                  │              OrderService               │  ← SERVICE LAYER
                  │  placeOrder(), cancelOrder()             │    (business rules
                  │  orchestrates repo + payment + email     │     live HERE)
                  └───────┬─────────────┬─────────────┬─────┘
                          ▼             ▼             ▼
                 ┌──────────────┐┌─────────────┐┌──────────────┐
                 │ OrderRepo     ││PaymentGateway││ EmailSender   │
                 └──────────────┘└─────────────┘└──────────────┘
```

Three different "front doors" (CLI, HTTP, queue worker) all call the
*same* `OrderService.placeOrder()` and get identical, consistent
business behavior.

---

## 🧠 Who does what (the three layers)

```
Controller / Route   →  "translate HTTP <-> function calls" — THIN, no rules
Service Layer        →  "the actual use case / business rules" — THICK
Repository           →  "just fetch/save data" — THIN, no rules
```

A good rule of thumb: **if you're checking `if (...)` against a business
rule, it belongs in the service layer** — not in the controller, not in
the repository.

---

## 🔁 A single use case, step by step

```
placeOrder(order)
   │
   ├─ 1. validate business rule (total > 0)
   ├─ 2. call PaymentGateway.charge()
   ├─ 3. update order.status = "paid"
   ├─ 4. orderRepo.save(order)
   └─ 5. emailSender.send(...)
```

This entire sequence is ONE unit of business behavior — the service
layer's job is to own that sequence so nobody re-implements it slightly
differently in a different entry point.

---

## ✅ When to use

- Any app where the same business operation might be triggered from more
  than one place (API + admin panel + background job)
- You want controllers/routes to stay thin and easy to read
- You want to unit test business rules without any HTTP/DB setup

## ❌ When it's overkill

- Pure CRUD with no actual business rules (just pass-through to the DB) —
  some teams skip this layer there and call the repository directly

---

## 🔗 Related patterns

- **Repository Pattern** — service layer's main collaborator for data access
- **Unit of Work Pattern** — service layer often coordinates a transaction
  across multiple repositories
- **Dependency Injection** — the service receives repo/gateway/sender as
  injected dependencies (as shown in the code)
- **Facade Pattern** — a service layer is essentially a facade over your
  domain/business logic

---

## 🧵 See it in code

Full runnable example: [`service-layer.ts`](./service-layer.ts)
