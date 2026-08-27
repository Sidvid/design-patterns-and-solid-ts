// ============================================================================
// PUB/SUB (PUBLISH-SUBSCRIBE) PATTERN
// Publishers broadcast events to a TOPIC/CHANNEL without knowing who (if
// anyone) is listening. Subscribers listen to topics they care about
// without knowing who published. A BROKER sits in between, decoupling
// them completely — unlike the in-process Observer pattern, publisher and
// subscribers here can live in entirely different services/processes.
// ============================================================================

type Handler = (payload: unknown) => void;

// --- THE BROKER — the middleman neither side needs to know about directly -
class EventBroker {
  private readonly subscribers = new Map<string, Handler[]>();

  // A subscriber registers interest in a TOPIC, not in a specific publisher.
  subscribe(topic: string, handler: Handler): void {
    if (!this.subscribers.has(topic)) {
      this.subscribers.set(topic, []);
    }
    this.subscribers.get(topic)!.push(handler);
    console.log(`📥 New subscriber registered for topic "${topic}"`);
  }

  // A publisher broadcasts to a TOPIC, with zero knowledge of who's listening.
  publish(topic: string, payload: unknown): void {
    console.log(`\n📢 Publishing to "${topic}":`, payload);
    const handlers = this.subscribers.get(topic) ?? [];
    if (handlers.length === 0) {
      console.log(`   (no subscribers currently listening — message is dropped)`);
    }
    // In a REAL broker (Kafka, Redis Pub/Sub, SNS), this would go over
    // the network to potentially different processes/services entirely.
    for (const handler of handlers) {
      handler(payload);
    }
  }
}

// --- PUBLISHER: knows nothing about who's downstream ------------------------
class OrderService {
  constructor(private readonly broker: EventBroker) {}

  placeOrder(orderId: string, total: number): void {
    console.log(`🛒 Order ${orderId} placed`);
    // Fire-and-forget: OrderService has NO idea which services (if any)
    // care about this event.
    this.broker.publish("order.placed", { orderId, total });
  }
}

// --- SUBSCRIBERS: completely independent services, unaware of each other --
class EmailService {
  constructor(broker: EventBroker) {
    broker.subscribe("order.placed", (payload: any) => {
      console.log(`📧 [EmailService] Sending confirmation for order ${payload.orderId}`);
    });
  }
}

class AnalyticsService {
  constructor(broker: EventBroker) {
    broker.subscribe("order.placed", (payload: any) => {
      console.log(`📊 [AnalyticsService] Recording $${payload.total} in revenue`);
    });
  }
}

class FraudDetectionService {
  constructor(broker: EventBroker) {
    broker.subscribe("order.placed", (payload: any) => {
      if (payload.total > 500) {
        console.log(`🚨 [FraudDetectionService] Flagging large order ${payload.orderId} for review`);
      }
    });
  }
}

// --- Usage -------------------------------------------------------------
const broker = new EventBroker();

// Each service subscribes independently — order doesn't matter, and none
// of these services import or reference each other AT ALL.
new EmailService(broker);
new AnalyticsService(broker);
new FraudDetectionService(broker);

const orderService = new OrderService(broker);
orderService.placeOrder("order-1", 89);
orderService.placeOrder("order-2", 750); // triggers the fraud check too

// ============================================================================
// PUB/SUB vs OBSERVER — what's actually different?
//
// Observer:  subject holds DIRECT REFERENCES to its observers, all living
//            in the SAME process (see the Observer pattern folder).
//
// Pub/Sub:   publisher and subscribers NEVER reference each other at all
//            — a BROKER sits between them, and in real systems the broker
//            is a separate piece of infrastructure (Kafka, RabbitMQ,
//            Redis Pub/Sub, AWS SNS) allowing publishers and subscribers
//            to live in entirely different services, processes, or even
//            data centers.
//
// WHY THIS MATTERS:
// - OrderService can be deployed, scaled, and changed without ANY
//   knowledge of how many services subscribe to "order.placed" — could
//   be 0, could be 20.
// - New subscribers (e.g. a future "LoyaltyPointsService") can be added
//   with ZERO changes to OrderService.
// ============================================================================
