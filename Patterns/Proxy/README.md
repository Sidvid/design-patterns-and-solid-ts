# 🕵️ Proxy Pattern

> **One-liner:** A stand-in that controls access to the real object.

---

## 📌 The Problem

Sometimes you can't (or shouldn't) hand out direct access to the real
object:

```
- It's expensive to create — don't build it until it's really needed
- It needs permission checks before use
- Repeated calls to it are wasteful — should be cached
```

---

## ✅ The Fix — same interface, extra control in front

```
       caller
         │
         │  getImage(id)
         ▼
┌─────────────────────┐        implements same        ┌─────────────────────┐
│    Proxy object       │◀────── interface as ───────▶│   Real object          │
│  (adds a check/cache/  │                              │  (the actual, possibly│
│   lazy-init step)      │──── delegates to ──────────▶│   expensive, work)     │
└─────────────────────┘                              └─────────────────────┘
```

The caller talks to the proxy exactly as if it were the real object —
same interface, so it can't tell the difference.

---

## 🎭 Three common flavors

### 1. Virtual Proxy (lazy loading)
```
new LazyImageProxy("photo-1")   →  nothing expensive happens yet
proxy.getImage("photo-1")       →  NOW the real, expensive object is created
```

### 2. Protection Proxy (access control)
```
guestAccess.getImage(...)  →  🚫 "Access denied: admin role required"
adminAccess.getImage(...)  →  ✅ delegates to the real service
```

### 3. Caching Proxy
```
cachedProxy.getImage("x")   →  computes + stores result
cachedProxy.getImage("x")   →  ⚡ returns cached result, no recomputation
```

---

## 🧠 Proxy vs Decorator — what's the actual difference?

They look almost identical in code (both wrap an object behind the same
interface). The difference is **intent**:

| | Proxy | Decorator |
|---|---|---|
| Purpose | Control **access** to the object | **Add behavior** to the object |
| Typical use | Lazy loading, permissions, remote calls | Logging, caching-as-a-feature, retries |
| Relationship to real object | Often manages its lifecycle/creation | Assumes the object already exists |

In practice, the line blurs (a "caching proxy" and a "caching decorator"
are nearly the same thing) — don't stress over classifying every case
perfectly.

---

## ✅ When to use

- Lazy-loading expensive resources (images, DB relations, large files)
- Adding access control in front of a sensitive operation
- Caching results of expensive/remote calls
- Remote proxies (a local stand-in for an object living on another
  server — this is literally what gRPC/REST client stubs do)

## ❌ When it's overkill

- The object is cheap to create and always accessible — a proxy just
  adds indirection with no benefit

---

## 🔗 Related patterns

- **Decorator Pattern** — nearly identical structure, different intent
  (see table above)
- **Adapter Pattern** — Adapter changes the interface; Proxy keeps the
  same interface
- **Cache-Aside Pattern** — the caching-proxy flavor here is a simple,
  in-process version of the same idea used at larger scale with Redis/etc.

---

## 🧵 See it in code

Full runnable example: [`proxy.ts`](./proxy.ts)
