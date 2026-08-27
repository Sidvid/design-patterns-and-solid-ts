# 🧱 SOLID Principles

Five principles for designing classes and modules that stay easy to
change as a codebase grows. Each folder is self-contained: a runnable,
heavily-commented `.ts` file + a visual `README.md`.

```
┌───┬─────────────────────────────────┬─────────────────────────────────────┐
│ S │ Single Responsibility Principle    │ One class, ONE reason to change         │
│ O │ Open/Closed Principle               │ Extend with new code, don't edit old      │
│ L │ Liskov Substitution Principle         │ A subclass must be safely swappable in    │
│   │                                        │ for its parent                             │
│ I │ Interface Segregation Principle        │ Don't force unused methods on implementers │
│ D │ Dependency Inversion Principle          │ Depend on abstractions, not concretions    │
└───┴─────────────────────────────────┴─────────────────────────────────────┘
```

## 🔗 How they reinforce each other

```
        SRP: split UserService into Validator + Repository + EmailService
                              │
                              ▼
        OCP: new payment types = new classes, not new if/else branches
                              │
                              ▼
        LSP: make sure every "subtype" genuinely honors its parent's contract
                              │
                              ▼
        ISP: keep the interfaces those subtypes implement small and focused
                              │
                              ▼
        DIP: high-level policy depends on those small interfaces —
             never on a concrete, swappable implementation directly
```

In practice: SRP gives you small classes → OCP asks you to extend them
via new classes instead of edits → LSP keeps those new classes honest →
ISP keeps their interfaces minimal → DIP wires it all together so
business logic never depends on a concrete detail.

## 📂 Folders

- [`S/`](./S/README.md) — Single Responsibility Principle
- [`O/`](./O/README.md) — Open/Closed Principle
- [`L/`](./L/README.md) — Liskov Substitution Principle
- [`I/`](./I/README.md) — Interface Segregation Principle
- [`D/`](./D/README.md) — Dependency Inversion Principle

Related: see `../Patterns/` for the design patterns (Strategy, Repository,
Dependency Injection, etc.) that are the concrete techniques used to
satisfy these principles in real code.
