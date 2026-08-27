// ============================================================================
// FACTORY PATTERN
// Instead of calling `new SomeClass()` directly all over your codebase,
// centralize object creation in one place (a "factory"). The caller asks
// for "a thing that does X" and doesn't need to know which concrete class
// gets built.
// ============================================================================

// --- The family of products the factory can create --------------------------
interface Notifier {
  send(message: string): void;
}

class EmailNotifier implements Notifier {
  send(message: string): void {
    console.log(`📧 Email sent: ${message}`);
  }
}

class SmsNotifier implements Notifier {
  send(message: string): void {
    console.log(`📱 SMS sent: ${message}`);
  }
}

class PushNotifier implements Notifier {
  send(message: string): void {
    console.log(`🔔 Push notification sent: ${message}`);
  }
}

// --- The type of "recipe" the factory understands ---------------------------
type NotifierType = "email" | "sms" | "push";

// --- The Factory: one place decides WHICH concrete class gets built ---------
class NotifierFactory {
  // Static method = you don't need an instance of the factory to use it.
  static create(type: NotifierType): Notifier {
    switch (type) {
      case "email":
        return new EmailNotifier();
      case "sms":
        return new SmsNotifier();
      case "push":
        return new PushNotifier();
      default:
        // Exhaustiveness check: if a new NotifierType is added but not
        // handled above, TypeScript will flag `type` as not assignable to
        // `never` here at compile time.
        const _exhaustive: never = type;
        throw new Error(`Unknown notifier type: ${_exhaustive}`);
    }
  }
}

// --- Usage: caller never writes `new EmailNotifier()` directly -------------
function notifyUser(type: NotifierType, message: string) {
  // The calling code only deals with the abstract `Notifier` interface.
  const notifier: Notifier = NotifierFactory.create(type);
  notifier.send(message);
}

notifyUser("email", "Your order has shipped!");
notifyUser("sms", "Your OTP is 4821");
notifyUser("push", "You have a new message");

// ============================================================================
// WHY THIS MATTERS:
// - Adding a new channel (e.g. "slack") means touching ONLY the factory,
//   not every call site that creates notifiers.
// - Object-creation logic (which might involve config lookups, env checks,
//   picking a provider based on feature flags, etc.) lives in ONE place.
// - Client code depends on the `Notifier` interface, never concrete classes
//   — this pairs naturally with Dependency Injection.
// ============================================================================
