# 3️⃣ Liskov Substitution Principle (LSP)

> **One-liner:** A subclass must be safely usable anywhere its parent is
> expected — no surprises, no broken promises.

---

## 📌 The Problem — Penguin "is-a" Bird, but lies about it

```
             class Bird
        ┌─────────────────┐
        │   fly(): void      │  ← the promise every Bird makes
        └─────────▲──────────┘
                  │ extends
        ┌─────────┴──────────┐
        │      Penguin           │
        │  fly() { throw }         │  ← breaks the promise!
        └─────────────────────┘
```

```ts
function makeBirdsFly(birds: Bird[]) {
  for (const bird of birds) bird.fly(); // trusts the Bird contract
}

makeBirdsFly([new Bird(), new Penguin()]);
// 💥 Runtime crash — but the bug ISN'T in makeBirdsFly().
// makeBirdsFly correctly trusted what "Bird" promised.
// Penguin is the one that broke the contract.
```

This is the dangerous kind of bug: it doesn't fail at compile time, it
waits to explode at **runtime**, in whatever code happened to loop over
a list that includes a Penguin.

---

## ✅ The Fix — model only what's genuinely true for every subtype

```
                  abstract class Bird2
              ┌────────────────────┐
              │   makeSound(): void    │  ← EVERY bird can genuinely do this
              └──────────▲─────────────┘
                          │ extends
          ┌────────────────┴─────────────────┐
          ▼                                   ▼
   ┌───────────────┐                  ┌───────────────┐
   │    Sparrow        │                  │    Penguin2       │
   │  implements          │                  │  swim()             │  ← its OWN
   │  FlyingBird           │                  │  (no FlyingBird)    │    honest
   │  fly() ✅               │                  │                     │    capability
   └───────────────┘                  └───────────────┘
```

```ts
function makeThemFly(flyers: FlyingBird[]) {
  for (const f of flyers) f.fly(); // 100% safe
}

makeThemFly([sparrow]);   // ✅ compiles and runs fine
makeThemFly([penguin]);   // ❌ WON'T EVEN COMPILE — TypeScript catches
                          //    the mistake before it ever ships
```

By only implementing `FlyingBird` on things that truly fly, the **type
system itself** prevents the Penguin mistake — instead of discovering it
in production when `bird.fly()` throws.

---

## 🧠 The Rectangle/Square trap (the other classic example)

```ts
class Rectangle {
  setWidth(w)  { this.width = w; }
  setHeight(h) { this.height = h; }
  area() { return this.width * this.height; }
}
class Square extends Rectangle {
  setWidth(w)  { this.width = this.height = w; }  // surprising side effect!
  setHeight(h) { this.width = this.height = h; }  // surprising side effect!
}
```

```
rect.setWidth(5); rect.setHeight(10); rect.area()

  If rect is a Rectangle:  → 50   (expected)
  If rect is a Square:     → 100  (SURPRISE — setHeight also changed width)
```

A `Square` **is** a rectangle geometrically — but it doesn't **behave**
like one when you substitute it in code that calls `setWidth`/`setHeight`
independently. That's an LSP violation even though the inheritance
"makes sense" on paper.

---

## 🔍 The real test for "is-a"

> Can every piece of code written against the PARENT type use the CHILD
> type without knowing the difference, and without anything breaking?

```
Real-world "is-a":                Code "is-a" (what LSP actually checks):

A penguin IS a bird                Is a Penguin substitutable everywhere
biologically. ✅                     a "thing with fly()" is expected? ❌
```

Model the **contract** your code depends on, not the label from the real
world.

---

## ✅ When to apply

- Any time you reach for inheritance — ask "will every subclass honor
  every promise (return values, exceptions, side effects) the base class
  makes?"
- Designing interfaces so that implementers are only asked to promise
  what they can genuinely deliver

## ❌ Signs you should NOT force an "is-a" relationship

- A subclass needs to override a method just to throw / no-op it
- A subclass needs extra flags or type-checks (`if (bird instanceof
  Penguin) skip fly()`) at every call site — a strong signal the
  hierarchy is wrong; prefer separate interfaces (as `FlyingBird` above)

---

## 🔗 Related patterns

- **Interface Segregation Principle** — the fix here (splitting
  `FlyingBird` out from `Bird2`) is literally ISP applied to solve an LSP
  violation — the two principles work together constantly
- **Strategy Pattern** — composition-based alternative to inheritance
  when subclasses don't truly share behavior

---

## 🧵 See it in code

Full runnable example: [`Liskov-substitution-principle.ts`](./Liskov-substitution-principle.ts)
