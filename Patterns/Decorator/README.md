# 🎁 Decorator Pattern

> **One-liner:** Wrap an object in layers to add behavior — like gift wrap
> around gift wrap around gift wrap.

---

## 📌 The Problem — subclass explosion

To add caching, logging, and retries to a fetcher via inheritance, you'd
need a subclass for every *combination*:

```
HttpDataFetcher
├── CachingHttpDataFetcher
├── LoggingHttpDataFetcher
├── RetryingHttpDataFetcher
├── CachingLoggingHttpDataFetcher
├── CachingRetryingHttpDataFetcher
├── LoggingRetryingHttpDataFetcher
└── CachingLoggingRetryingHttpDataFetcher   😱
```

Every new behavior doubles the number of subclasses you'd need.

---

## ✅ The Fix — wrap in layers, compose at runtime

```
        fetch(url) called here
                 │
                 ▼
     ┌─────────────────────────┐
     │   RetryingDataFetcher     │  ← outermost layer
     └────────────┬──────────────┘
                  │ delegates to wrapped fetcher
                  ▼
     ┌─────────────────────────┐
     │   CachingDataFetcher       │
     └────────────┬──────────────┘
                  │
                  ▼
     ┌─────────────────────────┐
     │   LoggingDataFetcher       │
     └────────────┬──────────────┘
                  │
                  ▼
     ┌─────────────────────────┐
     │   HttpDataFetcher (core)   │  ← the real, wrapped object
     └─────────────────────────┘
```

Every layer implements the **same interface** (`DataFetcher`) as the
thing it wraps — so from the outside, `RetryingDataFetcher` looks and
behaves just like a plain `DataFetcher`. The caller can't tell (or care)
how many layers are underneath.

---

## 🧵 Building the stack

```ts
let fetcher = new HttpDataFetcher();
fetcher = new LoggingDataFetcher(fetcher);   // layer 1
fetcher = new CachingDataFetcher(fetcher);   // layer 2
fetcher = new RetryingDataFetcher(fetcher);  // layer 3

fetcher.fetch(url)
```

Want a version *without* retries? Just don't add that layer. Want caching
only, no logging? Skip that layer. **Any combination, zero new classes.**

---

## 🧠 Real-world analogy

```
 ☕ Coffee
   + Milk       (decorator #1)
   + Sugar      (decorator #2)
   + Whipped cream (decorator #3)

 Each topping wraps the drink and adds to the price/description —
 the drink underneath never changes.
```

This is literally the canonical GoF example (`Beverage` + `CondimentDecorator`).

---

## ✅ When to use

- Adding cross-cutting behavior (logging, caching, retries, auth checks,
  compression, rate limiting) around an object
- You need behaviors combinable in any order/subset at runtime
- You want to avoid a combinatorial explosion of subclasses

## ❌ When it's overkill

- Only one fixed behavior variant is ever needed — a single subclass or
  even a simple wrapper function is simpler
- The "layers" don't actually need to be reordered/recombined dynamically

---

## 🔗 Related patterns

- **Adapter Pattern** — also wraps an object, but Adapter *changes the
  interface*; Decorator *keeps the same interface* and adds behavior
- **Facade Pattern** — simplifies access to a subsystem; Decorator adds
  behavior to a single object
- **Chain of Responsibility** — structurally similar (objects delegating
  to the next), but CoR is about *passing a request along until someone
  handles it*, not layering behavior around every call

---

## 🧵 See it in code

Full runnable example: [`decorator.ts`](./decorator.ts)
