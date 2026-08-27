// ============================================================================
// UNIT OF WORK PATTERN
// Track all the changes made during a business operation (inserts, updates,
// deletes across possibly MULTIPLE repositories), and commit them ALL
// TOGETHER as one atomic transaction — or roll them all back together if
// anything fails.
// ============================================================================

interface Order {
  id: string;
  total: number;
}
interface InventoryItem {
  id: string;
  quantity: number;
}

// --- Repositories (see Repository Pattern) — but note they DON'T commit
// anything themselves anymore; they just register changes with the UoW. ----
interface OrderRepository {
  save(order: Order): void;
}
interface InventoryRepository {
  save(item: InventoryItem): void;
}

// --- THE UNIT OF WORK -----------------------------------------------
// Collects everything that needs to happen, then commits it as ONE
// transaction (in a real app, this would wrap a real DB transaction:
// BEGIN ... COMMIT / ROLLBACK).
class UnitOfWork {
  // Pending changes are tracked here instead of being written immediately.
  private readonly newOrders: Order[] = [];
  private readonly updatedInventory: InventoryItem[] = [];

  registerNewOrder(order: Order): void {
    this.newOrders.push(order);
  }

  registerInventoryUpdate(item: InventoryItem): void {
    this.updatedInventory.push(item);
  }

  // Commit EVERYTHING together, atomically.
  commit(): void {
    console.log("🔓 BEGIN TRANSACTION");
    try {
      for (const order of this.newOrders) {
        console.log(`   INSERT order ${order.id} (total: $${order.total})`);
      }
      for (const item of this.updatedInventory) {
        console.log(`   UPDATE inventory ${item.id} -> qty ${item.quantity}`);
      }

      // Simulate a failure scenario to show rollback behavior:
      // if (this.newOrders.some(o => o.total < 0)) throw new Error("Invalid order total");

      console.log("✅ COMMIT TRANSACTION");
      this.clear();
    } catch (err) {
      console.log("🔙 ROLLBACK TRANSACTION —", (err as Error).message);
      this.clear();
      throw err;
    }
  }

  private clear(): void {
    this.newOrders.length = 0;
    this.updatedInventory.length = 0;
  }
}

// --- Service layer coordinates a business operation via ONE UnitOfWork ----
class OrderService {
  constructor(private readonly uow: UnitOfWork) {}

  placeOrder(order: Order, inventoryItem: InventoryItem): void {
    // Both of these changes need to succeed or fail TOGETHER — you never
    // want an order saved without the matching inventory decrement, or
    // vice versa.
    this.uow.registerNewOrder(order);
    inventoryItem.quantity -= 1;
    this.uow.registerInventoryUpdate(inventoryItem);

    this.uow.commit(); // one atomic commit for BOTH changes
  }
}

// --- Usage -------------------------------------------------------------
const uow = new UnitOfWork();
const orderService = new OrderService(uow);

orderService.placeOrder(
  { id: "order-1", total: 199 },
  { id: "item-42", quantity: 10 }
);

// ============================================================================
// WITHOUT Unit of Work, you'd likely see:
//
//   orderRepo.save(order);           // succeeds
//   inventoryRepo.save(item);        // FAILS (network blip, constraint, etc)
//   // -> now you have an order with NO matching inventory decrement:
//   //    the data is in an inconsistent state, and there's no easy undo.
//
// WITH Unit of Work, both changes are staged first, then committed (or
// rolled back) as ONE atomic unit — exactly like a database transaction,
// but the UNIT OF WORK is what tracks and coordinates that transaction
// across MULTIPLE repositories/aggregates, not just a single query.
//
// In real apps, `commit()` typically wraps an actual DB transaction
// (e.g. Prisma's `$transaction`, TypeORM's `QueryRunner`, a raw SQL
// `BEGIN`/`COMMIT`/`ROLLBACK`), and repositories perform their writes
// using that shared transaction handle instead of independent connections.
// ============================================================================
