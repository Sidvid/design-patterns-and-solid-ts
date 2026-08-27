// ============================================================================
// COMMAND PATTERN
// Turn a request/action into a standalone OBJECT. This lets you queue it,
// log it, undo it, retry it, or pass it around — instead of directly
// calling a method immediately.
// ============================================================================

// --- Step 1: The Command interface — every command can `execute` (and
// optionally `undo`). -------------------------------------------------------
interface Command {
  execute(): void;
  undo(): void;
  describe(): string; // useful for logging/auditing
}

// --- The "receiver" — the object that actually knows how to do the work ----
class BankAccount {
  constructor(public balance: number = 0) {}

  deposit(amount: number): void {
    this.balance += amount;
  }
  withdraw(amount: number): void {
    if (amount > this.balance) throw new Error("Insufficient funds");
    this.balance -= amount;
  }
}

// --- Step 2: Concrete commands — each wraps ONE action + its undo logic ----
class DepositCommand implements Command {
  constructor(private readonly account: BankAccount, private readonly amount: number) {}

  execute(): void {
    this.account.deposit(this.amount);
  }
  undo(): void {
    this.account.withdraw(this.amount); // inverse operation
  }
  describe(): string {
    return `Deposit $${this.amount}`;
  }
}

class WithdrawCommand implements Command {
  constructor(private readonly account: BankAccount, private readonly amount: number) {}

  execute(): void {
    this.account.withdraw(this.amount);
  }
  undo(): void {
    this.account.deposit(this.amount); // inverse operation
  }
  describe(): string {
    return `Withdraw $${this.amount}`;
  }
}

// --- Step 3: The "invoker" — triggers commands WITHOUT knowing what they do
// internally. It just calls .execute()/.undo() and can maintain history. ---
class TransactionManager {
  private readonly history: Command[] = [];

  run(command: Command): void {
    command.execute();
    this.history.push(command);
    console.log(`✅ Executed: ${command.describe()}`);
  }

  undoLast(): void {
    const command = this.history.pop();
    if (!command) {
      console.log("Nothing to undo");
      return;
    }
    command.undo();
    console.log(`↩️  Undid: ${command.describe()}`);
  }
}

// --- Usage -------------------------------------------------------------
const account = new BankAccount(100);
const manager = new TransactionManager();

manager.run(new DepositCommand(account, 50));
console.log("Balance:", account.balance); // 150

manager.run(new WithdrawCommand(account, 30));
console.log("Balance:", account.balance); // 120

manager.undoLast(); // undoes the withdraw
console.log("Balance after undo:", account.balance); // 150

manager.undoLast(); // undoes the deposit
console.log("Balance after 2nd undo:", account.balance); // 100

// ============================================================================
// WHY THIS MATTERS:
// - `TransactionManager` never calls `account.deposit()` or
//   `account.withdraw()` directly — it only knows the `Command` interface.
//   This makes UNDO, LOGGING, and QUEUEING possible generically for ANY
//   command, without TransactionManager knowing what each one actually does.
// - Commands can be SERIALIZED (converted to JSON), queued, retried, or
//   scheduled for later — because they're just objects, not immediate
//   function calls. This is the foundation for things like:
//     - background job queues (BullMQ, Sidekiq: "enqueue this command")
//     - undo/redo stacks in editors
//     - macro recording (store a list of commands, replay them later)
// ============================================================================
