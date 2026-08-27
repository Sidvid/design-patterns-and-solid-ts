// ============================================================================
// OBSERVER PATTERN
// One object (the "subject") maintains a list of dependents ("observers")
// and notifies them automatically whenever its state changes — without
// needing to know anything about who those observers are.
// ============================================================================

// --- Step 1: The Observer contract — anything that wants to be notified ----
interface OrderObserver {
  onOrderPlaced(orderId: string, total: number): void;
}

// --- Step 2: Concrete observers — each reacts independently ----------------
class EmailNotifierObserver implements OrderObserver {
  onOrderPlaced(orderId: string, total: number): void {
    console.log(`📧 Emailing customer: order ${orderId} confirmed ($${total})`);
  }
}

class InventoryObserver implements OrderObserver {
  onOrderPlaced(orderId: string, total: number): void {
    console.log(`📦 Reducing stock levels for order ${orderId}`);
  }
}

class AnalyticsObserver implements OrderObserver {
  onOrderPlaced(orderId: string, total: number): void {
    console.log(`📊 Logging analytics event: order ${orderId}, revenue +$${total}`);
  }
}

// --- Step 3: The Subject — holds observers and notifies them ---------------
class OrderSubject {
  private readonly observers: OrderObserver[] = [];

  // Any interested party can subscribe...
  subscribe(observer: OrderObserver): void {
    this.observers.push(observer);
  }

  // ...or unsubscribe later.
  unsubscribe(observer: OrderObserver): void {
    const index = this.observers.indexOf(observer);
    if (index !== -1) this.observers.splice(index, 1);
  }

  // The subject doesn't know or care WHAT the observers do — it just
  // broadcasts the event to everyone listening.
  placeOrder(orderId: string, total: number): void {
    console.log(`\n--- Order ${orderId} placed ---`);
    for (const observer of this.observers) {
      observer.onOrderPlaced(orderId, total);
    }
  }
}

// --- Usage -------------------------------------------------------------
const orderSubject = new OrderSubject();

const emailObserver = new EmailNotifierObserver();
const inventoryObserver = new InventoryObserver();
const analyticsObserver = new AnalyticsObserver();

orderSubject.subscribe(emailObserver);
orderSubject.subscribe(inventoryObserver);
orderSubject.subscribe(analyticsObserver);

orderSubject.placeOrder("order-1", 250);

// Unsubscribe one and place another order — only 2 observers now fire.
orderSubject.unsubscribe(inventoryObserver);
orderSubject.placeOrder("order-2", 99);

// ============================================================================
// THIS IS THE SAME IDEA AS:
// - Node's EventEmitter (`emitter.on("order:placed", ...)`)
// - DOM events (`element.addEventListener("click", ...)`)
// - RxJS Observables
// - Pub/Sub messaging systems (conceptually — though real Pub/Sub usually
//   decouples further via a broker; see the Pub/Sub pattern folder)
//
// WHY THIS MATTERS:
// - OrderSubject doesn't need an if/else for "also send email, also update
//   inventory, also log analytics" — new reactions = new observer classes,
//   with ZERO changes to OrderSubject (Open/Closed Principle).
// - Observers are decoupled from each other — EmailNotifierObserver has no
//   idea InventoryObserver even exists.
// ============================================================================
