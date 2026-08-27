// ============================================================================
// SAGA PATTERN
// Manage a business transaction that spans MULTIPLE services (each with
// its own database), where a single ACID transaction isn't possible. A
// saga is a sequence of local transactions — if one step fails, previously
// completed steps are undone via COMPENSATING actions (not a real rollback,
// since there's no single database to roll back).
// ============================================================================

// --- Pretend these are calls to entirely separate microservices ------------
class PaymentService {
  charge(userId: string, amount: number): void {
    console.log(`💳 [PaymentService] Charging user ${userId} $${amount}`);
  }
  refund(userId: string, amount: number): void {
    console.log(`💳 [PaymentService] COMPENSATING: refunding user ${userId} $${amount}`);
  }
}

class InventoryService {
  reserve(itemId: string): void {
    console.log(`📦 [InventoryService] Reserving item ${itemId}`);
  }
  release(itemId: string): void {
    console.log(`📦 [InventoryService] COMPENSATING: releasing item ${itemId}`);
  }
}

class ShippingService {
  scheduleDelivery(itemId: string): void {
    // Simulate this step failing (e.g. no delivery slots available).
    throw new Error("No delivery slots available");
  }
  cancelDelivery(itemId: string): void {
    console.log(`🚚 [ShippingService] COMPENSATING: cancelling delivery for ${itemId}`);
  }
}

// --- A single saga STEP: a forward action + its compensating (undo) action -
interface SagaStep {
  name: string;
  action: () => void;
  compensate: () => void;
}

// --- THE SAGA ORCHESTRATOR ----------------------------------------------
// Runs steps in order. If any step throws, it walks BACKWARD through the
// already-completed steps and runs their compensating actions.
class SagaOrchestrator {
  private readonly completedSteps: SagaStep[] = [];

  async run(steps: SagaStep[]): Promise<void> {
    for (const step of steps) {
      try {
        console.log(`\n▶️  Running step: ${step.name}`);
        step.action();
        this.completedSteps.push(step); // remember it succeeded, in order
      } catch (err) {
        console.log(`❌ Step "${step.name}" failed: ${(err as Error).message}`);
        await this.compensate();
        throw new Error(`Saga aborted at step "${step.name}"`);
      }
    }
    console.log("\n✅ Saga completed successfully — all steps committed.");
  }

  // Undo everything that succeeded so far, in REVERSE order.
  private async compensate(): Promise<void> {
    console.log("\n↩️  Rolling back via compensating actions (reverse order):");
    for (const step of this.completedSteps.reverse()) {
      step.compensate();
    }
  }
}

// --- Usage: place an order across 3 independent services -------------------
const paymentService = new PaymentService();
const inventoryService = new InventoryService();
const shippingService = new ShippingService();

const orderSagaSteps: SagaStep[] = [
  {
    name: "Charge payment",
    action: () => paymentService.charge("user-1", 200),
    compensate: () => paymentService.refund("user-1", 200),
  },
  {
    name: "Reserve inventory",
    action: () => inventoryService.reserve("item-42"),
    compensate: () => inventoryService.release("item-42"),
  },
  {
    name: "Schedule shipping",
    action: () => shippingService.scheduleDelivery("item-42"), // this one fails!
    compensate: () => shippingService.cancelDelivery("item-42"),
  },
];

const orchestrator = new SagaOrchestrator();
orchestrator.run(orderSagaSteps).catch((err) => console.log("\nFinal result:", err.message));

// ============================================================================
// WHY THIS MATTERS:
// - There's no single database transaction that could span Payment,
//   Inventory, AND Shipping services — they're independent systems with
//   independent databases (that's the whole point of microservices).
// - When "Schedule shipping" fails, the saga UNDOES the payment charge
//   (refund) and the inventory reservation (release) — in REVERSE order —
//   so the system ends up consistent even though there's no real rollback.
// - This example uses ORCHESTRATION (one central coordinator drives every
//   step). The alternative is CHOREOGRAPHY (each service listens for
//   events and reacts independently, with no central coordinator) — see
//   the Event-Driven Architecture / Pub/Sub patterns for that style.
// ============================================================================
