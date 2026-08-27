// ============================================================================
// EVENT SOURCING
// Instead of storing just the CURRENT state of an object, store the full
// SEQUENCE OF EVENTS that led to that state. The current state is derived
// by replaying all events from the beginning — the event log IS the
// source of truth, not a snapshot of "current values".
// ============================================================================

// --- Step 1: Define events — each is an immutable FACT about something
// that already happened (named in past tense!). ------------------------------
type AccountEvent =
  | { type: "AccountOpened"; accountId: string; timestamp: number }
  | { type: "MoneyDeposited"; accountId: string; amount: number; timestamp: number }
  | { type: "MoneyWithdrawn"; accountId: string; amount: number; timestamp: number };

// --- Step 2: The EVENT STORE — an append-only log. Events are NEVER
// edited or deleted, only appended. ------------------------------------------
class EventStore {
  private readonly events: AccountEvent[] = [];

  append(event: AccountEvent): void {
    console.log(`📝 Appending event: ${event.type}`);
    this.events.push(event); // append-only — this is the ONLY write operation
  }

  getEventsFor(accountId: string): AccountEvent[] {
    return this.events.filter((e) => e.accountId === accountId);
  }

  getAllEvents(): AccountEvent[] {
    return [...this.events];
  }
}

// --- Step 3: Current state is REBUILT ("replayed") from events, on demand -
interface AccountState {
  accountId: string;
  balance: number;
  isOpen: boolean;
}

// This function is a "projection" — it folds a list of events down into
// one current snapshot. It's PURE: same events in, same state out, always.
function replay(events: AccountEvent[]): AccountState {
  return events.reduce<AccountState>(
    (state, event) => {
      switch (event.type) {
        case "AccountOpened":
          return { ...state, accountId: event.accountId, isOpen: true };
        case "MoneyDeposited":
          return { ...state, balance: state.balance + event.amount };
        case "MoneyWithdrawn":
          return { ...state, balance: state.balance - event.amount };
      }
    },
    { accountId: "", balance: 0, isOpen: false }
  );
}

// --- Usage -------------------------------------------------------------
const eventStore = new EventStore();
const accountId = "acc-1";

eventStore.append({ type: "AccountOpened", accountId, timestamp: Date.now() });
eventStore.append({ type: "MoneyDeposited", accountId, amount: 100, timestamp: Date.now() });
eventStore.append({ type: "MoneyDeposited", accountId, amount: 50, timestamp: Date.now() });
eventStore.append({ type: "MoneyWithdrawn", accountId, amount: 30, timestamp: Date.now() });

// The CURRENT balance isn't stored anywhere directly — it's DERIVED.
const currentState = replay(eventStore.getEventsFor(accountId));
console.log("Current state (replayed from events):", currentState);
// { accountId: 'acc-1', balance: 120, isOpen: true }

// --- The superpower: you can ask "what was the state at any point in time?"
const stateAfterFirstDeposit = replay(eventStore.getEventsFor(accountId).slice(0, 2));
console.log("State after just the first deposit:", stateAfterFirstDeposit);
// { accountId: 'acc-1', balance: 100, isOpen: true }

// --- A full audit trail comes for free — every single fact is preserved.
console.log("Full history:", eventStore.getAllEvents());

// ============================================================================
// WHY THIS MATTERS:
// - PERFECT AUDIT LOG for free: every state change is a permanent,
//   immutable fact — invaluable for finance, compliance, debugging
//   ("how did the balance become wrong? replay the events and see").
// - TIME TRAVEL: reconstruct state as of any past point by replaying only
//   events up to that point.
// - Traditional CRUD storage overwrites the old value — the fact that the
//   balance was ever $100 is GONE once it becomes $120. Event Sourcing
//   never loses that fact.
//
// ⚠️ TRADEOFFS:
// - Reading "current state" requires replaying events (mitigated with
//   periodic SNAPSHOTS of computed state, so you don't replay from event
//   #1 every single time).
// - Querying ("find all accounts with balance > $1000") is awkward
//   directly on an event log — this is exactly why Event Sourcing is so
//   often paired with CQRS: a separate READ MODEL is built (projected)
//   from the events specifically to support fast queries.
// ============================================================================
