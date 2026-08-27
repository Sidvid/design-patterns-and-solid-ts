// ============================================================================
// REPOSITORY PATTERN
// Hide *how* data is persisted (SQL, Mongo, in-memory, an external API)
// behind a simple, collection-like interface: find, save, delete.
// Business logic talks to the repository's interface, never to the
// database driver / ORM directly.
// ============================================================================

// --- The domain entity (plain data, no persistence concerns) ---------------
interface User {
  id: string;
  name: string;
  email: string;
}

// --- Step 1: Define the repository CONTRACT ---------------------------------
// Business logic will only ever depend on this interface.
interface UserRepository {
  findById(id: string): User | undefined;
  findAll(): User[];
  save(user: User): void;
  delete(id: string): void;
}

// --- Step 2: A concrete implementation — in-memory (e.g. for tests) --------
class InMemoryUserRepository implements UserRepository {
  // The storage detail (a Map here) is completely hidden from callers.
  private readonly users = new Map<string, User>();

  findById(id: string): User | undefined {
    return this.users.get(id);
  }

  findAll(): User[] {
    return Array.from(this.users.values());
  }

  save(user: User): void {
    this.users.set(user.id, user); // insert OR update — repo hides that detail too
  }

  delete(id: string): void {
    this.users.delete(id);
  }
}

// --- Step 3: A second implementation — pretend this talks to real SQL -----
// (kept simplified/fake here — in real code this would use an ORM/driver:
// pg, prisma, typeorm, mongoose, etc.)
class SqlUserRepository implements UserRepository {
  findById(id: string): User | undefined {
    console.log(`SELECT * FROM users WHERE id = '${id}'`);
    return undefined; // pretend query result
  }
  findAll(): User[] {
    console.log(`SELECT * FROM users`);
    return [];
  }
  save(user: User): void {
    console.log(`INSERT INTO users (id, name, email) VALUES (...)`, user);
  }
  delete(id: string): void {
    console.log(`DELETE FROM users WHERE id = '${id}'`);
  }
}

// --- Step 4: Business logic depends ONLY on the interface -------------------
class UserService {
  // Injected — the service has no idea if this is in-memory or real SQL.
  constructor(private readonly userRepo: UserRepository) {}

  register(user: User): void {
    const existing = this.userRepo.findById(user.id);
    if (existing) throw new Error("User already exists");
    this.userRepo.save(user);
  }

  getProfile(id: string): User | undefined {
    return this.userRepo.findById(id);
  }
}

// --- Usage: swap repositories without touching UserService ------------------
const repo = new InMemoryUserRepository(); // use SqlUserRepository in prod
const service = new UserService(repo);

service.register({ id: "1", name: "Sid", email: "sid@example.com" });
console.log(service.getProfile("1"));

// ============================================================================
// WHY THIS MATTERS:
// - Unit test UserService with InMemoryUserRepository — no real DB needed.
// - Switch databases (Postgres -> Mongo) by writing a new repository class;
//   UserService and all business logic remain untouched.
// - Query logic and persistence details are isolated in ONE layer instead
//   of being sprinkled through business logic (SELECT/INSERT scattered
//   everywhere is a code smell this pattern directly fixes).
// ============================================================================
