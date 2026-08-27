// ============================================================================
// EVENT-DRIVEN ARCHITECTURE (EDA)
// A system-wide architectural style where services communicate primarily
// by producing and reacting to EVENTS (facts that happened), rather than
// calling each other's APIs directly. This example ties together several
// other patterns in this folder: Outbox (reliable publishing), Pub/Sub
// (broadcasting), and Saga-style choreography (multi-step workflows) into
// one realistic scenario.
// ============================================================================

// --- The event bus (a simplified stand-in for Kafka/RabbitMQ/SNS) ---------
type EventHandler = (payload: any) => Promise<void>;

class EventBus {
  private readonly handlers = new Map<string, EventHandler[]>();

  on(eventType: string, handler: EventHandler): void {
    if (!this.handlers.has(eventType)) this.handlers.set(eventType, []);
    this.handlers.get(eventType)!.push(handler);
  }

  async emit(eventType: string, payload: any): Promise<void> {
    console.log(`\n🔔 EVENT: ${eventType}`, payload);
    const handlers = this.handlers.get(eventType) ?? [];
    // Each handler runs independently — one failing doesn't stop others
    // (in a real broker, each subscriber has its own delivery/retry too).
    await Promise.all(
      handlers.map((h) =>
        h(payload).catch((err) => console.log(`   ⚠️  handler failed: ${err.message}`))
      )
    );
  }
}

const eventBus = new EventBus();

// ============================================================================
// SERVICE 1: Order Service — reacts to nothing, KICKS OFF the whole flow by
// emitting the first event. It has ZERO knowledge of what happens next.
// ============================================================================
class OrderService {
  async placeOrder(orderId: string, userId: string, total: number): Promise<void> {
    console.log(`🛒 [OrderService] Order ${orderId} created`);
    // This is the "Outbox" moment in a real system: saving the order AND
    // emitting this event would happen together, atomically.
    await eventBus.emit("OrderPlaced", { orderId, userId, total });
  }
}

// ============================================================================
// SERVICE 2: Inventory Service — reacts to OrderPlaced by reserving stock,
// then emits ITS OWN event. It doesn't call OrderService back directly.
// ============================================================================
class InventoryService {
  constructor(bus: EventBus) {
    bus.on("OrderPlaced", async (payload) => {
      console.log(`📦 [InventoryService] Reserving stock for order ${payload.orderId}`);
      await eventBus.emit("StockReserved", { orderId: payload.orderId });
    });
  }
}

// ============================================================================
// SERVICE 3: Payment Service — reacts to StockReserved (chained off
// Inventory's event, NOT Order's) — a CHOREOGRAPHED chain of reactions.
// ============================================================================
class PaymentService {
  constructor(bus: EventBus) {
    bus.on("StockReserved", async (payload) => {
      console.log(`💳 [PaymentService] Charging for order ${payload.orderId}`);
      await eventBus.emit("PaymentCompleted", { orderId: payload.orderId });
    });
  }
}

// ============================================================================
// SERVICES 4, 5, 6: Independent reactors — all three listen to the SAME
// event but know nothing about each other (Pub/Sub fan-out in action).
// ============================================================================
class ShippingService {
  constructor(bus: EventBus) {
    bus.on("PaymentCompleted", async (payload) => {
      console.log(`🚚 [ShippingService] Scheduling delivery for order ${payload.orderId}`);
    });
  }
}
class NotificationService {
  constructor(bus: EventBus) {
    bus.on("PaymentCompleted", async (payload) => {
      console.log(`📧 [NotificationService] Emailing customer about order ${payload.orderId}`);
    });
  }
}
class AnalyticsService {
  constructor(bus: EventBus) {
    bus.on("OrderPlaced", async (payload) => {
      console.log(`📊 [AnalyticsService] Recording $${payload.total} for order ${payload.orderId}`);
    });
  }
}

// --- Wire everything up: each service subscribes independently -------------
new InventoryService(eventBus);
new PaymentService(eventBus);
new ShippingService(eventBus);
new NotificationService(eventBus);
new AnalyticsService(eventBus);

const orderService = new OrderService();

// --- Fire the whole chain from ONE initial action ---------------------------
orderService.placeOrder("order-1", "user-1", 199).then(() => {
  console.log("\n✅ OrderService's job is done — it never called Inventory,");
  console.log("   Payment, Shipping, Notification, or Analytics directly.");
  console.log("   The entire chain reacted to events on its own.");
});

// ============================================================================
// THE BIG PICTURE — how this ties everything else in this folder together:
//
//   OrderPlaced ──▶ InventoryService ──▶ StockReserved
//                                              │
//                                              ▼
//                                      PaymentService ──▶ PaymentCompleted
//                                                                │
//                                          ┌─────────────────────┼─────────────────────┐
//                                          ▼                                          ▼
//                                  ShippingService                          NotificationService
//
//   (AnalyticsService listens to OrderPlaced independently, off to the side)
//
// - This CHOREOGRAPHED chain (each service reacts to the previous one's
//   event) is an alternative to a Saga ORCHESTRATOR driving every step
//   centrally — see the Saga pattern folder for that contrasting style.
// - Reliable publishing of each event (so a crash never silently drops
//   one) is exactly what the Outbox Pattern solves.
// - The "many independent listeners reacting to one event" mechanic is
//   Pub/Sub, applied system-wide.
//
// WHY THIS MATTERS:
// - Services are DEPLOYED, SCALED, and CHANGED independently. Adding a
//   "LoyaltyPointsService" that also reacts to PaymentCompleted requires
//   ZERO changes to any existing service.
// - No service holds a giant, brittle call chain
//   (order -> inventory -> payment -> shipping -> notify) — each just
//   reacts to what already happened and moves the story forward one step.
// - The tradeoff: understanding the FULL flow requires tracing events
//   across many services (harder to debug/visualize than one big
//   function) — this is the fundamental complexity/decoupling tradeoff
//   of event-driven systems.
// ============================================================================
