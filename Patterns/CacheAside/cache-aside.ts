// ============================================================================
// CACHE-ASIDE PATTERN (a.k.a. Lazy Loading)
// The application code manages the cache directly: check the cache first;
// on a miss, load from the database, THEN populate the cache for next
// time. The cache doesn't sit "in front of" the database automatically —
// your code sits "beside" it and coordinates both.
// ============================================================================

interface UserProfile {
  id: string;
  name: string;
  email: string;
}

// --- A slow "database" (simulated with an artificial delay) ---------------
class UserDatabase {
  private readonly users = new Map<string, UserProfile>([
    ["1", { id: "1", name: "Sid", email: "sid@example.com" }],
  ]);

  async findById(id: string): Promise<UserProfile | undefined> {
    console.log(`🐢 Querying DATABASE for user ${id} (slow!)`);
    await new Promise((r) => setTimeout(r, 300)); // simulate slow DB query
    return this.users.get(id);
  }
}

// --- A fast in-memory cache (in real life: Redis / Memcached) --------------
class Cache {
  private readonly store = new Map<string, { value: unknown; expiresAt: number }>();

  get<T>(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key); // expired — treat as a miss
      return undefined;
    }
    return entry.value as T;
  }

  set(key: string, value: unknown, ttlMs: number): void {
    this.store.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  delete(key: string): void {
    this.store.delete(key);
  }
}

// --- THE CACHE-ASIDE LOGIC — lives in the application layer ----------------
class UserService {
  constructor(private readonly db: UserDatabase, private readonly cache: Cache) {}

  async getUser(id: string): Promise<UserProfile | undefined> {
    const cacheKey = `user:${id}`;

    // 1. Check the cache FIRST.
    const cached = this.cache.get<UserProfile>(cacheKey);
    if (cached) {
      console.log(`⚡ Cache HIT for user ${id}`);
      return cached;
    }

    // 2. Cache miss — fall through to the slow database.
    console.log(`❌ Cache MISS for user ${id}`);
    const user = await this.db.findById(id);

    // 3. Populate the cache so the NEXT read is fast (TTL = 60 seconds).
    if (user) {
      this.cache.set(cacheKey, user, 60_000);
    }

    return user;
  }

  // On UPDATE, invalidate the cache entry — never let it silently go stale.
  async updateUser(user: UserProfile): Promise<void> {
    console.log(`💾 Writing user ${user.id} to database`);
    // ... db.save(user) would go here ...
    this.cache.delete(`user:${user.id}`); // force the next read to refetch fresh data
  }
}

// --- Usage -------------------------------------------------------------
async function demo() {
  const service = new UserService(new UserDatabase(), new Cache());

  console.time("1st read (miss)");
  await service.getUser("1");
  console.timeEnd("1st read (miss)");

  console.time("2nd read (hit)");
  await service.getUser("1"); // should be near-instant
  console.timeEnd("2nd read (hit)");

  await service.updateUser({ id: "1", name: "Sid Updated", email: "sid@example.com" });

  console.time("3rd read (miss again, after invalidation)");
  await service.getUser("1");
  console.timeEnd("3rd read (miss again, after invalidation)");
}
demo();

// ============================================================================
// WHY THIS MATTERS:
// - Massively reduces load on the database for frequently-read, rarely-
//   changed data (user profiles, product listings, config).
// - The cache holds ONLY what's actually been requested ("lazy" —
//   populated on demand), unlike pre-warming an entire dataset upfront.
// - ⚠️ The tricky part is CACHE INVALIDATION: if you forget to delete/update
//   the cache entry on writes, reads will keep returning STALE data. This
//   is why `updateUser()` explicitly deletes the cache key above.
// - TTLs (time-to-live) act as a safety net — even if invalidation logic
//   is missed somewhere, stale data self-heals once the TTL expires.
// ============================================================================
