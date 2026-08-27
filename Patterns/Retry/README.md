# 🔁 Retry Pattern

> **One-liner:** Most failures are temporary — just try again, a little
> more slowly each time.

---

## 📌 The Problem — giving up too easily

```ts
try {
  const data = await fetchFromApi();
} catch (err) {
  throw err; // 🚨 gives up immediately, even though the network blip
             //    that caused this would've cleared up in 200ms
}
```

Many real-world failures are **transient**: a momentary network blip, a
server briefly overloaded, a connection reset. They often succeed on the
very next attempt.

---

## ✅ The Fix — retry, but back off each time

```
Attempt 1 ──❌── wait 200ms  ──▶  Attempt 2 ──❌── wait 400ms  ──▶  Attempt 3 ──✅── done!
           (base delay)                     (doubled)
```

```
delay = baseDelayMs * 2^(attempt - 1)

attempt 1 fails → wait 200ms   (200 * 2^0)
attempt 2 fails → wait 400ms   (200 * 2^1)
attempt 3 fails → wait 800ms   (200 * 2^2)
attempt 4 fails → wait 1600ms  (200 * 2^3)
```

This is **exponential backoff** — each retry waits longer than the last,
so a struggling service gets breathing room instead of being hit even
harder right when it's already in trouble.

---

## 🎲 Jitter — don't retry in lockstep

```
Without jitter:  1000 clients all wait EXACTLY 400ms, then ALL retry
                 at the exact same millisecond → "thundering herd"
                 slams the recovering service all at once

With jitter:     each client adds a small random delay (e.g. 0-100ms)
                 → retries spread out naturally over time
```

```
delay = baseDelay * 2^(attempt-1) + random(0, 100)
```

---

## ⚠️ The rule you must not skip: only retry SAFE operations

```
✅ SAFE to retry blindly:              ⚠️ DANGEROUS to retry blindly:

GET  /users/123                        POST /charge-credit-card
(read-only, no side effects,           (if attempt #1 actually succeeded
 retrying is always harmless)           server-side but the RESPONSE was
                                         lost, retrying charges TWICE)
```

**The fix for the dangerous case: idempotency.** Attach a unique
"idempotency key" to the request. The server remembers keys it has
already processed and returns the *original* result instead of doing the
work again — making it safe to retry even a "charge the card" request.

---

## ✅ When to use

- Calling flaky/remote dependencies (APIs, databases, message brokers)
  where transient failures are expected
- Read operations, or write operations made idempotent via an
  idempotency key

## ❌ When it's overkill / dangerous

- Non-idempotent writes without an idempotency safeguard — retrying
  blindly risks duplicate side effects (double charges, duplicate emails)
- Permanent failures (e.g. 404, validation errors) — retrying a request
  that will *never* succeed just wastes time; only retry genuinely
  transient error types

---

## 🔗 Related patterns

- **Circuit Breaker** — the natural partner: retry a few times, but once
  failures persist past a threshold, stop retrying entirely and trip the
  breaker instead of retrying forever
- **Outbox Pattern** — relies on retry-until-success semantics for
  reliably publishing events
- **Bulkhead Pattern** — limits how many retries/requests can pile up
  concurrently against a struggling dependency

---

## 🧵 See it in code

Full runnable example: [`retry.ts`](./retry.ts)
