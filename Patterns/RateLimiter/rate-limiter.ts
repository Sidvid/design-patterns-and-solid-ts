// ============================================================================
// RATE LIMITER PATTERN
// Cap how many requests a client can make in a given time window, to
// protect your service from being overwhelmed (accidentally or
// maliciously) and to enforce fair usage across clients.
// ============================================================================

// --- APPROACH 1: Fixed Window --------------------------------------------
// Simple: count requests within a fixed clock window (e.g. "this minute").
// Downside: bursts right at window boundaries can let through nearly 2x
// the intended rate (e.g. a burst at 0:59 and another at 1:01).
class FixedWindowRateLimiter {
  private windowStart = Date.now();
  private requestCount = 0;

  constructor(private readonly limit: number, private readonly windowMs: number) {}

  allow(): boolean {
    const now = Date.now();
    if (now - this.windowStart >= this.windowMs) {
      // New window — reset the counter.
      this.windowStart = now;
      this.requestCount = 0;
    }
    if (this.requestCount < this.limit) {
      this.requestCount++;
      return true;
    }
    return false; // over the limit for this window
  }
}

// --- APPROACH 2: Token Bucket --------------------------------------------
// A bucket holds up to `capacity` tokens. Tokens refill continuously over
// time at `refillRatePerSecond`. Each request costs 1 token. This allows
// SHORT BURSTS (spend saved-up tokens) while still enforcing a steady
// average rate — the industry-standard approach (used by AWS, Stripe, etc).
class TokenBucketRateLimiter {
  private tokens: number;
  private lastRefillTime = Date.now();

  constructor(
    private readonly capacity: number,
    private readonly refillRatePerSecond: number
  ) {
    this.tokens = capacity; // start full
  }

  private refill(): void {
    const now = Date.now();
    const elapsedSeconds = (now - this.lastRefillTime) / 1000;
    const tokensToAdd = elapsedSeconds * this.refillRatePerSecond;

    this.tokens = Math.min(this.capacity, this.tokens + tokensToAdd);
    this.lastRefillTime = now;
  }

  allow(): boolean {
    this.refill(); // top up tokens based on time elapsed since last check

    if (this.tokens >= 1) {
      this.tokens -= 1; // spend one token per request
      return true;
    }
    return false; // bucket empty — request rejected
  }
}

// --- Usage: per-client rate limiting (a Map keeps one bucket per user) ----
class ApiGateway {
  private readonly limiters = new Map<string, TokenBucketRateLimiter>();

  private getLimiterFor(clientId: string): TokenBucketRateLimiter {
    if (!this.limiters.has(clientId)) {
      // 5 requests/sec sustained, burst up to 10 at once
      this.limiters.set(clientId, new TokenBucketRateLimiter(10, 5));
    }
    return this.limiters.get(clientId)!;
  }

  handleRequest(clientId: string): string {
    const limiter = this.getLimiterFor(clientId);
    if (!limiter.allow()) {
      return "429 Too Many Requests";
    }
    return "200 OK";
  }
}

// --- Demo ----------------------------------------------------------------
const gateway = new ApiGateway();
console.log("--- Bursting 12 requests instantly for client-A (bucket capacity: 10) ---");
for (let i = 1; i <= 12; i++) {
  console.log(`Request ${i}: ${gateway.handleRequest("client-A")}`);
}

console.log("\n--- client-B is unaffected — it has its OWN separate bucket ---");
console.log(`client-B request: ${gateway.handleRequest("client-B")}`);

// ============================================================================
// WHY THIS MATTERS:
// - Protects your service/infra from being overwhelmed by a single
//   misbehaving client (buggy retry loop, scraper, or an actual attack).
// - Enforces FAIR USAGE — one client's burst can't starve others (paired
//   naturally with per-client buckets, as shown above).
// - Token Bucket is preferred over Fixed Window in production because it
//   allows legitimate short bursts while still capping the long-run
//   average rate smoothly, without the "boundary burst" problem.
// - Real systems usually implement this with Redis (`INCR` + `EXPIRE`, or
//   Redis's own rate-limiting patterns) so the limiter state is shared
//   across multiple server instances, not just one process's memory.
// ============================================================================
