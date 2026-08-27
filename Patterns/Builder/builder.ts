// ============================================================================
// BUILDER PATTERN
// Construct a complex object STEP BY STEP, instead of via one constructor
// with a huge number of parameters (many of them optional). Useful when an
// object has many optional fields and construction needs to be readable.
// ============================================================================

// --- The complex object we want to build ------------------------------------
interface HttpRequest {
  url: string;
  method: "GET" | "POST" | "PUT" | "DELETE";
  headers: Record<string, string>;
  body?: string;
  timeoutMs?: number;
  retries?: number;
}

// --- Without a builder, this is the alternative (BAD): ----------------------
// function makeRequest(url, method, headers, body, timeoutMs, retries) {...}
// makeRequest("api.com", "POST", {}, undefined, 5000, undefined) // 🚨 what
// do all these positional args even mean at the call site?

// --- THE BUILDER -------------------------------------------------------
class HttpRequestBuilder {
  // Sensible defaults live here, not scattered across every call site.
  private request: HttpRequest = {
    url: "",
    method: "GET",
    headers: {},
  };

  setUrl(url: string): this {
    this.request.url = url;
    return this; // returning `this` enables METHOD CHAINING
  }

  setMethod(method: HttpRequest["method"]): this {
    this.request.method = method;
    return this;
  }

  addHeader(key: string, value: string): this {
    this.request.headers[key] = value;
    return this;
  }

  setBody(body: string): this {
    this.request.body = body;
    return this;
  }

  setTimeout(ms: number): this {
    this.request.timeoutMs = ms;
    return this;
  }

  setRetries(count: number): this {
    this.request.retries = count;
    return this;
  }

  // The final step: validate and hand back an IMMUTABLE finished object.
  build(): HttpRequest {
    if (!this.request.url) {
      throw new Error("URL is required to build a request"); // basic invariant check
    }
    return { ...this.request }; // return a copy so the builder can be reused safely
  }
}

// --- Usage: reads like a readable sentence, only sets what's needed --------
const request = new HttpRequestBuilder()
  .setUrl("https://api.example.com/orders")
  .setMethod("POST")
  .addHeader("Content-Type", "application/json")
  .addHeader("Authorization", "Bearer token123")
  .setBody(JSON.stringify({ item: "book", qty: 2 }))
  .setTimeout(5000)
  .setRetries(3)
  .build();

console.log(request);

// A second, much simpler request — only sets what it needs, rest use defaults.
const simpleGet = new HttpRequestBuilder()
  .setUrl("https://api.example.com/health")
  .build();

console.log(simpleGet);

// ============================================================================
// WHY THIS MATTERS:
// - No giant constructor like `new HttpRequest(url, method, headers, body,
//   timeout, retries, cache, redirectPolicy, ...)` where callers pass
//   `undefined` for 5 params they don't care about.
// - Each `.setX()` call is self-documenting — you immediately know what
//   value is being set, unlike a positional argument.
// - The object is only "final" after `.build()` — useful for validating
//   invariants (like requiring a URL) before the object can exist at all.
// ============================================================================
