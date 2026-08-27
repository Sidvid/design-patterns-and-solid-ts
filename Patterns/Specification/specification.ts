// ============================================================================
// SPECIFICATION PATTERN
// Encapsulate a business RULE (a yes/no question about an object) into its
// own reusable object, and let specifications COMBINE with and/or/not —
// instead of writing one-off, unreusable if-conditions everywhere.
// ============================================================================

interface Product {
  name: string;
  price: number;
  inStock: boolean;
  category: string;
}

// --- Step 1: The Specification contract -------------------------------
interface Specification<T> {
  isSatisfiedBy(candidate: T): boolean;
}

// --- Step 2: A base class that adds .and/.or/.not COMBINATORS on top of
// the plain interface. Every concrete rule extends this instead of
// implementing Specification directly, so chains like
// `.and(...).and(...)` keep working — each combinator IS a
// BaseSpecification too. -----------------------------------------------
abstract class BaseSpecification<T> implements Specification<T> {
  abstract isSatisfiedBy(candidate: T): boolean;

  and(other: Specification<T>): BaseSpecification<T> {
    return new AndSpecification(this, other);
  }
  or(other: Specification<T>): BaseSpecification<T> {
    return new OrSpecification(this, other);
  }
  not(): BaseSpecification<T> {
    return new NotSpecification(this);
  }
}

// --- Step 3: Combinators — let specifications COMPOSE like boolean logic --
class AndSpecification<T> extends BaseSpecification<T> {
  constructor(private readonly left: Specification<T>, private readonly right: Specification<T>) {
    super();
  }
  isSatisfiedBy(candidate: T): boolean {
    return this.left.isSatisfiedBy(candidate) && this.right.isSatisfiedBy(candidate);
  }
}

class OrSpecification<T> extends BaseSpecification<T> {
  constructor(private readonly left: Specification<T>, private readonly right: Specification<T>) {
    super();
  }
  isSatisfiedBy(candidate: T): boolean {
    return this.left.isSatisfiedBy(candidate) || this.right.isSatisfiedBy(candidate);
  }
}

class NotSpecification<T> extends BaseSpecification<T> {
  constructor(private readonly spec: Specification<T>) {
    super();
  }
  isSatisfiedBy(candidate: T): boolean {
    return !this.spec.isSatisfiedBy(candidate);
  }
}

// --- Step 4: Concrete business rules — each encapsulates ONE rule ---------
class InStock extends BaseSpecification<Product> {
  isSatisfiedBy(product: Product): boolean {
    return product.inStock;
  }
}

class PriceBelow extends BaseSpecification<Product> {
  constructor(private readonly maxPrice: number) {
    super();
  }
  isSatisfiedBy(product: Product): boolean {
    return product.price < this.maxPrice;
  }
}

class InCategory extends BaseSpecification<Product> {
  constructor(private readonly category: string) {
    super();
  }
  isSatisfiedBy(product: Product): boolean {
    return product.category === this.category;
  }
}

// --- Usage: filter a list using COMPOSED business rules --------------------
const products: Product[] = [
  { name: "Laptop", price: 1200, inStock: true, category: "electronics" },
  { name: "Mouse", price: 25, inStock: true, category: "electronics" },
  { name: "Desk", price: 300, inStock: false, category: "furniture" },
  { name: "Chair", price: 90, inStock: true, category: "furniture" },
];

// Rule: "affordable electronics that are in stock"
const affordableInStockElectronics = new InCategory("electronics")
  .and(new PriceBelow(500))
  .and(new InStock());

const results = products.filter((p) => affordableInStockElectronics.isSatisfiedBy(p));
console.log("Affordable in-stock electronics:", results);

// Rule reused elsewhere, combined differently: "cheap OR in furniture category"
const cheapOrFurniture = new PriceBelow(100).or(new InCategory("furniture"));
console.log(
  "Cheap or furniture:",
  products.filter((p) => cheapOrFurniture.isSatisfiedBy(p))
);

// --- Also usable directly for a single object (not just filtering arrays) -
const chair = products[3]!; // known to exist — fixed-size literal array above
console.log("Is chair in stock?", new InStock().isSatisfiedBy(chair));

// ============================================================================
// WHY THIS MATTERS:
// - Business rules ("affordable", "in stock", "specific category") become
//   named, TESTABLE, REUSABLE objects instead of inline conditions
//   duplicated across filter()/find()/validation code.
// - Specifications COMPOSE (.and/.or/.not) to build complex rules from
//   simple, well-tested building blocks — like Lego bricks for business
//   logic.
// - Pairs naturally with the Repository Pattern: a repository method like
//   `findBySpecification(spec)` can translate a Specification into a
//   database query, keeping filtering logic reusable between in-memory
//   filtering and real DB queries.
// ============================================================================
