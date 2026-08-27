// ============================================================================
// CIRCUIT BREAKER PATTERN
// Stop calling a service that's clearly failing, instead of hammering it
// (and wasting your own resources waiting on timeouts) — just like an
// electrical circuit breaker trips to stop current flow when there's a
// fault, instead of letting the wire keep overheating.
// ============================================================================

// --- The 3 states a circuit breaker can be in -------------------------------
type CircuitState = "CLOSED" | "OPEN" | "HALF_OPEN";
//   CLOSED     = normal operation, calls go through
//   OPEN       = tripped — calls fail IMMEDIATELY without even trying
//   HALF_OPEN  = testing the waters — let ONE call through to see if it recovered

class CircuitBreaker {
  private state: CircuitState = "CLOSED";
  private failureCount = 0;
  private lastFailureTime = 0;

  constructor(
    private readonly failureThreshold: number = 3, // trip after this many failures
    private readonly resetTimeoutMs: number = 5000 // how long to stay OPEN before testing again
  ) {}

  // Wraps ANY risky call — the caller doesn't need its own try/catch logic
  // for "is this service even healthy right now?"
  async call<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === "OPEN") {
      const timeSinceFailure = Date.now() - this.lastFailureTime;
      if (timeSinceFailure < this.resetTimeoutMs) {
        // Still cooling down — fail FAST, don't even attempt the call.
        throw new Error("🔴 Circuit is OPEN — failing fast, not calling the service");
      }
      // Cooldown elapsed — cautiously allow ONE test call through.
      console.log("🟡 Cooldown elapsed — moving to HALF_OPEN to test the service");
      this.state = "HALF_OPEN";
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (err) {
      this.onFailure();
      throw err;
    }
  }

  private onSuccess(): void {
    if (this.state === "HALF_OPEN") {
      console.log("🟢 Test call succeeded — closing the circuit, service has recovered");
    }
    this.failureCount = 0;
    this.state = "CLOSED"; // fully healthy again
  }

  private onFailure(): void {
    this.failureCount++;
    this.lastFailureTime = Date.now();

    if (this.state === "HALF_OPEN") {
      // The test call failed too — service still down, trip open again.
      console.log("🔴 Test call failed — reopening the circuit");
      this.state = "OPEN";
      return;
    }

    if (this.failureCount >= this.failureThreshold) {
      console.log(`🔴 Failure threshold (${this.failureThreshold}) reached — OPENING circuit`);
      this.state = "OPEN";
    }
  }

  getState(): CircuitState {
    return this.state;
  }
}

// --- A flaky remote service, for demonstration ------------------------------
let callCount = 0;
async function flakyRemoteService(): Promise<string> {
  callCount++;
  if (callCount <= 4) {
    throw new Error("Service unavailable"); // simulate a service that's down
  }
  return "success!"; // recovers after the 4th call
}

// --- Usage -------------------------------------------------------------
async function demo() {
  const breaker = new CircuitBreaker(3, 100); // trip after 3 fails, cool down 100ms

  for (let i = 1; i <= 8; i++) {
    try {
      const result = await breaker.call(() => flakyRemoteService());
      console.log(`Call ${i}: ✅ ${result} (state: ${breaker.getState()})`);
    } catch (err) {
      console.log(`Call ${i}: ❌ ${(err as Error).message} (state: ${breaker.getState()})`);
    }
    await new Promise((r) => setTimeout(r, 50)); // small delay between calls
  }
}
demo();

// ============================================================================
// WHY THIS MATTERS:
// - Without a circuit breaker, every failed call still pays the FULL cost
//   of attempting it (connection setup, timeout waiting, thread/socket
//   usage) — hundreds of callers hammering a dead service can cascade
//   into taking YOUR service down too.
// - CLOSED -> OPEN -> HALF_OPEN -> CLOSED is the standard state machine
//   (this is literally the State Pattern applied to failure handling).
// - Real-world libraries: Polly (.NET), resilience4j (Java), opossum
//   (Node.js) all implement this exact state machine.
// ============================================================================
