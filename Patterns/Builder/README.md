# 🧰 Builder Pattern

> **One-liner:** Build a complex object one readable step at a time,
> instead of one giant constructor call.

---

## 📌 The Problem — the telescoping constructor

```ts
new HttpRequest(
  "https://api.com", "POST", {}, undefined, 5000, undefined
);
// 🚨 What does `undefined` mean here? What order are these in?
// 🚨 Adding one more optional param breaks every call site's positions.
```

As objects gain more optional fields, constructors become unreadable
walls of positional arguments.

---

## ✅ The Fix — a fluent, step-by-step builder

```
new HttpRequestBuilder()
        │
        ▼
   .setUrl("...")        ──┐
        │                   │
        ▼                   │
   .setMethod("POST")      │   each step returns `this`,
        │                   │   so calls chain together
        ▼                   │
   .addHeader(...)          │
        │                   │
        ▼                   │
   .setTimeout(5000)       ─┘
        │
        ▼
   .build()  ───────▶  ✅ final, validated HttpRequest object
```

Every line reads like a sentence: *"set the URL, set the method, add a
header, set the timeout, then build."* No guessing what a positional
`undefined` means.

---

## 🧠 Only set what you need — the rest use sane defaults

```ts
// Full example — many options set
new HttpRequestBuilder()
  .setUrl(...).setMethod("POST").addHeader(...).setBody(...)
  .setTimeout(5000).setRetries(3).build()

// Minimal example — just the required field
new HttpRequestBuilder()
  .setUrl("https://api.example.com/health")
  .build()
```

Defaults (`method: "GET"`, `headers: {}`) live in ONE place inside the
builder, not copy-pasted at every call site that skips them.

---

## 🔒 `.build()` enforces invariants

```ts
build(): HttpRequest {
  if (!this.request.url) throw new Error("URL is required");
  return { ...this.request }; // frozen copy — builder stays reusable
}
```

The object literally **cannot exist** in an invalid state — `.build()`
is the single gatekeeper.

---

## ✅ When to use

- An object has many fields, several optional, and construction needs to
  read clearly
- You want validation to happen at one clear point (the `.build()` call)
- Constructing config objects, requests, queries, or UI components with
  many knobs

## ❌ When it's overkill

- The object has 1–3 simple fields — a plain constructor or object
  literal is clearer
- No meaningful defaults or validation logic to centralize

---

## 🔗 Related patterns

- **Factory Pattern** — Factory picks *which class* to instantiate;
  Builder assembles *one* object's fields step by step
- **Fluent interfaces** in general (e.g. query builders like Knex/Prisma's
  `.where().orderBy().limit()`) are Builder pattern in disguise

---

## 🧵 See it in code

Full runnable example: [`builder.ts`](./builder.ts)
