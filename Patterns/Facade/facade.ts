// ============================================================================
// FACADE PATTERN
// Provide one simple, unified interface in front of a complex subsystem
// made of many moving parts. The caller talks to the facade; the facade
// coordinates the messy details behind it.
// ============================================================================

// --- The COMPLEX SUBSYSTEM (many small classes, each with its own API) ----
class InventoryService {
  checkStock(itemId: string): boolean {
    console.log(`📦 Checking stock for ${itemId}`);
    return true;
  }
  reserveStock(itemId: string): void {
    console.log(`📦 Reserving stock for ${itemId}`);
  }
}

class PaymentService {
  authorize(userId: string, amount: number): boolean {
    console.log(`💳 Authorizing $${amount} for user ${userId}`);
    return true;
  }
  capture(userId: string, amount: number): void {
    console.log(`💳 Capturing $${amount} for user ${userId}`);
  }
}

class ShippingService {
  createShipment(itemId: string, address: string): string {
    console.log(`🚚 Creating shipment for ${itemId} to ${address}`);
    return `SHIP-${itemId}-001`;
  }
}

class NotificationService {
  notifyOrderConfirmed(userId: string, trackingId: string): void {
    console.log(`📧 Notifying user ${userId}: tracking ${trackingId}`);
  }
}

// --- THE FACADE — one simple method hides all of the above coordination ---
class OrderFacade {
  private readonly inventory = new InventoryService();
  private readonly payment = new PaymentService();
  private readonly shipping = new ShippingService();
  private readonly notifications = new NotificationService();

  // Client calls ONE method instead of orchestrating 4 subsystems itself.
  placeOrder(userId: string, itemId: string, amount: number, address: string): void {
    if (!this.inventory.checkStock(itemId)) {
      throw new Error("Item out of stock");
    }
    if (!this.payment.authorize(userId, amount)) {
      throw new Error("Payment authorization failed");
    }

    this.inventory.reserveStock(itemId);
    this.payment.capture(userId, amount);
    const trackingId = this.shipping.createShipment(itemId, address);
    this.notifications.notifyOrderConfirmed(userId, trackingId);

    console.log(`✅ Order complete. Tracking: ${trackingId}`);
  }
}

// --- Usage: the caller doesn't need to know 4 services exist ---------------
const orderFacade = new OrderFacade();
orderFacade.placeOrder("user-1", "item-42", 79.99, "123 Main St");

// ============================================================================
// WITHOUT the facade, every place that needs to "place an order" would
// have to know about InventoryService, PaymentService, ShippingService,
// AND NotificationService — and repeat the exact coordination sequence
// (check stock -> authorize -> reserve -> capture -> ship -> notify).
//
// WITH the facade, that entire sequence lives in ONE place. Callers (a
// controller, a CLI command, a test) just call `orderFacade.placeOrder()`.
//
// NOTE: This looks similar to the Service Layer pattern — and it is
// closely related! Facade is about SIMPLIFYING ACCESS to a subsystem;
// Service Layer specifically frames that simplified layer as the home for
// business logic in an app's architecture. In practice, a Service Layer
// often IS a Facade over your domain services/repositories.
// ============================================================================
