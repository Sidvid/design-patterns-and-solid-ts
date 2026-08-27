# 4️⃣ Interface Segregation Principle (ISP)

> **One-liner:** Don't force a class to implement methods it has no
> business having.

---

## 📌 The Problem — one fat interface, forced on everyone

```
                ┌─────────────────────────┐
                │      VehiclePartsBad        │
                │   steering()                  │
                │   wheels()                     │
                │   jets()                        │
                └────────────▲──────────────────┘
                              │ implements (ALL THREE, whether it makes sense or not)
              ┌────────────────┼────────────────┐
              ▼                                 ▼
       ┌───────────────┐               ┌───────────────┐
       │    CarBad          │               │  AirplaneBad      │
       │  steering() ✅        │               │  steering() ❌ throws │
       │  wheels() ✅            │               │  wheels() ✅            │
       │  jets() ❌ throws         │               │  jets() ✅                │
       └───────────────┘               └───────────────┘
```

Every implementer is forced to have a method for a capability it might
not possess — either it throws, does nothing, or silently lies. Any code
that calls `.jets()` on something typed as `VehiclePartsBad` has no way
to know at compile time whether that call is even safe.

---

## ✅ The Fix — small, focused interfaces per capability

```
   ┌───────────────┐   ┌───────────────┐   ┌───────────────┐
   │   Steerable        │   │   HasWheels        │   │   HasJets            │
   │  steering()           │   │  wheels()             │   │  jets()                 │
   └───────▲───────┘   └───────▲───────┘   └───────▲───────┘
           │                    │                    │
      ┌─────┴──────┐    ┌────────┼────────┐    ┌──────┴──────┐
      │     Car        │    │       Airplane        │    │    Bicycle        │
      │  Steerable +      │    │   HasWheels +           │    │  Steerable +      │
      │  HasWheels          │    │   HasJets                 │    │  HasWheels          │
      └────────────┘    └────────────────┘    └────────────┘
```

Each class implements **only** the capabilities it genuinely has.
`Car` never has a `.jets()` method at all — not a throwing one, just none.

---

## 🎯 Functions depend on exactly what they need

```ts
function drive(vehicle: Steerable & HasWheels) { ... }
function takeOff(vehicle: HasJets) { ... }

drive(new Car())        // ✅ compiles
drive(new Bicycle())    // ✅ compiles
takeOff(new Airplane()) // ✅ compiles

drive(new Airplane())   // ❌ WON'T COMPILE — Airplane has no steering()
```

`drive()` doesn't ask for "any vehicle" (too broad, and would need a
runtime check for `.steering` existing). It asks for exactly "anything
steerable with wheels" — the compiler enforces the rest.

---

## 🧠 Real-world analogy

```
 🖨️ A single "OfficeMachine" interface with print(), scan(), fax()

 Forcing a basic USB printer to implement scan() and fax() (throwing
 "not supported") is exactly this smell. Split into Printable, Scannable,
 Faxable — a printer implements just Printable, a multi-function device
 implements all three.
```

---

## ✅ When to apply

- An interface has methods that only SOME implementers can meaningfully
  support
- You find yourself writing `throw new Error("not supported")` inside an
  interface implementation
- You want functions to depend on the *smallest* possible contract they
  actually need

## ❌ When it's overkill

- Every implementer of an interface genuinely uses every method — sub-
  dividing further just adds indirection with no real benefit

---

## 🔗 Related patterns

- **Liskov Substitution Principle** — fat interfaces are a common root
  cause of LSP violations (a forced, unsupportable method is exactly what
  broke `Penguin.fly()` in the LSP example)
- **Adapter Pattern** — sometimes used to bridge a fat legacy interface
  down to the smaller one your code actually needs

---

## 🧵 See it in code

Full runnable example: [`interface-ssegregation.ts`](./interface-ssegregation.ts)
