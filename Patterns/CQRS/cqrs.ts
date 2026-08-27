// ============================================================================
// CQRS — Command Query Responsibility Segregation
// Split the WRITE path (commands: change state) from the READ path
// (queries: fetch state) into separate models, instead of one class
// handling both. Reads and writes often have very different needs
// (validation-heavy writes vs. fast, denormalized reads).
// ============================================================================

// --- Shared domain data (kept simple for the example) -----------------------
interface OrderRecord {
  id: string;
  userId: string;
  total: number;
  status: string;
}

// A fake "write database" (normalized, source of truth).
const writeDb = new Map<string, OrderRecord>();

// A fake "read database" (denormalized, optimized for fast queries —
// imagine this is a separate read replica, a cache, or Elasticsearch).
interface OrderSummaryView {
  orderId: string;
  customerName: string; // denormalized — joined in ahead of time
  totalFormatted: string; // pre-formatted for display, no work at read time
  status: string;
}
const readDb = new Map<string, OrderSummaryView>();

// ============================================================================
// THE COMMAND SIDE — handles WRITES. Focused on validation + business rules.
// Commands don't return data; they just say "do this" and may throw.
// ============================================================================
interface PlaceOrderCommand {
  orderId: string;
  userId: string;
  customerName: string;
  total: number;
}

class PlaceOrderCommandHandler {
  handle(command: PlaceOrderCommand): void {
    if (command.total <= 0) {
      throw new Error("Order total must be positive"); // write-side validation
    }

    // 1. Write to the SOURCE OF TRUTH (normalized write model).
    writeDb.set(command.orderId, {
      id: command.orderId,
      userId: command.userId,
      total: command.total,
      status: "placed",
    });

    // 2. Update the READ MODEL too (in a real system this usually happens
    // asynchronously via an event, not synchronously like this — see the
    // Event-Driven Architecture / Outbox patterns for that).
    readDb.set(command.orderId, {
      orderId: command.orderId,
      customerName: command.customerName,
      totalFormatted: `$${command.total.toFixed(2)}`,
      status: "placed",
    });

    console.log(`✅ Command handled: order ${command.orderId} placed`);
  }
}

// ============================================================================
// THE QUERY SIDE — handles READS. Focused on speed and shape-for-display,
// completely separate from write-side validation/business logic.
// ============================================================================
class GetOrderSummaryQueryHandler {
  handle(orderId: string): OrderSummaryView | undefined {
    // Reads from the pre-shaped, denormalized READ model — no joins, no
    // business logic, just a fast lookup.
    return readDb.get(orderId);
  }
}

// --- Usage -------------------------------------------------------------
const placeOrder = new PlaceOrderCommandHandler();
const getOrderSummary = new GetOrderSummaryQueryHandler();

placeOrder.handle({
  orderId: "order-1",
  userId: "user-1",
  customerName: "Sid Rajput",
  total: 149.5,
});

console.log("Query result:", getOrderSummary.handle("order-1"));

// ============================================================================
// WHY THIS MATTERS:
// - The WRITE model can be strict, normalized, and heavy on validation —
//   it doesn't need to worry about being fast to read or pretty to display.
// - The READ model can be denormalized, pre-joined, cached, or even in a
//   completely different database technology (e.g. Postgres for writes,
//   Elasticsearch for reads) — optimized purely for fast, simple queries.
// - Scaling reads and writes independently becomes possible: e.g. many
//   read replicas for a read-heavy app, without touching the write path.
//
// ⚠️ CAUTION: full CQRS with separate databases introduces EVENTUAL
// CONSISTENCY — the read model may briefly lag behind the write model.
// For many apps, a much simpler "same DB, but separate command/query
// classes for clarity" version (as shown here) is all you need — you
// don't have to go all the way to separate databases + async syncing
// unless your read/write scaling needs actually demand it.
// ============================================================================
