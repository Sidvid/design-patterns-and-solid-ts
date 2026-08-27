# 1️⃣ Singleton Pattern

> **One-liner:** Exactly one instance, ever — and one global way to reach it.

---

## 📌 The Problem

Some things genuinely should exist exactly once per process:

```
- A database connection pool (creating many = resource exhaustion)
- App-wide configuration loaded once at startup
- A shared in-memory cache
```

If any code can do `new DatabaseConnectionPool()` freely, you risk
multiple pools, wasted resources, and inconsistent state.

---

## ✅ The Fix — lock the door, hand out one key

```
                    ┌───────────────────────────────┐
                    │   DatabaseConnectionPool         │
                    │                                   │
                    │   private constructor()           │  ← nobody outside
                    │      (nobody can `new` this)       │    can construct it
                    │                                   │
                    │   private static instance          │  ← the ONE instance
                    │                                   │     lives here
                    │   static getInstance() {           │  ← the ONE door in
                    │     if (!instance) instance = new  │
                    │     return instance                │
                    │   }                                │
                    └───────────────────────────────┘

     poolA = DatabaseConnectionPool.getInstance()  ─┐
     poolB = DatabaseConnectionPool.getInstance()  ─┤──▶  poolA === poolB  ✅
```

First call constructs it ("lazy initialization"); every call after that
just hands back the same object.

---

## 🧠 The Node.js shortcut

Because Node caches `require`/`import`d modules, you rarely need the
private-constructor ceremony above:

```ts
// db.ts
export const dbPool = new DatabaseConnectionPool(); // created ONCE per process

// anywhere else
import { dbPool } from "./db"; // same instance, every time
```

This is a singleton too — just leaning on how the module system works.

---

## ⚠️ Why this pattern has a bad reputation

```
┌─────────────────────────────────────────────────────────┐
│  Global mutable state  →  tests can leak state into      │
│                            each other via the shared      │
│                            singleton instance             │
├─────────────────────────────────────────────────────────┤
│  Hidden dependency     →  any class can silently call     │
│                            .getInstance() instead of       │
│                            declaring it in the constructor │
│                            (compare with Dependency        │
│                            Injection, which makes every    │
│                            dependency explicit)             │
└─────────────────────────────────────────────────────────┘
```

Most experienced backend engineers prefer: create ONE instance at the
composition root, then **inject** it everywhere it's needed — getting
the "only one instance" benefit without the hidden-dependency downside.

---

## ✅ When to use

- Truly one-per-process resources: connection pools, loggers, caches,
  config loaded once
- The instance is expensive to create and safe to share

## ❌ When to avoid

- As a shortcut to avoid passing dependencies around ("global access" is
  usually a smell, not a feature)
- When you'll ever need more than one instance (e.g. multi-tenant setups,
  parallel test runs) — Singleton makes that awkward or impossible later

---

## 🔗 Related patterns

- **Dependency Injection** — the generally preferred alternative for
  sharing one instance without global state / hidden dependencies
- **Factory Pattern** — sometimes a factory internally caches and returns
  a singleton instance for a specific key

---

## 🧵 See it in code

Full runnable example: [`singleton.ts`](./singleton.ts)
