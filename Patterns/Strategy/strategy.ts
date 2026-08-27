// ============================================================================
// STRATEGY PATTERN
// Define a family of interchangeable algorithms, put each behind the same
// interface, and let the algorithm be swapped at runtime — without the
// class using it needing if/else chains or knowing implementation details.
// ============================================================================

// --- Step 1: Define the strategy interface (the "shape" of the algorithm) --
interface DiscountStrategy {
  applyDiscount(price: number): number;
}

// --- Step 2: Concrete strategies — each is ONE interchangeable algorithm ---
class NoDiscount implements DiscountStrategy {
  applyDiscount(price: number): number {
    return price; // no change
  }
}

class PercentageDiscount implements DiscountStrategy {
  // The strategy can carry its own config/state (e.g. percentage value).
  constructor(private readonly percent: number) {}

  applyDiscount(price: number): number {
    return price - (price * this.percent) / 100;
  }
}

class FlatDiscount implements DiscountStrategy {
  constructor(private readonly amount: number) {}

  applyDiscount(price: number): number {
    return Math.max(0, price - this.amount); // never go negative
  }
}

// --- Step 3: The "context" class that USES a strategy without knowing which
// one — it just calls the shared interface method.
class ShoppingCart {
  // The strategy is injected (this pairs naturally with DI) and can be
  // swapped at any time via setStrategy().
  constructor(private strategy: DiscountStrategy) {}

  setStrategy(strategy: DiscountStrategy): void {
    this.strategy = strategy; // swap the algorithm at runtime
  }

  checkout(price: number): number {
    // ShoppingCart has ZERO idea whether this is a % off, flat discount,
    // or no discount — it just delegates to whatever strategy it holds.
    return this.strategy.applyDiscount(price);
  }
}

// --- Usage -------------------------------------------------------------
const cart = new ShoppingCart(new NoDiscount());
console.log("No discount:", cart.checkout(1000)); // 1000

cart.setStrategy(new PercentageDiscount(10)); // 10% off
console.log("10% off:", cart.checkout(1000)); // 900

cart.setStrategy(new FlatDiscount(150)); // flat $150 off
console.log("Flat $150 off:", cart.checkout(1000)); // 850

// ============================================================================
// WITHOUT STRATEGY, you'd typically see this anti-pattern:
//
//   checkout(price: number, discountType: string) {
//     if (discountType === "percentage") { ... }
//     else if (discountType === "flat") { ... }
//     else if (discountType === "none") { ... }
//     // every new discount type = editing this method again (violates
//     // the Open/Closed Principle)
//   }
//
// WITH STRATEGY, adding a new discount type = adding a new class.
// ShoppingCart's code never changes.
// ============================================================================
