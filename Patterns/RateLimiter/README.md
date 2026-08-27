# 🚦 Rate Limiter Pattern

> **One-liner:** Cap how fast a client can hit you — protect your service
> from being overwhelmed, and keep usage fair.

---

## 📌 The Problem

```
One buggy client in a retry loop, or one bad actor scraping your API,
sends 10,000 requests/second.

Your service:  🔥🔥🔥  overwhelmed, slow for EVERYONE, maybe crashes
```

---

## 🪟 Approach 1: Fixed Window (simple, but flawed)

```
Window: 0:00 - 0:59         Window: 1:00 - 1:59
┌───────────────────┐      ┌───────────────────┐
│ count resets to 0   │      │ count resets to 0   │
│ allow up to N          │      │ allow up to N          │
└───────────────────┘      └───────────────────┘

⚠️ Boundary burst problem:

        0:59                1:01
         │                    │
   [burst of N requests] [burst of N requests]
         └──────────┬─────────┘
              ~2N requests in ~2 seconds,
              even though the limit is "N per minute"
```

---

## 🪣 Approach 2: Token Bucket (the industry standard)

```
        ┌─────────────────────────┐
        │        Token Bucket         │   capacity: 10 tokens
        │   🪙🪙🪙🪙🪙🪙🪙🪙🪙🪙        │
        └─────────────────────────┘
                     │
        refills continuously: +5 tokens/second
                     │
        each request costs: -1 token
                     │
        bucket empty?  →  429 Too Many Requests
```

```
12 requests fired instantly (bucket starts full at 10):

Request 1-10:  ✅ 200 OK   (spending the 10 saved-up tokens — a BURST is allowed)
Request 11:    ❌ 429      (bucket empty)
Request 12:    ❌ 429      (bucket empty, refilling only 5/sec)
```

Token Bucket allows **short bursts** (spending saved tokens) while still
enforcing a **steady average rate** long-term (limited by the refill
rate) — no awkward boundary-doubling like Fixed Window.

---

## 👥 Per-client isolation

```
        ┌───────────────┐        ┌───────────────┐
        │  client-A bucket │        │  client-B bucket │
        │   (own 10 tokens)  │        │   (own 10 tokens)  │
        └───────────────┘        └───────────────┘

client-A bursts and exhausts its bucket → gets 429s
client-B is completely unaffected → still gets 200s from its own bucket
```

Each client gets an isolated quota — one noisy client can't consume
another's allowance.

---

## 🧠 In production: shared state across servers

```
Server 1  ─┐
Server 2  ─┼──▶  Redis (INCR key, EXPIRE window)  ← ONE shared counter
Server 3  ─┘         seen by every server instance
```

An in-memory limiter (like the example here) only tracks requests hitting
*that one process*. Behind a load balancer with multiple instances, the
limiter state needs to live somewhere shared — typically Redis.

---

## ✅ When to use

- Any public or third-party-facing API
- Protecting expensive downstream calls (payment gateways, LLM APIs) from
  runaway usage
- Enforcing tiered plans (free tier: 100 req/day, paid tier: 10,000 req/day)

## ❌ When it's overkill

- Fully internal, trusted, low-traffic services with no realistic abuse
  or overload scenario

---

## 🔗 Related patterns

- **Bulkhead Pattern** — related but different direction: rate limiting
  caps *incoming* requests to protect you; bulkhead isolates *outgoing*
  calls to dependencies so one doesn't starve another
- **Circuit Breaker** — often paired: rate limit incoming traffic AND
  circuit-break on outgoing calls to a struggling dependency

---

## 🧵 See it in code

Full runnable example: [`rate-limiter.ts`](./rate-limiter.ts)
