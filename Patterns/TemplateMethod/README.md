# 📐 Template Method Pattern

> **One-liner:** Fix the *sequence* of steps in a base class; let
> subclasses fill in only the steps that actually differ.

---

## 📌 The Problem — duplicated algorithm skeletons

```ts
class CsvImporter {
  import(path) {
    const raw = readCsv(path);
    const data = parseCsv(raw);
    validate(data);   // 🚨 duplicated
    save(data);       // 🚨 duplicated
    logDone();        // 🚨 duplicated
  }
}
class JsonImporter {
  import(path) {
    const raw = readJson(path);
    const data = parseJson(raw);
    validate(data);   // 🚨 duplicated again
    save(data);       // 🚨 duplicated again
    logDone();        // 🚨 duplicated again
  }
}
```

Every importer re-implements the *entire* sequence, even though only two
steps actually differ.

---

## ✅ The Fix — one fixed skeleton, pluggable steps

```
                 ┌───────────────────────────────┐
                 │      DataImporter (abstract)     │
                 │                                   │
                 │  import(path) {                   │  ← the TEMPLATE METHOD
                 │    readFile()      ◄── abstract    │    (fixed sequence,
                 │    parse()         ◄── abstract    │     never overridden)
                 │    validate()      ◄── concrete    │
                 │    save()          ◄── concrete    │
                 │    logCompletion() ◄── concrete    │
                 │  }                                 │
                 └───────────────┬───────────────────┘
                                  │ extends
                ┌──────────────────┼──────────────────┐
                ▼                                     ▼
      ┌────────────────────┐               ┌────────────────────┐
      │   CsvImporter          │               │   JsonImporter         │
      │  readFile(): CSV logic  │               │  readFile(): JSON logic │
      │  parse(): CSV logic     │               │  parse(): JSON logic    │
      └────────────────────┘               └────────────────────┘
```

`validate()`, `save()`, and `logCompletion()` are written **once**, in
the base class. Every subclass gets them automatically and can never
forget to call them or run them out of order — `import()` owns the
sequence.

---

## 🪝 Hooks — optional steps

```ts
protected beforeImport(): void {
  // default: no-op — subclasses MAY override, but don't have to
}
```

A "hook" is a step with a harmless default implementation. Subclasses
that care can override it; the rest just inherit the no-op.

---

## 🧠 Template Method vs Strategy

| | Template Method | Strategy |
|---|---|---|
| Mechanism | Inheritance (override specific steps) | Composition (inject a whole algorithm object) |
| Varies | *Parts* of one algorithm | The *entire* algorithm |
| Flexibility | Fixed at compile time (which subclass) | Swappable at runtime (which strategy object) |

Both fight the same enemy (duplicated/branching algorithms) with
different tools.

---

## ✅ When to use

- Multiple classes share the same overall algorithm structure but differ
  in specific steps (importers, exporters, report generators, request
  lifecycle handlers)
- You want to guarantee a fixed sequence (e.g. always validate before
  saving) that subclasses can't skip or reorder

## ❌ When it's overkill

- Only one variant exists — no need for the abstract base yet
- The steps need to be swapped at *runtime* rather than fixed per class —
  reach for Strategy instead

---

## 🔗 Related patterns

- **Strategy Pattern** — composition-based sibling; see comparison above
- **Factory Method** — often used alongside Template Method to let
  subclasses decide *which* object to create as one of the steps

---

## 🧵 See it in code

Full runnable example: [`template-method.ts`](./template-method.ts)
