// ============================================================================
// ADAPTER PATTERN
// Convert one interface into another that your code expects — like a
// physical power plug adapter. Used heavily when integrating a third-party
// library / legacy system whose API shape doesn't match what your app wants.
// ============================================================================

// --- Step 1: The interface YOUR application code expects -------------------
interface Logger {
  info(message: string): void;
  error(message: string): void;
}

// --- Step 2: A third-party library with an INCOMPATIBLE shape --------------
// Imagine this comes from an npm package you don't control — you can't just
// edit it to match your `Logger` interface.
class LegacyLoggerLibrary {
  // Different method name AND different signature (level as first arg).
  logMessage(level: "INFO" | "ERROR" | "WARN", msg: string, timestamp: number) {
    console.log(`[${new Date(timestamp).toISOString()}] ${level}: ${msg}`);
  }
}

// --- Step 3: The ADAPTER — bridges LegacyLoggerLibrary -> Logger -----------
class LegacyLoggerAdapter implements Logger {
  // Wraps ("adapts") the incompatible object.
  constructor(private readonly legacyLogger: LegacyLoggerLibrary) {}

  info(message: string): void {
    // Translate our simple call into whatever shape the legacy API needs.
    this.legacyLogger.logMessage("INFO", message, Date.now());
  }

  error(message: string): void {
    this.legacyLogger.logMessage("ERROR", message, Date.now());
  }
}

// --- Step 4: Application code depends ONLY on the `Logger` interface -------
class PaymentProcessor {
  constructor(private readonly logger: Logger) {}

  process(amount: number): void {
    this.logger.info(`Processing payment of $${amount}`);
    // ... real payment logic ...
    this.logger.info(`Payment of $${amount} completed`);
  }
}

// --- Usage -------------------------------------------------------------
const legacyLib = new LegacyLoggerLibrary();
const adaptedLogger: Logger = new LegacyLoggerAdapter(legacyLib);

const processor = new PaymentProcessor(adaptedLogger);
processor.process(200);

// ============================================================================
// A SECOND CLASSIC EXAMPLE: adapting between two different payment SDKs.
// ============================================================================

interface PaymentGateway {
  pay(amountInDollars: number): void;
}

// A third-party SDK that only speaks in CENTS and has its own method name.
class ThirdPartyStripeSdk {
  createCharge(amountInCents: number) {
    console.log(`Stripe SDK charging ${amountInCents} cents`);
  }
}

class StripeAdapter implements PaymentGateway {
  constructor(private readonly stripeSdk: ThirdPartyStripeSdk) {}

  pay(amountInDollars: number): void {
    // Adapter handles the unit conversion AND the method name mismatch.
    this.stripeSdk.createCharge(amountInDollars * 100);
  }
}

const gateway: PaymentGateway = new StripeAdapter(new ThirdPartyStripeSdk());
gateway.pay(19.99);

// ============================================================================
// WHY THIS MATTERS:
// - You never modify the third-party library's source.
// - Your application code (PaymentProcessor, or anything using
//   PaymentGateway) never even knows an adapter exists — it just sees the
//   interface it expects.
// - If you swap the legacy library for a new one later, you only rewrite
//   the adapter, not every consumer.
// ============================================================================
