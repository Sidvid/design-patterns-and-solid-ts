// ============================================================================
// SINGLETON PATTERN
// Ensure a class has EXACTLY ONE instance, and provide a single global
// access point to it. Commonly used for things that are expensive to
// create or must be shared: DB connection pools, config, loggers, caches.
// ============================================================================

class DatabaseConnectionPool {
  // The one and only instance lives on the class itself (static).
  private static instance: DatabaseConnectionPool | undefined;

  private readonly connections: string[] = [];

  // PRIVATE constructor — nobody outside this class can call `new
  // DatabaseConnectionPool()`. This is the mechanism that GUARANTEES
  // only one instance can ever be created.
  private constructor() {
    console.log("🔌 Creating the database connection pool (expensive!)");
    for (let i = 0; i < 5; i++) {
      this.connections.push(`connection-${i}`);
    }
  }

  // The single global access point. Creates the instance on first call,
  // then reuses it forever after ("lazy initialization").
  static getInstance(): DatabaseConnectionPool {
    if (!DatabaseConnectionPool.instance) {
      DatabaseConnectionPool.instance = new DatabaseConnectionPool();
    }
    return DatabaseConnectionPool.instance;
  }

  getConnection(): string {
    const conn = this.connections.pop();
    if (!conn) throw new Error("No available connections");
    return conn;
  }

  releaseConnection(conn: string): void {
    this.connections.push(conn);
  }
}

// --- Usage -------------------------------------------------------------
const poolA = DatabaseConnectionPool.getInstance();
const poolB = DatabaseConnectionPool.getInstance();

// Only ONE "Creating the database connection pool" log ever printed above,
// because poolB reuses the same instance poolA already created.
console.log("Same instance?", poolA === poolB); // true

const conn = poolA.getConnection();
console.log("Borrowed:", conn);
poolA.releaseConnection(conn);

// ============================================================================
// A MODERN ALTERNATIVE (module-level singleton — very common in Node.js):
// Since Node caches modules, a plain exported instance IS effectively a
// singleton, without needing the class-based ceremony above:
//
//   // db.ts
//   class DatabasePool { ... }
//   export const dbPool = new DatabasePool(); // created once per process
//
//   // usage elsewhere
//   import { dbPool } from "./db";
// ============================================================================

// ============================================================================
// ⚠️ CAUTION — Singleton is one of the most OVERUSED and CRITICIZED patterns:
// - It introduces GLOBAL MUTABLE STATE, which makes unit testing harder
//   (tests can leak state into each other via the shared instance).
// - It hides a dependency — any class can silently reach for
//   `DatabaseConnectionPool.getInstance()` instead of having it injected,
//   making the dependency invisible in the constructor signature.
// - Prefer creating ONE instance in your composition root and injecting it
//   (see the Dependency Injection pattern) over scattering
//   `getInstance()` calls throughout the codebase.
// - Legitimate uses: connection pools, logging singletons, config loaded
//   once at startup — anything truly global and stateless/read-mostly.
// ============================================================================
