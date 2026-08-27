// ============================================================================
// STATE PATTERN
// Let an object change its BEHAVIOR when its internal state changes, by
// delegating to a separate "state object" per state — instead of one huge
// method full of if/else or switch statements checking `this.status`.
// ============================================================================

// --- The context that HAS a state, and delegates behavior to it -----------
class OrderContext {
  private state: OrderState;

  constructor() {
    this.state = new PendingState(this); // orders always start pending
  }

  // Delegate the actual behavior entirely to whatever state we're in.
  pay(): void {
    this.state.pay();
  }
  ship(): void {
    this.state.ship();
  }
  cancel(): void {
    this.state.cancel();
  }

  // Called by state objects themselves to transition to a new state.
  setState(state: OrderState): void {
    console.log(`   ↳ transitioning to ${state.constructor.name}`);
    this.state = state;
  }

  getStateName(): string {
    return this.state.constructor.name;
  }
}

// --- The State interface — every state implements the SAME actions,
// but reacts to them completely differently. --------------------------------
interface OrderState {
  pay(): void;
  ship(): void;
  cancel(): void;
}

// --- Concrete states — each knows which transitions are LEGAL from itself -
class PendingState implements OrderState {
  constructor(private readonly order: OrderContext) {}

  pay(): void {
    console.log("💳 Payment received.");
    this.order.setState(new PaidState(this.order)); // legal transition
  }
  ship(): void {
    console.log("🚫 Cannot ship — order hasn't been paid yet.");
  }
  cancel(): void {
    console.log("❌ Order cancelled.");
    this.order.setState(new CancelledState(this.order));
  }
}

class PaidState implements OrderState {
  constructor(private readonly order: OrderContext) {}

  pay(): void {
    console.log("🚫 Already paid.");
  }
  ship(): void {
    console.log("🚚 Order shipped.");
    this.order.setState(new ShippedState(this.order));
  }
  cancel(): void {
    console.log("↩️  Refunding and cancelling paid order.");
    this.order.setState(new CancelledState(this.order));
  }
}

class ShippedState implements OrderState {
  constructor(private readonly order: OrderContext) {}

  pay(): void {
    console.log("🚫 Already paid and shipped.");
  }
  ship(): void {
    console.log("🚫 Already shipped.");
  }
  cancel(): void {
    console.log("🚫 Cannot cancel — order already shipped.");
  }
}

class CancelledState implements OrderState {
  // Takes `order` for API symmetry with the other states (a real app might
  // use it to log which order was cancelled), even though this terminal
  // state doesn't need to transition anywhere from here.
  constructor(private readonly order: OrderContext) {}

  pay(): void {
    console.log("🚫 Cannot pay — order is cancelled.");
  }
  ship(): void {
    console.log("🚫 Cannot ship — order is cancelled.");
  }
  cancel(): void {
    console.log("🚫 Already cancelled.");
  }
}

// --- Usage -------------------------------------------------------------
const order = new OrderContext();
console.log("State:", order.getStateName()); // PendingState

order.ship(); // rejected — not paid yet
order.pay(); // -> PaidState
order.ship(); // -> ShippedState
order.cancel(); // rejected — already shipped

// ============================================================================
// WITHOUT State pattern, this logic usually becomes:
//
//   pay() {
//     if (this.status === "pending") { ...; this.status = "paid"; }
//     else if (this.status === "paid") { console.log("already paid"); }
//     else if (this.status === "shipped") { ... }
//     else if (this.status === "cancelled") { ... }
//   }
//   // repeat this same if/else chain inside ship(), cancel(), etc.
//   // -> a combinatorial mess of (action x status) checks
//
// WITH State pattern, each state class only implements the reactions THAT
// STATE cares about, and new states are added without touching existing
// state classes at all.
//
// STATE vs STRATEGY: structurally the same (an interface + interchangeable
// implementations), but State objects usually trigger TRANSITIONS to other
// states (as seen in `setState` calls above) and are automatically swapped
// by the context; Strategy is chosen deliberately from outside and doesn't
// self-transition.
// ============================================================================
