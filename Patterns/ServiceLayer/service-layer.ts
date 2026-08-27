// ============================================================================
// SERVICE LAYER PATTERN
// A layer that sits between controllers/API routes and your data access
// (repositories), holding the actual BUSINESS LOGIC / use cases. Controllers
// stay thin (just handle HTTP), repositories stay thin (just handle storage),
// and the service layer is where the real rules live.
// ============================================================================

// --- Data layer (kept intentionally simple — see Repository Pattern) -------
interface Order {
  id: string;
  userId: string;
  total: number;
  status: "pending" | "paid" | "shipped" | "cancelled";
}

interface OrderRepository {
  findById(id: string): Order | undefined;
  save(order: Order): void;
}

class InMemoryOrderRepository implements OrderRepository {
  private readonly orders = new Map<string, Order>();
  findById(id: string) {
    return this.orders.get(id);
  }
  save(order: Order) {
    this.orders.set(order.id, order);
  }
}

interface PaymentGateway {
  charge(userId: string, amount: number): boolean; // true = success
}

class FakePaymentGateway implements PaymentGateway {
  charge(userId: string, amount: number): boolean {
    console.log(`Charging user ${userId} $${amount}`);
    return true;
  }
}

interface EmailSender {
  send(to: string, subject: string): void;
}

class FakeEmailSender implements EmailSender {
  send(to: string, subject: string): void {
    console.log(`Emailing ${to}: "${subject}"`);
  }
}

// --- THE SERVICE LAYER -------------------------------------------------
// This is where business RULES live — not in the controller, not in the repo.
class OrderService {
  constructor(
    private readonly orderRepo: OrderRepository,
    private readonly paymentGateway: PaymentGateway,
    private readonly emailSender: EmailSender
  ) {}

  // A "use case": placing an order involves MULTIPLE steps and MULTIPLE
  // collaborators (repo + payment + email). This orchestration logic
  // belongs here, not scattered across a controller and a repository.
  placeOrder(order: Order): void {
    if (order.total <= 0) {
      throw new Error("Order total must be positive"); // business rule
    }

    const charged = this.paymentGateway.charge(order.userId, order.total);
    if (!charged) {
      throw new Error("Payment failed");
    }

    order.status = "paid"; // business rule: successful charge => status = paid
    this.orderRepo.save(order);

    this.emailSender.send(order.userId, "Your order has been placed!");
  }

  cancelOrder(orderId: string): void {
    const order = this.orderRepo.findById(orderId);
    if (!order) throw new Error("Order not found");
    if (order.status === "shipped") {
      throw new Error("Cannot cancel a shipped order"); // business rule
    }
    order.status = "cancelled";
    this.orderRepo.save(order);
  }
}

// --- A "controller" (imagine this is an Express/Fastify route handler) -----
// Notice how THIN it is — it just translates HTTP <-> service calls.
// No business logic here at all.
function handlePlaceOrderRequest(orderService: OrderService, body: Order) {
  try {
    orderService.placeOrder(body);
    return { status: 200, body: "Order placed" };
  } catch (err) {
    return { status: 400, body: (err as Error).message };
  }
}

// --- Usage -------------------------------------------------------------
const orderService = new OrderService(
  new InMemoryOrderRepository(),
  new FakePaymentGateway(),
  new FakeEmailSender()
);

const response = handlePlaceOrderRequest(orderService, {
  id: "order-1",
  userId: "user-1",
  total: 250,
  status: "pending",
});
console.log(response);

// ============================================================================
// WITHOUT a service layer, this orchestration logic (charge -> save ->
// email) tends to leak directly into the controller/route handler,
// making it fat, untestable without an HTTP server, and impossible to
// reuse from e.g. a CLI command or a background job.
//
// WITH a service layer: controllers, CLIs, queue workers, and cron jobs
// can all call `orderService.placeOrder(...)` and get identical business
// behavior.
// ============================================================================
