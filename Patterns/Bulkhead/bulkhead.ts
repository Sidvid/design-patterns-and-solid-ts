// ============================================================================
// BULKHEAD PATTERN
// Isolate resources (e.g. concurrent request slots) per dependency, so
// that one slow/failing dependency can't exhaust resources needed by
// UNRELATED parts of the system. Named after ship bulkheads — physical
// walls that keep a hull breach in one compartment from sinking the
// entire ship.
// ============================================================================

// --- Without bulkheads (the problem) ----------------------------------------
// A single shared thread/connection pool serving ALL downstream calls:
//
//   sharedPool.acquire() -> call PaymentService  (suddenly very slow!)
//   sharedPool.acquire() -> call PaymentService  (also stuck waiting)
//   sharedPool.acquire() -> call PaymentService  (also stuck waiting)
//   sharedPool.acquire() -> call SearchService   (BLOCKED — no slots left,
//                                                  even though SearchService
//                                                  itself is perfectly healthy!)
//
// One slow dependency starves every OTHER dependency of resources too.

// --- THE FIX: a separate, limited resource pool PER dependency -------------
class Bulkhead {
  private activeCount = 0;
  private readonly queue: Array<() => void> = [];

  constructor(private readonly maxConcurrent: number, private readonly name: string) {}

  // Runs `fn`, but only if this bulkhead's OWN concurrency limit allows it.
  // Calls beyond the limit wait in a queue scoped to just THIS bulkhead —
  // they never affect any other bulkhead's capacity.
  async run<T>(fn: () => Promise<T>): Promise<T> {
    if (this.activeCount >= this.maxConcurrent) {
      console.log(`⏸️  [${this.name}] At capacity (${this.maxConcurrent}) — queuing`);
      await new Promise<void>((resolve) => this.queue.push(resolve));
    }

    this.activeCount++;
    console.log(`▶️  [${this.name}] Running (active: ${this.activeCount}/${this.maxConcurrent})`);

    try {
      return await fn();
    } finally {
      this.activeCount--;
      const next = this.queue.shift();
      if (next) next(); // release the next queued caller for THIS bulkhead
    }
  }
}

// --- Each downstream dependency gets its OWN isolated bulkhead -------------
const paymentBulkhead = new Bulkhead(2, "PaymentService"); // max 2 concurrent calls
const searchBulkhead = new Bulkhead(5, "SearchService"); // max 5 concurrent calls, independent

function slowCall(ms: number, label: string): Promise<string> {
  return new Promise((resolve) => setTimeout(() => resolve(`${label} done`), ms));
}

// --- Usage: simulate PaymentService being slow, and SearchService staying fine
async function demo() {
  // Fire off 4 "payment" calls — but only 2 can run at once (the bulkhead's limit).
  const paymentCalls = Array.from({ length: 4 }, (_, i) =>
    paymentBulkhead.run(() => slowCall(1000, `payment-${i}`))
  );

  // Meanwhile, search calls use a COMPLETELY SEPARATE pool of capacity —
  // they are NOT blocked by the payment calls being slow/saturated.
  const searchCalls = Array.from({ length: 3 }, (_, i) =>
    searchBulkhead.run(() => slowCall(100, `search-${i}`))
  );

  const [paymentResults, searchResults] = await Promise.all([
    Promise.all(paymentCalls),
    Promise.all(searchCalls),
  ]);

  console.log("\nPayment results:", paymentResults);
  console.log("Search results:", searchResults); // finished FAST, unaffected by payment slowness
}
demo();

// ============================================================================
// WHY THIS MATTERS:
// - If PaymentService gets slow (its bulkhead saturates), SearchService's
//   OWN bulkhead has its own separate quota — searches keep working fine.
// - Without bulkheads, ONE overloaded dependency sharing a common
//   thread/connection pool can indirectly take down every OTHER feature
//   that also happens to share that pool.
// - Real-world implementations: separate database connection pools per
//   service, separate thread pools per downstream call type, Kubernetes
//   resource limits/quotas per pod, separate HTTP client instances with
//   their own connection limits per external API.
// ============================================================================
