# 🎮 Command Pattern

> **One-liner:** Turn "do this action" into an object you can store,
> queue, log, or undo.

---

## 📌 The Problem

```ts
account.withdraw(30); // done immediately — and gone.
// How do I undo this? Queue it for later? Log exactly what happened?
// I'd need to hand-roll bespoke logic for every single action.
```

Direct method calls are immediate and disposable — there's nothing to
hold on to afterward.

---

## ✅ The Fix — wrap the action in an object

```
        ┌────────────────────┐
        │      Command          │   <-- interface
        │  execute()             │
        │  undo()                │
        └──────────▲─────────────┘
                    │ implements
        ┌────────────┼────────────┐
        ▼                         ▼
┌───────────────────┐   ┌───────────────────┐
│  DepositCommand      │   │  WithdrawCommand    │
│  execute: deposit()   │   │  execute: withdraw() │
│  undo: withdraw()      │   │  undo: deposit()      │
└───────────────────┘   └───────────────────┘
```

Each command bundles **the action AND its inverse** into one object.

---

## 🔁 The invoker doesn't know what a command actually does

```
        ┌────────────────────────┐
        │   TransactionManager      │   <-- the "invoker"
        │   history: Command[]       │
        │   run(cmd)                 │  → cmd.execute(); history.push(cmd)
        │   undoLast()                │  → history.pop().undo()
        └────────────────────────┘
```

```
manager.run(new DepositCommand(account, 50))    → balance: 150
manager.run(new WithdrawCommand(account, 30))   → balance: 120
manager.undoLast()                              → balance: 150  (withdraw undone)
manager.undoLast()                              → balance: 100  (deposit undone)
```

`TransactionManager` never calls `account.deposit()` directly — it only
ever calls `command.execute()` / `command.undo()`. That's what makes
generic undo/redo, logging, and queueing possible for *any* command,
without the manager needing to understand what each one does.

---

## 🧠 Why "an object" is more powerful than "a function call"

A `Command` object can be:

```
📦 Stored        → pushed onto a history/undo stack
📨 Serialized     → turned into JSON and put on a message queue
🔁 Retried        → re-executed if it failed the first time
⏰ Scheduled       → run later ("execute this deposit at midnight")
📝 Logged/audited → describe() gives a human-readable record
```

This is exactly the foundation of background job systems (BullMQ,
Sidekiq: *"enqueue this command, a worker will execute it later"*) and
undo/redo stacks in editors (Photoshop, VS Code, Figma).

---

## ✅ When to use

- You need undo/redo functionality
- Actions need to be queued, delayed, retried, or logged
- Building a job queue, task scheduler, or macro/replay system

## ❌ When it's overkill

- The action is simple, immediate, and never needs undo/queueing/logging
  as a first-class concept — just call the method directly

---

## 🔗 Related patterns

- **Chain of Responsibility** — commands are often the things flowing
  through a chain of handlers
- **Outbox Pattern** — conceptually similar: an action is captured as a
  durable record before being "executed" (published), enabling retries
- **Memento Pattern** *(not covered here)* — often paired with Command to
  support undo by snapshotting state rather than inverse operations

---

## 🧵 See it in code

Full runnable example: [`command.ts`](./command.ts)
