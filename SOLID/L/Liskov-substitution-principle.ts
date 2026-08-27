// ============================================================================
// L — LISKOV SUBSTITUTION PRINCIPLE (LSP)
// A subclass should be usable ANYWHERE its parent class is expected,
// WITHOUT breaking the program. In plain terms: inheritance should model
// a genuine "is-a" relationship, and a subclass must honor every promise
// the parent class makes — not just its method names, but its BEHAVIOR.
// ============================================================================

// --- ❌ BAD: Penguin "is-a" Bird, but breaks the Bird contract --------------
class Bird {
  fly(): void {
    console.log("Flying");
  }
}

class Penguin extends Bird {
  fly(): void {
    // Penguin technically has a `fly()` method (satisfies the TYPE), but
    // calling it VIOLATES what callers of Bird.fly() rightfully expect.
    throw new Error("Penguins cannot fly");
  }
}

// Any code written generically against `Bird` now has a hidden landmine:
function makeBirdsFly(birds: Bird[]): void {
  for (const bird of birds) {
    bird.fly(); // this innocent-looking loop can CRASH if a Penguin sneaks in
  }
}
try {
  makeBirdsFly([new Bird(), new Penguin()]); // 💥 throws at runtime
} catch (err) {
  console.log("❌ Bad hierarchy blew up:", (err as Error).message);
}
// The bug isn't in makeBirdsFly() — it correctly trusts the Bird contract.
// The bug is that Penguin LIED about being substitutable for Bird.

// ============================================================================
// ✅ GOOD: model the hierarchy around what's ACTUALLY true for every subtype
// ============================================================================

// Only birds that can genuinely fly implement this capability.
abstract class Bird2 {
  abstract makeSound(): void; // every bird can do THIS, safely
}

interface FlyingBird {
  fly(): void;
}

class Sparrow extends Bird2 implements FlyingBird {
  makeSound(): void {
    console.log("Tweet tweet");
  }
  fly(): void {
    console.log("Flying");
  }
}

class Penguin2 extends Bird2 {
  makeSound(): void {
    console.log("Honk honk");
  }
  swim(): void {
    console.log("Swimming"); // Penguin gets its OWN true capability instead
  }
  // Notice: Penguin2 does NOT implement FlyingBird — because it's not true!
}

// Code that only cares about flying now ONLY accepts things that truly fly.
function makeThemFly(flyers: FlyingBird[]): void {
  for (const flyer of flyers) {
    flyer.fly(); // 100% safe — every item in this array is GUARANTEED to fly
  }
}

const sparrow = new Sparrow();
const penguin = new Penguin2();

makeThemFly([sparrow]); // ✅ safe — Sparrow genuinely implements FlyingBird
// makeThemFly([penguin]); // ❌ won't even COMPILE — TypeScript catches the
// mistake at compile time, instead of exploding at runtime like the bad version.

sparrow.makeSound(); // "Tweet tweet"
penguin.makeSound(); // "Honk honk"
penguin.swim(); // "Swimming" — Penguin has its own honest capability

// ============================================================================
// A SECOND CLASSIC EXAMPLE: the Rectangle/Square trap
// ============================================================================
// class Rectangle {
//   constructor(protected width: number, protected height: number) {}
//   setWidth(w: number) { this.width = w; }
//   setHeight(h: number) { this.height = h; }
//   area() { return this.width * this.height; }
// }
// class Square extends Rectangle {
//   setWidth(w: number) { this.width = this.height = w; }  // 🚨 surprising!
//   setHeight(h: number) { this.width = this.height = h; } // 🚨 surprising!
// }
// A function that does `rect.setWidth(5); rect.setHeight(10); expect area
// === 50` works for Rectangle but SILENTLY breaks for Square (area becomes
// 100, since setHeight also changed the width). Square LOOKS like an "is-a"
// Rectangle geometrically, but doesn't behave like one in code — a classic,
// widely-cited LSP violation.

// ============================================================================
// WHY THIS MATTERS:
// - LSP violations don't show up as compile errors in most bad designs
//   (Penguin's `fly()` throwing at RUNTIME is the dangerous kind of bug —
//   it hides until exactly the wrong moment in production).
// - When subtypes are modeled honestly (only claiming capabilities they
//   actually have), the TYPE SYSTEM itself prevents the mistake, as seen
//   with `makeThemFly([penguin])` failing to even compile above.
// - "Is-a" in the real world isn't the same as "is-a" in code — a Penguin
//   IS a bird biologically, but is NOT substitutable for "a thing that
//   flies" in your program's contract. Model the CONTRACT, not the label.
// ============================================================================
