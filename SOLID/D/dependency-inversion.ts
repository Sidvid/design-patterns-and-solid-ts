// ============================================================================
// D — DEPENDENCY INVERSION PRINCIPLE (DIP)
// High-level modules should not depend on low-level modules — BOTH should
// depend on abstractions. Abstractions should not depend on details;
// details should depend on abstractions.
//
// "High-level" = business logic / policy (e.g. "checkout a cart")
// "Low-level"  = implementation details (e.g. "talk to Stripe's API")
// DIP says the high-level policy should never be welded directly to a
// specific low-level implementation.
// ============================================================================

// --- ❌ BAD: the high-level module depends DIRECTLY on a low-level module -
class StripePaymentServiceBad {
  charge(amount: number): void {
    console.log(`[Stripe SDK] Charging $${amount}`);
  }
}

class CheckoutServiceBad {
  // CheckoutService (high-level: "the policy of checking out") is
  // hard-wired to StripePaymentServiceBad (low-level: "a specific SDK
  // integration"). If you ever need PayPal too, or want to unit test
  // checkout without hitting Stripe, you're stuck.
  private payment = new StripePaymentServiceBad();

  checkoutWithReceipt(amount: number): void {
    this.payment.charge(amount);
    console.log("🧾 Receipt printed");
  }
}
new CheckoutServiceBad().checkoutWithReceipt(50); // kept only to illustrate the smell above

// ============================================================================
// ✅ GOOD: both sides depend on an ABSTRACTION, neither depends on the other
// ============================================================================

// The abstraction — owned conceptually by the high-level policy, not by
// any particular payment provider's SDK shape.
interface PaymentMethod {
  pay(amount: number): void;
}

// Low-level detail #1 — depends ON the abstraction (implements it).
class CardPayment implements PaymentMethod {
  pay(amount: number): void {
    console.log(`💳 Paid $${amount} by card`);
  }
}

// Low-level detail #2 — a completely different implementation, same abstraction.
class PayPalPayment implements PaymentMethod {
  pay(amount: number): void {
    console.log(`🅿️  Paid $${amount} via PayPal`);
  }
}

// A fake used purely for tests — no real network calls, same abstraction.
class FakePayment implements PaymentMethod {
  public amountsCharged: number[] = [];
  pay(amount: number): void {
    this.amountsCharged.push(amount);
  }
}

// The HIGH-LEVEL module now depends only on `PaymentMethod` (the
// abstraction) — never on CardPayment, PayPalPayment, or any SDK detail.
class CheckoutService {
  constructor(private readonly paymentMethod: PaymentMethod) {}

  checkout(amount: number): void {
    this.paymentMethod.pay(amount);
    console.log("🧾 Receipt printed");
  }
}

// --- Usage -------------------------------------------------------------
const prodCheckout = new CheckoutService(new CardPayment());
prodCheckout.checkout(100);

const paypalCheckout = new CheckoutService(new PayPalPayment());
paypalCheckout.checkout(60);

const fake = new FakePayment();
const testCheckout = new CheckoutService(fake); // no real payment provider touched
testCheckout.checkout(25);
console.log("Test recorded charges:", fake.amountsCharged); // [25]

// ============================================================================
// WHY THIS MATTERS:
// - CheckoutService (the important BUSINESS POLICY) no longer cares which
//   payment provider exists underneath — Stripe, PayPal, or a test fake
//   are all just implementations of the SAME abstraction.
// - Notice the DIRECTION of dependency: in the bad version, high-level
//   CheckoutServiceBad depended DOWNWARD on low-level
//   StripePaymentServiceBad. In the good version, BOTH CheckoutService
//   (high-level) AND CardPayment (low-level) depend UPWARD on the shared
//   `PaymentMethod` abstraction — the dependency direction is INVERTED.
// - This is the PRINCIPLE; DEPENDENCY INJECTION (see the Patterns folder)
//   is the TECHNIQUE most commonly used to satisfy it — the abstraction
//   is defined, then the concrete implementation is "injected" from
//   outside (here, via the constructor) instead of being constructed
//   internally.
// ============================================================================
