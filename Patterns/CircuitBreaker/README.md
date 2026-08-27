# 🔌 Circuit Breaker Pattern

> **One-liner:** Stop calling a service that's clearly down — fail fast
> instead of piling on.

---

## 📌 The Problem — hammering a dead service

```
Service A ──▶ Service B (DOWN)
Service A ──▶ Service B (DOWN)   each call still waits for a full timeout,
Service A ──▶ Service B (DOWN)   holding connections/threads/sockets open
Service A ──▶ Service B (DOWN)   ... hundreds of times per second ...

Result: Service A's own resources get exhausted waiting on a dead
        dependency — the failure CASCADES from B into A.
```

---

## ✅ The Fix — a breaker that trips and fails fast

```
                         ┌───────────────┐
              3+ failures │                 │  cooldown elapsed,
             ┌───────────▶│      OPEN         │────────────┐  try ONE test call
             │            │  fail immediately, │            │
             │            │  don't even call B  │            ▼
             │            └───────────────┘   ┌───────────────┐
             │                                  │   HALF_OPEN     │
   ┌───────────────┐                          │  let ONE call     │
   │     CLOSED       │◀─────────────────────│  through as a test │
   │  calls flow        │    test call succeeds  └───────────────┘
   │  through normally   │                                │
   └───────────────┘                                │ test call fails
             ▲                                              │
             └──────────────────────────────────────────────┘
                            (back to OPEN)
```

- **CLOSED** — everything's fine, calls go through normally
- **OPEN** — tripped; calls fail *immediately*, without even attempting
  the network call
- **HALF_OPEN** — cooldown elapsed; let exactly one call through to test
  if the dependency recovered

---

## 🔁 Walking through the demo

```
Call 1: ❌ fails                 (state: CLOSED,  failureCount: 1)
Call 2: ❌ fails                 (state: CLOSED,  failureCount: 2)
Call 3: ❌ fails                 (state: OPEN)    ← threshold (3) hit, trips open
Call 4: ❌ "circuit is OPEN"     (state: OPEN)    ← failed FAST, never even called B
   ... cooldown elapses ...
Call 5: 🟡 HALF_OPEN test call → succeeds → 🟢 CLOSED again
Call 6: ✅ succeeds              (state: CLOSED)
```

Notice call 4 never even attempts the real network call — that's the
entire point: **fail fast, save your own resources.**

---

## 🧠 Real-world analogy

```
 ⚡ A household circuit breaker

 When there's a short circuit (fault), the breaker TRIPS — cutting power
 immediately — rather than letting the wire keep overheating until it
 catches fire. You don't get to "keep trying" until you fix the fault
 and manually reset it (or, for software, wait for the cooldown).
```

---

## ✅ When to use

- Calling any external/downstream service that might become slow or
  unavailable (APIs, databases, other microservices)
- You want to prevent cascading failures across a distributed system
- Combined almost always with **Retry** and **Timeout** for a complete
  resilience story

## ❌ When it's overkill

- In-process function calls with no network/IO involved — nothing to
  "trip" against
- Single-service apps with no external dependencies to protect against

---

## 🔗 Related patterns

- **State Pattern** — the CLOSED/OPEN/HALF_OPEN transitions are literally
  the State Pattern applied to failure handling
- **Retry Pattern** — often layered together: retry a few times, and if
  failures persist, let the circuit breaker trip to stop retrying
  altogether
- **Bulkhead Pattern** — complementary: bulkhead limits how much of a
  failure can spread; circuit breaker stops calling the failing part

---

## 🧵 See it in code

Full runnable example: [`circuit-breaker.ts`](./circuit-breaker.ts)
