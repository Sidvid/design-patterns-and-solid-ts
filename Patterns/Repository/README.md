# 🗄️ Repository Pattern

> **One-liner:** Talk to a collection-like interface, not to SQL/ORM details.

---

## 📌 The Problem

```ts
class UserService {
  register(user) {
    db.query(`INSERT INTO users VALUES (${user.id}, ${user.name})`); // 🚨
  }
  getProfile(id) {
    return db.query(`SELECT * FROM users WHERE id = ${id}`); // 🚨
  }
}
```

- ❌ Business logic is glued to raw SQL / a specific ORM
- ❌ Can't unit test without spinning up a real database
- ❌ Switching Postgres → Mongo means rewriting every service

---

## ✅ The Fix — put a wall between business logic and storage

```
        ┌───────────────────────────┐
        │       UserService          │   (business logic)
        │  register(), getProfile()  │
        └─────────────┬───────────────┘
                       │ depends only on the interface
                       ▼
        ┌───────────────────────────┐
        │      UserRepository        │   <-- interface / contract
        │  findById, save, delete... │
        └─────────────▲───────────────┘
                       │ implements
        ┌──────────────┼───────────────┐
        ▼                              ▼
┌────────────────────┐      ┌────────────────────┐
│ InMemoryUserRepo    │      │  SqlUserRepo        │
│ (tests / dev)        │      │  (real Postgres/etc)│
└────────────────────┘      └────────────────────┘
```

`UserService` calls `findById()`, `save()`, `delete()` — plain,
collection-like methods — and has **zero knowledge** of SQL, Mongo
queries, or which database is actually behind the curtain.

---

## 🧠 Mental model: "pretend it's just an in-memory array"

```
userRepo.save(user)        →  like array.push(user)
userRepo.findById(id)      →  like array.find(u => u.id === id)
userRepo.findAll()         →  like [...array]
userRepo.delete(id)        →  like array.splice(...)
```

The repository's whole job is to make persistence *feel* like working
with a simple in-memory collection, no matter what's actually storing the
data underneath.

---

## 🧪 Why this makes testing easy

```
Production:  UserService(new SqlUserRepository())      → hits real DB
Unit test:   UserService(new InMemoryUserRepository())  → pure in-memory,
                                                            fast, no I/O
```

No mocking libraries, no test database, no network — just swap the
implementation.

---

## ✅ When to use

- Any app with a database (basically every backend)
- You want to unit-test business logic without hitting real storage
- You anticipate a possible storage change (or need to support multiple:
  SQL for prod, in-memory for tests, cache-backed for read replicas)

## ❌ When it's overkill

- Trivial scripts with one throwaway query
- Extremely thin CRUD apps where the "business logic" IS the query
  (some teams intentionally skip Repository here and use the ORM directly)

---

## 🔗 Related patterns

- **Service Layer Pattern** — sits on top of repositories, orchestrating
  business rules across one or more of them
- **Unit of Work Pattern** — coordinates multiple repository operations
  into a single atomic transaction
- **Dependency Injection** — repositories are injected into services,
  exactly like in the code example
- **Specification Pattern** — often paired with Repository to build
  complex, reusable query filters (`findBySpecification(spec)`)

---

## 🧵 See it in code

Full runnable example: [`repository.ts`](./repository.ts)
