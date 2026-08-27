# ⚡ Cache-Aside Pattern (Lazy Loading)

> **One-liner:** Check the cache first; on a miss, fetch from the DB and
> cache it for next time.

---

## 📌 The Problem

```
Every single read hits the slow database:

  getUser(1) → 🐢 DB query (300ms)
  getUser(1) → 🐢 DB query (300ms)   ← same data, queried again!
  getUser(1) → 🐢 DB query (300ms)   ← and again!
```

Frequently-read, rarely-changed data (user profiles, product info,
config) gets re-fetched from the database over and over for no reason.

---

## ✅ The Fix — check cache → miss → load → populate

```
                 getUser(id)
                     │
                     ▼
          ┌─────────────────────┐
          │   1. Check the cache   │
          └──────────┬──────────┘
                      │
          ┌───────────┴───────────┐
          ▼                        ▼
      HIT ⚡                    MISS ❌
   return cached                    │
   value immediately        ┌───────┴────────┐
                             │ 2. Query the DB  │  🐢 (slow, but only on miss)
                             └───────┬────────┘
                                     ▼
                             ┌────────────────────┐
                             │ 3. Store in cache     │  (so NEXT read is fast)
                             │    with a TTL           │
                             └────────────────────┘
                                     ▼
                              return the value
```

The application code — not the cache itself — is what decides "check
here first, fall back there, then update the cache." That's why it's
"aside": your code sits *beside* the cache and coordinates it explicitly.

---

## ⏱️ What it looks like in practice

```
1st read:  ❌ MISS → 🐢 DB query (~300ms) → cache populated
2nd read:  ⚡ HIT  → instant, no DB hit at all
   ...user gets updated...
3rd read:  ❌ MISS again → cache was explicitly INVALIDATED on write
```

---

## ⚠️ The hard part: keeping the cache from lying to you

```
updateUser(user) {
  db.save(user)              // data changes in the DB
  cache.delete(`user:${id}`) // 🔑 MUST invalidate, or the cache keeps
                              //    serving the OLD value forever
}
```

Forgetting this step is the #1 source of "why is stale data showing up"
bugs. Two safety nets:

```
1. Explicit invalidation on every write (shown above) — the primary defense
2. TTL (time-to-live) — even if invalidation is missed somewhere, the
   entry expires on its own and self-heals eventually
```

---

## 🧠 Real-world analogy

```
 📚 Looking up a word in a dictionary you keep sticky notes in

 First time: flip through the whole book (slow) → 🐢
 Write the definition on a sticky note stuck to that page.
 Next time: check the sticky note first ⚡ — only flip through the
 book again if the note isn't there (or you've corrected the entry
 and pulled the old note off).
```

---

## ✅ When to use

- Read-heavy, write-light data (user profiles, product catalogs, config,
  computed reports)
- You want caching logic under your app's explicit control (vs. an
  automatic proxy cache)

## ❌ When it's overkill

- Data changes on almost every read anyway — caching buys nothing
- Extremely strict consistency requirements where even a few seconds of
  staleness is unacceptable (e.g. real-time account balances mid-transaction)

---

## 🔗 Related patterns

- **Proxy Pattern** — a caching proxy is a simpler, in-process cousin of
  this same idea
- **Circuit Breaker** — some systems fall back to serving stale cache
  data when the real database/service is down, as a resilience mechanism

---

## 🧵 See it in code

Full runnable example: [`cache-aside.ts`](./cache-aside.ts)
