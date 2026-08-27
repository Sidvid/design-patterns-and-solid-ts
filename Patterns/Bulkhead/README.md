# 🚢 Bulkhead Pattern

> **One-liner:** Wall off resources per dependency, so one sinking
> compartment doesn't sink the whole ship.

---

## 📌 The Problem — one shared pool, one point of failure

```
                    SHARED connection/thread pool
        ┌───────────────────────────────────────────┐
        │  [used by Payment]  [used by Search]  [used by ...]  │
        └───────────────────────────────────────────┘

  PaymentService gets slow → its calls occupy MOST of the shared pool
  waiting → SearchService's calls can't get a slot either, even though
  SearchService itself is perfectly healthy.

  One slow dependency STARVES every unrelated feature sharing the pool.
```

---

## ✅ The Fix — a separate, capped pool per dependency

```
     PaymentService                          SearchService
  ┌─────────────────────┐              ┌─────────────────────┐
  │   Bulkhead (max: 2)     │              │   Bulkhead (max: 5)     │
  │                          │              │                          │
  │  [call] [call]            │              │ [call][call][call]...    │
  │  [queued...]               │              │                          │
  └─────────────────────┘              └─────────────────────┘
       (own isolated capacity)              (own isolated capacity —
        gets saturated if Payment              totally unaffected by
        is slow, but ONLY affects              Payment's slowness)
        Payment calls)
```

Each dependency gets its **own** concurrency limit. If Payment saturates
its bulkhead, calls queue up *there* — Search's bulkhead is a completely
separate quota, untouched.

---

## 🔁 What the demo shows

```
4 payment calls fired, but bulkhead max = 2:
  payment-0 ▶ running   payment-1 ▶ running
  payment-2 ⏸ queued    payment-3 ⏸ queued
  (each takes 1000ms — so this whole group takes ~2000ms total)

3 search calls fired, bulkhead max = 5 (well under limit):
  search-0 ▶ running   search-1 ▶ running   search-2 ▶ running
  (each takes 100ms — finishes almost immediately)

Result: search finishes in ~100ms regardless of how backed up
        payment's queue gets. They never compete for the same slots.
```

---

## 🧠 Real-world analogy — literally where the name comes from

```
      🚢 Ship hull, divided into watertight compartments

  ┌────────┬────────┬────────┬────────┐
  │ Compart │ Compart │ Compart │ Compart │
  │ ment 1   │ ment 2   │ ment 3   │ ment 4   │
  │ (FLOODED)│         │         │         │
  └────────┴────────┴────────┴────────┘

  A hull breach floods ONE compartment. The bulkhead walls stop the
  water from spreading — the ship stays afloat instead of sinking
  entirely.
```

---

## ✅ When to use

- Calling multiple independent downstream dependencies (payment, search,
  email, third-party APIs) from the same service
- You want a slow/failing dependency to degrade ONLY the feature that
  uses it, not the whole app
- Any shared resource pool (DB connections, thread pools, HTTP clients)
  serving unrelated workloads

## ❌ When it's overkill

- A service has only ONE downstream dependency — there's nothing to
  isolate it from
- Extremely low-traffic systems where resource contention never
  realistically occurs

---

## 🔗 Related patterns

- **Circuit Breaker** — complementary: bulkhead limits how much
  concurrency a failing dependency can consume; circuit breaker stops
  calling it altogether once it's clearly down
- **Rate Limiter** — related concept (capping usage), but rate limiting
  protects *your service* from too many incoming requests, while bulkhead
  protects your service's resources from being monopolized by one
  *outgoing* dependency

---

## 🧵 See it in code

Full runnable example: [`bulkhead.ts`](./bulkhead.ts)
