# 1️⃣ Single Responsibility Principle (SRP)

> **One-liner:** A class should have ONE reason to change.

---

## 📌 The Problem — the "God class"

```
                    ┌───────────────────────┐
                    │      UserServiceBad       │
                    │                           │
                    │  createUser()               │
                    │  validateUser()              │  ← validation rules change
                    │  saveUserToDatabase()         │  ← DB/ORM changes
                    │  sendWelcomeEmail()            │  ← email provider changes
                    │  generateUserPDF()              │  ← PDF library changes
                    │  logUserActivity()               │  ← logging infra changes
                    └───────────────────────┘

           FIVE unrelated reasons to open and edit this ONE class.
```

If the PDF layout changes, you're editing the same file that handles
email sending, database writes, and validation. Every unrelated change
risks breaking something else that happens to live in the same class.

---

## ✅ The Fix — one class, one job

```
┌────────────────┐  ┌────────────────┐  ┌────────────────┐  ┌────────────────┐
│  UserValidator     │  │  UserRepository    │  │  EmailService        │  │  ActivityLogger     │
│  validate()          │  │  save()               │  │  sendWelcomeEmail()   │  │  log()                 │
└────────────────┘  └────────────────┘  └────────────────┘  └────────────────┘
        ▲                     ▲                     ▲                     ▲
        └─────────────────────┴─────────┬───────────┴─────────────────────┘
                                          │  injected into
                                          ▼
                              ┌────────────────────────┐
                              │      UserService           │  ← orchestrates
                              │  createUser(user) {          │    the workflow —
                              │    validate                    │    its ONE job is
                              │    save                          │    coordinating
                              │    email                          │    the others
                              │    log                              │
                              │  }                                  │
                              └────────────────────────┘
```

Each box does exactly one thing. `UserService` doesn't validate, persist,
email, or log *itself* — its single responsibility is **coordinating the
registration workflow** by calling the classes whose job that actually is.

---

## 🧠 "One reason to change" ≠ "one method"

A common misreading of SRP is "a class should only have one method." That's
not it. `UserValidator` could have `validateEmail()`, `validatePassword()`,
`validateAge()` — many methods, but ONE responsibility (*validation*), so
ONE reason to change (*validation rules change*).

```
✅ Fine — many methods, ONE responsibility:      ❌ Violates SRP — many
                                                      responsibilities:
UserValidator {
  validateEmail()                                UserServiceBad {
  validatePassword()                               validateUser()
  validateAge()                                     saveUserToDatabase()
}                                                    sendWelcomeEmail()
                                                    }
```

---

## 🔍 How to spot a violation

Ask: *"What would make me need to change this class?"* If you can list
several unrelated answers ("the email template changes" AND "the DB
schema changes" AND "the PDF format changes"), the class has too many
responsibilities.

---

## ✅ When it's easy to over-apply

Splitting *too* aggressively (a separate class for every single method)
creates unnecessary indirection. The goal is cohesion — group things that
change *together* for the *same reason*, not maximum fragmentation.

---

## 🔗 Related patterns

- **Service Layer Pattern** — the orchestrator role `UserService` plays here
- **Repository Pattern** — `UserRepository`'s exact job
- **Dependency Injection** — how the collaborators get wired into `UserService`

---

## 🧵 See it in code

Full runnable example: [`single-reponsibility.ts`](./single-reponsibility.ts)
