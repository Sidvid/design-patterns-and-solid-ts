// ============================================================================
// CHAIN OF RESPONSIBILITY PATTERN
// Pass a request along a chain of handlers. Each handler decides: "can I
// handle this? if not, pass it to the next handler." The sender doesn't
// need to know WHICH handler will eventually process the request.
// ============================================================================

// --- The request shape flowing through the chain ----------------------------
interface HttpRequestContext {
  path: string;
  hasAuthToken: boolean;
  body: unknown;
}

// --- The base handler: holds a reference to the NEXT handler in the chain --
abstract class Middleware {
  private next?: Middleware;

  // Wires up the chain: a.setNext(b).setNext(c) => a -> b -> c
  setNext(next: Middleware): Middleware {
    this.next = next;
    return next; // returned so calls can be chained fluently
  }

  // Template method: subclasses implement `handle`, base class manages
  // passing control onward via `passToNext`.
  abstract handle(ctx: HttpRequestContext): string | null;

  protected passToNext(ctx: HttpRequestContext): string | null {
    if (this.next) {
      return this.next.handle(ctx);
    }
    return null; // end of the chain, nobody rejected the request
  }
}

// --- Concrete handlers — each does ONE job, then passes along ---------------
class AuthMiddleware extends Middleware {
  handle(ctx: HttpRequestContext): string | null {
    console.log("🔐 AuthMiddleware checking token...");
    if (!ctx.hasAuthToken) {
      return "401 Unauthorized"; // chain stops here — request rejected
    }
    return this.passToNext(ctx); // authorized, let the next handler look
  }
}

class RateLimitMiddleware extends Middleware {
  private requestCount = 0;
  private readonly limit = 5;

  handle(ctx: HttpRequestContext): string | null {
    console.log("🚦 RateLimitMiddleware checking limits...");
    this.requestCount++;
    if (this.requestCount > this.limit) {
      return "429 Too Many Requests"; // chain stops here
    }
    return this.passToNext(ctx);
  }
}

class ValidationMiddleware extends Middleware {
  handle(ctx: HttpRequestContext): string | null {
    console.log("📋 ValidationMiddleware checking request body...");
    if (ctx.body === null || ctx.body === undefined) {
      return "400 Bad Request: missing body";
    }
    return this.passToNext(ctx);
  }
}

class RequestHandler extends Middleware {
  handle(ctx: HttpRequestContext): string | null {
    console.log(`✅ Handling request for ${ctx.path}`);
    return "200 OK";
  }
}

// --- Build the chain: Auth -> RateLimit -> Validation -> final handler -----
const auth = new AuthMiddleware();
const rateLimit = new RateLimitMiddleware();
const validation = new ValidationMiddleware();
const finalHandler = new RequestHandler();

auth.setNext(rateLimit).setNext(validation).setNext(finalHandler);

// --- Usage -------------------------------------------------------------
console.log(
  auth.handle({ path: "/orders", hasAuthToken: true, body: { item: "book" } })
);
console.log("---");
console.log(auth.handle({ path: "/orders", hasAuthToken: false, body: {} }));
console.log("---");
console.log(auth.handle({ path: "/orders", hasAuthToken: true, body: null }));

// ============================================================================
// THIS IS EXACTLY HOW MIDDLEWARE WORKS IN EXPRESS/KOA/NEST:
//
//   app.use(authMiddleware)
//   app.use(rateLimitMiddleware)
//   app.use(validationMiddleware)
//   app.use(finalRouteHandler)
//
// Each middleware calls `next()` to pass control forward, or short-circuits
// the chain by sending a response early (exactly like returning a status
// here instead of calling `passToNext`).
//
// WHY THIS MATTERS:
// - The client (whoever calls `auth.handle(request)`) doesn't know or care
//   how many handlers exist or in what order — it just gets a result.
// - Adding a new check (e.g. logging, CORS) = adding one more handler to
//   the chain, with ZERO changes to existing handlers.
// ============================================================================
