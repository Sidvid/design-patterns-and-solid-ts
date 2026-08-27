// ============================================================================
// DEPENDENCY INJECTION (DI)
// Instead of a class creating its own dependencies, they are "injected" from
// the outside (usually via the constructor). This flips who is in control of
// creating objects -> that's why it's also called "Inversion of Control".
// ============================================================================

// --- Without DI (the problem) ---------------------------------------------
// class UserService {
//   private paymentService = new PaymentService(); // <-- hard-coded dependency
// }
// Problem: UserService is now permanently welded to PaymentService.
// You can't swap it for a FakePaymentService in tests, or a StripePaymentService
// in prod vs a MockPaymentService in dev, without editing UserService itself.

// --- Step 1: Define an abstraction (interface) -----------------------------
// Depend on a contract, not a concrete class. This is what makes swapping
// implementations possible later (Dependency Inversion Principle in action).
interface PaymentService {
  charge(amount: number): void;
}

// --- Step 2: Concrete implementations of that abstraction -------------------
class StripePaymentService implements PaymentService {
  charge(amount: number): void {
    console.log(`[Stripe] Charging $${amount}`);
  }
}

class PaypalPaymentService implements PaymentService {
  charge(amount: number): void {
    console.log(`[PayPal] Charging $${amount}`);
  }
}

// A fake used purely for unit tests — no real network/API calls.
class FakePaymentService implements PaymentService {
  public chargedAmounts: number[] = [];
  charge(amount: number): void {
    this.chargedAmounts.push(amount); // just record it, don't actually call anything
  }
}

// --- Step 3: Inject the dependency instead of creating it internally -------
class UserService {
  // The class asks for "something that can charge()" — it doesn't care HOW.
  // "private readonly" here both declares the field AND assigns it from the
  // constructor argument (TypeScript shorthand for property + assignment).
  constructor(private readonly paymentService: PaymentService) {}

  checkout(amount: number): void {
    // UserService only knows the interface, never the concrete class.
    this.paymentService.charge(amount);
  }
}

// --- Step 4: Compose the object graph from OUTSIDE (the "injector") --------
// This is usually done at the app's entry point / a DI container, not
// scattered around business logic.
const stripe = new StripePaymentService();
const userServiceProd = new UserService(stripe); // production wiring
userServiceProd.checkout(100);

const fake = new FakePaymentService();
const userServiceTest = new UserService(fake); // test wiring — no real charge happens
userServiceTest.checkout(50);
console.log("Test recorded charges:", fake.chargedAmounts); // [50]

// Swapping providers (Stripe -> PayPal) requires ZERO changes to UserService.
const paypal = new PaypalPaymentService();
const userServiceAlt = new UserService(paypal);
userServiceAlt.checkout(75);

// ============================================================================
// KEY IDEA: UserService never says `new StripePaymentService()` itself.
// The dependency is handed to it ("injected") — usually through the
// constructor (constructor injection, shown here), but also possible via
// a setter (setter injection) or directly on a property (property injection).
// ============================================================================
