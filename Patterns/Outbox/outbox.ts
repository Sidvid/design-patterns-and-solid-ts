// ============================================================================
// OUTBOX PATTERN
// Solve the "dual write" problem: when a service needs to BOTH (1) save
// data to its own database AND (2) publish an event to other services,
// doing these as two separate operations risks one succeeding while the
// other fails. The Outbox Pattern writes the event into an "outbox" table
// IN THE SAME LOCAL TRANSACTION as the data change, then a separate
// process reliably publishes it afterward.
// ============================================================================

interface Order {
  id: string;
  userId: string;
  total: number;
}

interface OutboxMessage {
  id: string;
  eventType: string;
  payload: unknown;
  published: boolean;
}

// --- THE DUAL-WRITE PROBLEM (what we're avoiding) ---------------------------
// async function placeOrderBAD(order: Order) {
//   await db.save(order);              // ✅ succeeds
//   await messageBroker.publish(...);  // ❌ network blip, broker down, etc.
//   // -> order exists, but NO OTHER SERVICE ever finds out. Silent data loss.
// }

// --- Fake "database" holding both real tables (in reality, in the SAME
// physical database, which is exactly what makes the trick work). ----------
class Database {
  private readonly orders = new Map<string, Order>();
  private readonly outbox = new Map<string, OutboxMessage>();

  // The key trick: order AND outbox row are written in ONE local
  // transaction. Either BOTH happen, or NEITHER does — normal ACID
  // guarantees of a single database, no distributed transaction needed.
  saveOrderWithOutboxEvent(order: Order, message: OutboxMessage): void {
    console.log("🔓 BEGIN LOCAL TRANSACTION");
    this.orders.set(order.id, order); // 1. save the actual business data
    this.outbox.set(message.id, message); // 2. save the "I need to publish this" record
    console.log("✅ COMMIT (order + outbox row saved together, atomically)");
  }

  getUnpublishedMessages(): OutboxMessage[] {
    return Array.from(this.outbox.values()).filter((m) => !m.published);
  }

  markPublished(id: string): void {
    const message = this.outbox.get(id);
    if (message) message.published = true;
  }
}

// --- A fake message broker (Kafka, RabbitMQ, SQS, etc in real life) --------
class MessageBroker {
  publish(eventType: string, payload: unknown): void {
    console.log(`📤 Published "${eventType}" to broker:`, payload);
  }
}

// --- THE OUTBOX RELAY / POLLER ------------------------------------------
// A separate background process that runs continuously (or on a
// schedule), reads unpublished outbox rows, publishes them, and marks
// them as published. If it crashes mid-publish, it just retries next
// time — the outbox row is still there until marked published.
class OutboxRelay {
  constructor(private readonly db: Database, private readonly broker: MessageBroker) {}

  processOnce(): void {
    const pending = this.db.getUnpublishedMessages();
    for (const message of pending) {
      this.broker.publish(message.eventType, message.payload);
      this.db.markPublished(message.id); // only mark AFTER successful publish
    }
  }
}

// --- Usage -------------------------------------------------------------
const db = new Database();
const broker = new MessageBroker();
const relay = new OutboxRelay(db, broker);

// Step 1: business operation happens — order + outbox event saved TOGETHER.
db.saveOrderWithOutboxEvent(
  { id: "order-1", userId: "user-1", total: 199 },
  { id: "evt-1", eventType: "OrderPlaced", payload: { orderId: "order-1" }, published: false }
);

// Step 2 (separate process, runs independently, e.g. every few seconds):
// picks up unpublished events and reliably relays them to the broker.
relay.processOnce();

// ============================================================================
// WHY THIS MATTERS:
// - The order save and the "need to notify others" record are written in
//   ONE local ACID transaction — no distributed transaction, no dual-write
//   race condition.
// - If the broker is down when `processOnce()` runs, the outbox row simply
//   stays unpublished and gets retried on the NEXT poll — nothing is lost.
// - This is the standard, reliable foundation underneath Event-Driven
//   Architecture and Saga choreography: services need a trustworthy way
//   to say "and also tell everyone else this happened," and Outbox is
//   how that's done without losing events.
// ============================================================================
