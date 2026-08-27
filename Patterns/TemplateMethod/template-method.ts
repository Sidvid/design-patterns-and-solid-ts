// ============================================================================
// TEMPLATE METHOD PATTERN
// Define the SKELETON of an algorithm in a base class, with some steps
// fixed and some steps left abstract for subclasses to fill in. The overall
// sequence never changes — only specific steps vary.
// ============================================================================

// --- The base class defines the ALGORITHM'S SHAPE ---------------------------
abstract class DataImporter {
  // This is the "template method" — it's `final` in spirit (subclasses
  // should NOT override this), and it defines the fixed sequence of steps.
  import(filePath: string): void {
    console.log(`\n=== Importing ${filePath} ===`);
    const rawData = this.readFile(filePath); // step 1: varies per format
    const parsedData = this.parse(rawData); // step 2: varies per format
    this.validate(parsedData); // step 3: shared, fixed logic
    this.save(parsedData); // step 4: shared, fixed logic
    this.logCompletion(); // step 5: shared, fixed logic
  }

  // --- Steps that MUST be customized by each subclass (abstract) ---
  protected abstract readFile(filePath: string): string;
  protected abstract parse(rawData: string): Record<string, unknown>[];

  // --- Steps that are SHARED across all subclasses (concrete, fixed) ---
  protected validate(data: Record<string, unknown>[]): void {
    if (data.length === 0) {
      throw new Error("No records found to import");
    }
    console.log(`✅ Validated ${data.length} records`);
  }

  protected save(data: Record<string, unknown>[]): void {
    console.log(`💾 Saving ${data.length} records to the database`);
  }

  protected logCompletion(): void {
    console.log(`🎉 Import complete`);
  }

  // --- A "hook" — optional step subclasses MAY override, but don't have to.
  // Base class gives a default (no-op) implementation. ------------------
  protected beforeImport(): void {
    // default: do nothing
  }
}

// --- Concrete subclass #1: CSV import — only fills in the varying steps ---
class CsvImporter extends DataImporter {
  protected readFile(filePath: string): string {
    console.log(`📄 Reading CSV file: ${filePath}`);
    return "id,name\n1,Sid\n2,Mike"; // pretend file contents
  }

  protected parse(rawData: string): Record<string, unknown>[] {
    const [header, ...rows] = rawData.split("\n");
    if (!header) return [];
    const keys = header.split(",");
    return rows.map((row) => {
      const values = row.split(",");
      return Object.fromEntries(keys.map((k, i) => [k, values[i]]));
    });
  }
}

// --- Concrete subclass #2: JSON import — different varying steps ----------
class JsonImporter extends DataImporter {
  protected readFile(filePath: string): string {
    console.log(`📄 Reading JSON file: ${filePath}`);
    return `[{"id":1,"name":"Sid"},{"id":2,"name":"Mike"}]`; // pretend file contents
  }

  protected parse(rawData: string): Record<string, unknown>[] {
    return JSON.parse(rawData);
  }
}

// --- Usage: the OVERALL algorithm is identical for both -------------------
new CsvImporter().import("users.csv");
new JsonImporter().import("users.json");

// ============================================================================
// WHY THIS MATTERS:
// - validate(), save(), and logCompletion() are written ONCE, in the base
//   class, and every importer gets them for free — no duplication.
// - Subclasses can NEVER accidentally forget the validate/save/log steps,
//   or run them out of order, because `import()` controls the sequence.
// - Compare with Strategy: Strategy swaps the WHOLE algorithm via
//   composition (an injected object); Template Method varies PARTS of
//   ONE algorithm via inheritance (overriding specific steps).
// ============================================================================
