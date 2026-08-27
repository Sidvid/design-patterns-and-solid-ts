// ============================================================================
// RETRY PATTERN
// Automatically re-attempt an operation that failed, since many failures
// (network blips, momentary service overload, timeouts) are TRANSIENT —
// they succeed if you just try again shortly after. Uses "exponential
// backoff" so retries don't hammer the failing service even harder.
// ============================================================================

interface RetryOptions {
  maxAttempts: number;
  baseDelayMs: number; // starting delay before the FIRST retry
}

// Generic helper: wraps any async function with retry-with-backoff logic.
async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: RetryOptions
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= options.maxAttempts; attempt++) {
    try {
      return await fn(); // success — return immediately, no more retries needed
    } catch (err) {
      lastError = err;
      console.log(`❌ Attempt ${attempt}/${options.maxAttempts} failed: ${(err as Error).message}`);

      if (attempt === options.maxAttempts) {
        break; // out of retries — stop trying, we'll throw below
      }

      // EXPONENTIAL BACKOFF: delay doubles each retry (1s, 2s, 4s, 8s...)
      // so we back off harder the more times we've already failed,
      // instead of retrying at a constant, potentially overwhelming rate.
      const delay = options.baseDelayMs * 2 ** (attempt - 1);

      // JITTER: add a small random amount so many clients retrying at
      // once don't all retry at EXACTLY the same moment (avoids a
      // "thundering herd" all hitting the recovering service together).
      const jitter = Math.random() * 100;

      console.log(`⏳ Waiting ${Math.round(delay + jitter)}ms before retrying...`);
      await new Promise((resolve) => setTimeout(resolve, delay + jitter));
    }
  }

  throw new Error(`All ${options.maxAttempts} attempts failed. Last error: ${(lastError as Error).message}`);
}

// --- A flaky operation that fails a couple times before succeeding --------
let attemptCounter = 0;
async function unreliableApiCall(): Promise<string> {
  attemptCounter++;
  if (attemptCounter < 3) {
    throw new Error("ECONNRESET: connection reset by peer"); // transient network error
  }
  return "✅ API call succeeded!";
}

// --- Usage -------------------------------------------------------------
async function demo() {
  try {
    const result = await retryWithBackoff(unreliableApiCall, {
      maxAttempts: 5,
      baseDelayMs: 200,
    });
    console.log(result);
  } catch (err) {
    console.log("Gave up:", (err as Error).message);
  }
}
demo();

// ============================================================================
// ⚠️ IMPORTANT: only retry OPERATIONS THAT ARE SAFE TO RETRY.
//
// - A GET request (read-only) is always safe to retry.
// - A POST that "charges a credit card" is DANGEROUS to retry blindly —
//   if the first attempt actually succeeded but the RESPONSE got lost
//   (not the request), retrying could charge the customer TWICE.
//
// The fix for that: make the operation IDEMPOTENT — e.g. attach a unique
// "idempotency key" to the request so the server can recognize "I already
// processed this exact request" and simply return the original result
// instead of doing the work again. Never retry non-idempotent writes
// without this safeguard.
//
// WHY THIS MATTERS:
// - Most transient failures (network blips, momentary 503s, timeouts)
//   resolve themselves within a second or two — Retry converts a
//   would-be hard failure into a slightly slower success.
// - Exponential backoff + jitter specifically PREVENT retries from
//   making an already-struggling service even worse.
// - Almost always paired with Circuit Breaker: retry a few times, but if
//   failures persist beyond a threshold, stop retrying and trip the
//   breaker instead.
// ============================================================================
