# ⛓️ Chain of Responsibility Pattern

> **One-liner:** Pass the request down a line of handlers until one of
> them deals with it — like a bucket brigade.

---

## 📌 The Problem — one giant function doing everything

```ts
function handleRequest(req) {
  if (!req.hasAuthToken) return "401";
  if (tooManyRequests()) return "429";
  if (!req.body) return "400";
  // ... actual handling ...
  return "200";
}
```

Every new check bloats this one function. Reordering checks, disabling
one for a specific route, or reusing just the auth check elsewhere is
awkward.

---

## ✅ The Fix — a chain of independent handlers

```
   request
      │
      ▼
┌───────────────┐   authorized?   ┌───────────────────┐   under limit?   ┌────────────────────┐   valid body?   ┌────────────────┐
│ AuthMiddleware  │ ─────────────▶ │ RateLimitMiddleware │ ─────────────▶ │ ValidationMiddleware │ ─────────────▶ │ RequestHandler   │
└───────┬────────┘                └──────────┬─────────┘                └──────────┬─────────┘                └────────────────┘
        │ no                                  │ no                                  │ no
        ▼                                     ▼                                     ▼
   "401 Unauthorized"                  "429 Too Many Requests"              "400 Bad Request"
   (chain stops HERE)                  (chain stops HERE)                   (chain stops HERE)
```

Each handler does exactly ONE check. If it passes, it calls
`passToNext()` to hand off to the next link. If it fails, it returns a
result immediately and the chain never continues further.

---

## 🧠 You already use this — it's Express/Koa/Nest middleware

```ts
app.use(authMiddleware);       // link 1
app.use(rateLimitMiddleware);  // link 2
app.use(validationMiddleware); // link 3
app.use(finalRouteHandler);    // link 4

// each middleware calls next() to continue the chain,
// or sends a response early to short-circuit it
```

Chain of Responsibility is the design pattern *behind* the middleware
concept in virtually every web framework.

---

## 🔁 Wiring the chain

```ts
auth.setNext(rateLimit).setNext(validation).setNext(finalHandler);
//   ^ returns rateLimit  ^ returns validation

auth.handle(request)   // entry point — always call the FIRST link
```

---

## ✅ When to use

- Request processing pipelines (middleware, validation, auth chains)
- Any "try handler 1, if it can't handle it try handler 2..." scenario
  (e.g. approval workflows: manager → director → VP based on amount)
- You want to add/remove/reorder checks without touching other handlers

## ❌ When it's overkill

- Only one or two fixed checks that will never change or reorder — a
  simple sequential function is clearer
- Every request MUST go through every handler in a fixed, non-branching
  way (then it's just a plain pipeline, not really "chain of
  responsibility" in spirit)

---

## 🔗 Related patterns

- **Decorator Pattern** — structurally similar (each link wraps/delegates
  to the next), but Decorator always calls through and adds behavior;
  CoR may stop early and never call the next link
- **Command Pattern** — often the requests flowing through a chain are
  represented as Command objects

---

## 🧵 See it in code

Full runnable example: [`chain-of-responsibility.ts`](./chain-of-responsibility.ts)
