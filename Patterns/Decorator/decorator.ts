// ============================================================================
// DECORATOR PATTERN
// Wrap an object to ADD new behavior around it, without modifying the
// object's own class and without using subclassing/inheritance. Decorators
// can be stacked — each layer adds one more piece of behavior.
// ============================================================================

// --- Step 1: The shared interface, both the core object and its wrappers
// implement it, so callers can't tell them apart. ---------------------------
interface DataFetcher {
  fetch(url: string): string;
}

// --- Step 2: The core / base implementation ---------------------------------
class HttpDataFetcher implements DataFetcher {
  fetch(url: string): string {
    console.log(`🌐 Fetching ${url} over the network...`);
    return `<response data from ${url}>`;
  }
}

// --- Step 3: Decorators — each WRAPS a DataFetcher and adds ONE behavior ---
// Base class for decorators: holds the wrapped object ("the decoratee").
abstract class DataFetcherDecorator implements DataFetcher {
  constructor(protected readonly wrapped: DataFetcher) {}
  fetch(url: string): string {
    return this.wrapped.fetch(url); // by default, just delegate
  }
}

// Adds caching around ANY DataFetcher, without that fetcher knowing about it.
class CachingDataFetcher extends DataFetcherDecorator {
  private readonly cache = new Map<string, string>();

  fetch(url: string): string {
    if (this.cache.has(url)) {
      console.log(`⚡ Cache hit for ${url}`);
      return this.cache.get(url)!;
    }
    const result = super.fetch(url); // delegate to the wrapped fetcher
    this.cache.set(url, result);
    return result;
  }
}

// Adds logging around ANY DataFetcher.
class LoggingDataFetcher extends DataFetcherDecorator {
  fetch(url: string): string {
    console.log(`📝 [LOG] About to fetch: ${url}`);
    const result = super.fetch(url);
    console.log(`📝 [LOG] Finished fetching: ${url}`);
    return result;
  }
}

// Adds retry-on-failure around ANY DataFetcher.
class RetryingDataFetcher extends DataFetcherDecorator {
  constructor(wrapped: DataFetcher, private readonly maxRetries = 3) {
    super(wrapped);
  }

  fetch(url: string): string {
    let lastError: unknown;
    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        return super.fetch(url);
      } catch (err) {
        lastError = err;
        console.log(`🔁 Retry ${attempt}/${this.maxRetries} for ${url}`);
      }
    }
    throw lastError;
  }
}

// --- Usage: STACK decorators like layers -----------------------------------
// Order matters — read from inside out to see the actual call sequence.
let fetcher: DataFetcher = new HttpDataFetcher();
fetcher = new LoggingDataFetcher(fetcher); // wraps HttpDataFetcher
fetcher = new CachingDataFetcher(fetcher); // wraps LoggingDataFetcher
fetcher = new RetryingDataFetcher(fetcher); // wraps CachingDataFetcher

// One call now gets: retry-wrapping -> caching -> logging -> real HTTP fetch
fetcher.fetch("https://api.example.com/users/1");
console.log("--- calling again (should hit cache, but the cache lives on the");
console.log("    CachingDataFetcher layer, so logging still runs above it) ---");
fetcher.fetch("https://api.example.com/users/1");

// ============================================================================
// WHY THIS MATTERS:
// - HttpDataFetcher's source code was NEVER touched to add caching,
//   logging, or retries.
// - Any combination of these behaviors can be composed at runtime, in any
//   order, without creating a combinatorial explosion of subclasses like
//   `CachingLoggingRetryingHttpDataFetcher`.
// - Each decorator has a single responsibility (SRP) and can be tested in
//   isolation.
// ============================================================================
