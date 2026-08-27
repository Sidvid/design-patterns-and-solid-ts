// ============================================================================
// I — INTERFACE SEGREGATION PRINCIPLE (ISP)
// Clients should not be forced to depend on methods they don't use.
// Prefer several small, focused interfaces over one big, "fat" interface
// that forces every implementer to deal with capabilities it doesn't have.
// ============================================================================

// --- ❌ BAD: one fat interface forces irrelevant methods on every class ----
interface VehiclePartsBad {
  steering: () => void;
  wheels: () => void;
  jets: () => void;
}

class CarBad implements VehiclePartsBad {
  steering() {
    console.log("🚗 Car has steering");
  }
  wheels() {
    console.log("🚗 Car has wheels");
  }
  // A car doesn't have jets — but the interface FORCES this method to
  // exist anyway. Now callers might call `.jets()` on a Car and get...
  // nothing. Or worse, a thrown error. Either way, it's a lie in the type.
  jets() {
    throw new Error("Cars don't have jets");
  }
}

class AirplaneBad implements VehiclePartsBad {
  // An airplane doesn't have a steering wheel either — same problem,
  // mirrored on the other side.
  steering() {
    throw new Error("Airplanes don't have a steering wheel");
  }
  wheels() {
    console.log("✈️  Airplane has wheels (for landing gear)");
  }
  jets() {
    console.log("✈️  Airplane has jets");
  }
}
new CarBad(); // kept only to illustrate the smell above
new AirplaneBad();

// ============================================================================
// ✅ GOOD: split the fat interface into small, focused capabilities
// ============================================================================

interface Steerable {
  steering(): void;
}
interface HasWheels {
  wheels(): void;
}
interface HasJets {
  jets(): void;
}

// Each vehicle implements ONLY the capabilities it genuinely has.
class Car implements Steerable, HasWheels {
  steering(): void {
    console.log("🚗 Car has steering");
  }
  wheels(): void {
    console.log("🚗 Car has wheels");
  }
  // No `.jets()` method exists here at all — because it shouldn't.
}

class Airplane implements HasWheels, HasJets {
  wheels(): void {
    console.log("✈️  Airplane has wheels (for landing gear)");
  }
  jets(): void {
    console.log("✈️  Airplane has jets");
  }
  // No `.steering()` method — an airplane genuinely doesn't have one.
}

class Bicycle implements Steerable, HasWheels {
  steering(): void {
    console.log("🚲 Bicycle has handlebars (steering)");
  }
  wheels(): void {
    console.log("🚲 Bicycle has wheels");
  }
}

// --- Functions can now depend on ONLY the capability they actually need --
function drive(vehicle: Steerable & HasWheels): void {
  vehicle.steering();
  vehicle.wheels();
}

function takeOff(vehicle: HasJets): void {
  vehicle.jets();
}

// --- Usage -------------------------------------------------------------
drive(new Car());
drive(new Bicycle());
takeOff(new Airplane());

// drive(new Airplane()); // ❌ won't compile — Airplane has no `steering()`,
// and TypeScript catches this at compile time instead of at a runtime crash.

// ============================================================================
// WHY THIS MATTERS:
// - Nobody is forced to implement (or fake, or throw inside) a method
//   that makes no sense for them.
// - Functions like `drive()` and `takeOff()` declare EXACTLY what
//   capability they depend on — not "any vehicle," but specifically
//   "anything steerable with wheels" or "anything with jets."
// - This is a close sibling of the Liskov Substitution Principle: fat
//   interfaces are a common ROOT CAUSE of LSP violations (a class forced
//   to implement a method it can't honestly support, like Penguin.fly()
//   in the LSP example, often traces back to an interface that was too
//   broad to begin with).
// ============================================================================
