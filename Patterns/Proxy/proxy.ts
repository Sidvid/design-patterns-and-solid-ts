// ============================================================================
// PROXY PATTERN
// Provide a stand-in / placeholder for another object, controlling access
// to it. The proxy implements the SAME interface as the real object, so
// callers can't tell the difference — but the proxy can add checks,
// caching, lazy loading, or logging BEFORE delegating to the real thing.
// ============================================================================

// --- Step 1: Shared interface between the real object and its proxy -------
interface ImageService {
  getImage(id: string): string; // returns image data (simplified as string)
}

// --- Step 2: The REAL object — expensive to create/use --------------------
class RealImageService implements ImageService {
  constructor(private readonly id: string) {
    // Imagine this loads a huge image file from disk/network — expensive!
    console.log(`🖼️  Loading full image ${id} from disk (expensive!)`);
  }

  getImage(id: string): string {
    return `<binary image data for ${id}>`;
  }
}

// --- Step 3a: VIRTUAL PROXY — delays creating the expensive object until
// it's actually needed (lazy loading). --------------------------------------
class LazyImageProxy implements ImageService {
  private realService?: RealImageService; // not created yet!

  constructor(private readonly id: string) {}

  getImage(id: string): string {
    if (!this.realService) {
      // Only pay the expensive cost the FIRST time it's actually used.
      this.realService = new RealImageService(this.id);
    }
    return this.realService.getImage(id);
  }
}

// --- Step 3b: PROTECTION PROXY — checks permissions before delegating -----
class AccessControlledImageProxy implements ImageService {
  constructor(
    private readonly realService: ImageService,
    private readonly userRole: "admin" | "guest"
  ) {}

  getImage(id: string): string {
    if (this.userRole !== "admin") {
      throw new Error("🚫 Access denied: admin role required");
    }
    return this.realService.getImage(id);
  }
}

// --- Step 3c: CACHING PROXY — avoids repeating expensive work -------------
class CachingImageProxy implements ImageService {
  private readonly cache = new Map<string, string>();

  constructor(private readonly realService: ImageService) {}

  getImage(id: string): string {
    if (this.cache.has(id)) {
      console.log(`⚡ Returning cached image ${id}`);
      return this.cache.get(id)!;
    }
    const image = this.realService.getImage(id);
    this.cache.set(id, image);
    return image;
  }
}

// --- Usage -------------------------------------------------------------
console.log("--- Lazy (virtual) proxy ---");
const lazyImage: ImageService = new LazyImageProxy("photo-1");
console.log("Proxy created — notice NO 'loading' log printed yet.");
lazyImage.getImage("photo-1"); // real object created HERE, on first use

console.log("\n--- Protection proxy ---");
const real = new RealImageService("photo-2");
const guestAccess = new AccessControlledImageProxy(real, "guest");
try {
  guestAccess.getImage("photo-2");
} catch (err) {
  console.log((err as Error).message);
}

console.log("\n--- Caching proxy ---");
const cached = new CachingImageProxy(real);
cached.getImage("photo-2"); // computes + caches
cached.getImage("photo-2"); // returns from cache, no recomputation

// ============================================================================
// WHY THIS MATTERS:
// - Callers depend only on `ImageService` — real object and proxy are
//   interchangeable from the outside.
// - Proxy vs Decorator: structurally almost identical! The INTENT differs:
//   Proxy controls ACCESS to an object (lazy loading, permissions, remote
//   calls); Decorator ADDS behavior/features. In practice they often blur.
// - This is exactly what ORMs (lazy-loaded relations), API gateways
//   (access control), and caching layers (CDNs, Redis-backed caches) do
//   under the hood.
// ============================================================================
