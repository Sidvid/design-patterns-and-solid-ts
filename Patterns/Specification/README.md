# 📏 Specification Pattern

> **One-liner:** Turn a business rule into an object you can name, test,
> reuse, and combine like boolean logic.

---

## 📌 The Problem — inline conditions duplicated everywhere

```ts
products.filter(p => p.category === "electronics" && p.price < 500 && p.inStock);
// ...somewhere else in the codebase...
products.filter(p => p.price < 500 && p.inStock); // 🚨 slightly different, duplicated
// ...and in validation code, the SAME rule gets rewritten AGAIN...
if (p.category === "electronics" && p.price < 500 && p.inStock) { ... } // 🚨
```

The rule "affordable, in-stock electronics" isn't a *thing* anywhere in
the code — it's just an ad-hoc expression, copy-pasted and drifting
slightly out of sync each time.

---

## ✅ The Fix — name the rule, make it an object

```
                ┌─────────────────────────┐
                │      Specification<T>      │   <-- interface
                │   isSatisfiedBy(candidate)  │
                └────────────▲───────────────┘
                              │ implements
        ┌──────────────────────┼──────────────────────┐
        ▼                      ▼                      ▼
┌────────────────┐   ┌────────────────────┐   ┌────────────────────┐
│   InStock         │   │   PriceBelow(500)     │   │  InCategory("elec.")  │
└────────────────┘   └────────────────────┘   └────────────────────┘
```

Each rule is now a small, named, independently testable class.

---

## 🧩 Specifications combine like boolean logic

```
InCategory("electronics")
   .and(PriceBelow(500))
   .and(InStock())

              is really just:

     AndSpecification(
       AndSpecification(InCategory(...), PriceBelow(...)),
       InStock()
     )
```

```
products.filter(p => affordableInStockElectronics.isSatisfiedBy(p))
```

Want a different rule? Compose different pieces — no new duplicated
condition needed:

```
cheapOrFurniture = PriceBelow(100).or(InCategory("furniture"))
```

```
     PriceBelow(100)  ───┐
                          OR  ──▶  cheapOrFurniture
     InCategory("furniture") ───┘
```

---

## 🧠 Mental model: Lego bricks for business rules

```
  Small, single-purpose bricks:      Combine into bigger structures:

  [InStock]  [PriceBelow]  [InCategory]  →  [InCategory AND PriceBelow AND InStock]
```

Each brick is simple and tested in isolation. Complex rules are just
combinations — never a monolithic, hard-to-read condition.

---

## ✅ When to use

- The same business rule needs to be checked in multiple places
  (filtering lists, validating input, guarding an action)
- Rules need to combine in different ways depending on context
- You want business rules to be unit-testable independent of any UI or
  database

## ❌ When it's overkill

- A condition is used exactly once and will never be reused or combined
  — a plain inline `if` is simpler

---

## 🔗 Related patterns

- **Repository Pattern** — often paired: `repo.findBySpecification(spec)`
  translates the specification into a real DB query (e.g. a `WHERE`
  clause), so the SAME rule object works for both in-memory filtering and
  real persistence
- **Strategy Pattern** — related idea (interchangeable objects behind one
  interface), but Specification objects are specifically yes/no
  predicates meant to be combined logically

---

## 🧵 See it in code

Full runnable example: [`specification.ts`](./specification.ts)
