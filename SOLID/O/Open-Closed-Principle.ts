// ============================================================================
// O — OPEN/CLOSED PRINCIPLE (OCP)
// Software entities (classes, modules, functions) should be OPEN for
// EXTENSION but CLOSED for MODIFICATION. In practice: you should be able
// to add new behavior WITHOUT editing existing, already-tested code.
// ============================================================================

// --- ❌ BAD: adding a new payment type means EDITING this method again -----
class PaymentServiceBad {
  pay(type: string, amount: number): void {
    if (type === "card") {
      console.log(`Paid $${amount} via card`);
    } else if (type === "upi") {
      console.log(`Paid $${amount} via UPI`);
    } else if (type === "paypal") {
      console.log(`Paid $${amount} via PayPal`);
    }
    // Adding "crypto" support means opening this method, adding another
    // `else if`, and re-testing the ENTIRE method — even though the
    // existing card/UPI/PayPal logic didn't need to change at all.
  }
}
new PaymentServiceBad().pay("card", 10); // kept only to illustrate the smell above

// ============================================================================
// ✅ GOOD: new payment types are ADDED as new classes, not new branches
// ============================================================================

// The abstraction every payment type must honor.
interface PaymentMethod {
  pay(amount: number): void;
}

class CardPayment implements PaymentMethod {
  pay(amount: number): void {
    console.log(`💳 Paid $${amount} via card`);
  }
}

class UpiPayment implements PaymentMethod {
  pay(amount: number): void {
    console.log(`📱 Paid $${amount} via UPI`);
  }
}

class PayPalPayment implements PaymentMethod {
  pay(amount: number): void {
    console.log(`🅿️  Paid $${amount} via PayPal`);
  }
}

// The class that USES payment methods never needs to change, no matter
// how many payment types get added in the future.
class PaymentService {
  pay(method: PaymentMethod, amount: number): void {
    method.pay(amount); // delegates — doesn't know or care WHICH method this is
  }
}

// --- Usage -------------------------------------------------------------
const paymentService = new PaymentService();
paymentService.pay(new CardPayment(), 100);
paymentService.pay(new UpiPayment(), 50);
paymentService.pay(new PayPalPayment(), 75);

// --- Adding crypto support later: a NEW class, ZERO changes above ----------
class CryptoPayment implements PaymentMethod {
  pay(amount: number): void {
    console.log(`₿ Paid $${amount} via crypto`);
  }
}
paymentService.pay(new CryptoPayment(), 200); // PaymentService untouched!

// ============================================================================
// WHY THIS MATTERS:
// - PaymentServiceBad.pay() had to be RE-OPENED and RE-TESTED for every
//   new payment type — risking regressions in code that already worked.
// - PaymentService.pay() has NEVER been touched since it was written —
//   every new payment type is purely additive (a new class implementing
//   PaymentMethod), never a modification to existing, working code.
// - "Closed for modification" doesn't mean "never edit the file again" —
//   it means the EXISTING, TESTED behavior doesn't get disturbed when
//   NEW behavior is added.
// - This is exactly the STRATEGY PATTERN (interchangeable algorithms
//   behind one interface) applied specifically to satisfy OCP.
// ============================================================================
