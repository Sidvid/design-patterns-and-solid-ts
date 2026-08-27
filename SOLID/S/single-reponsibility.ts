// ============================================================================
// S — SINGLE RESPONSIBILITY PRINCIPLE (SRP)
// A class should have ONE reason to change. In other words: give a class
// exactly one job, and let it do that job well.
// "Responsibility" here means "a reason to change" — not "one method."
// A class can have several methods and still have a single responsibility,
// as long as they all serve the SAME purpose.
// ============================================================================

// --- ❌ BAD: this class has MANY reasons to change --------------------------
class UserServiceBad {
  createUser() {}

  validateUser() {} // reason to change #1: validation rules change

  saveUserToDatabase() {} // reason to change #2: database/ORM changes

  sendWelcomeEmail() {} // reason to change #3: email provider/template changes

  generateUserPDF() {} // reason to change #4: PDF layout/library changes

  logUserActivity() {} // reason to change #5: logging infra changes
}
// If the email template changes, you edit UserServiceBad.
// If the DB schema changes, you edit UserServiceBad.
// If the PDF layout changes, you edit UserServiceBad.
// -> ONE class, being modified for FIVE completely unrelated reasons.
// This makes the class a magnet for merge conflicts and unrelated bugs
// (touching PDF logic risks accidentally breaking email logic).
new UserServiceBad(); // kept only to illustrate the smell above — not used further

// ============================================================================
// ✅ GOOD: split each responsibility into its own class
// ============================================================================

interface User {
  id: string;
  name: string;
  email: string;
}

// Responsibility: decide whether user data is valid. Nothing else.
class UserValidator {
  validate(user: User): void {
    if (!user.email.includes("@")) {
      throw new Error("Invalid email address");
    }
    console.log("✅ User is valid");
  }
}

// Responsibility: persist a user. Nothing else.
class UserRepository {
  async save(user: User): Promise<User> {
    console.log(`💾 User ${user.id} saved to DB`);
    return user;
  }
}

// Responsibility: send emails. Nothing else.
class EmailService {
  async sendWelcomeEmail(user: User): Promise<void> {
    console.log(`📧 Welcome email sent to ${user.email}`);
  }
}

// Responsibility: generate PDFs. Nothing else.
class PdfGenerator {
  generateUserPDF(user: User): void {
    console.log(`📄 PDF generated for ${user.name}`);
  }
}

// Responsibility: record activity. Nothing else.
class ActivityLogger {
  log(action: string, userId: string): void {
    console.log(`📝 [${new Date().toISOString()}] ${action} — user ${userId}`);
  }
}

// --- The ORCHESTRATOR — its ONE job is coordinating the user-registration
// workflow. It doesn't validate, persist, email, or log ITSELF — it just
// calls the classes whose job THAT is. This is the Single Responsibility
// Principle applied ONE LEVEL UP: "orchestrate registration" is itself a
// single, well-defined responsibility. --------------------------------------
class UserService {
  constructor(
    private readonly validator: UserValidator,
    private readonly repository: UserRepository,
    private readonly emailService: EmailService,
    private readonly logger: ActivityLogger
  ) {}

  async createUser(user: User): Promise<User> {
    this.validator.validate(user);
    const savedUser = await this.repository.save(user);
    await this.emailService.sendWelcomeEmail(savedUser);
    this.logger.log("UserCreated", savedUser.id);
    return savedUser;
  }
}

// --- Usage -------------------------------------------------------------
const userService = new UserService(
  new UserValidator(),
  new UserRepository(),
  new EmailService(),
  new ActivityLogger()
);

userService.createUser({ id: "1", name: "Sid", email: "sid@example.com" });

// A separate concern (generating a PDF) stays a SEPARATE class — used only
// where it's actually needed, never forced into UserService itself.
new PdfGenerator().generateUserPDF({ id: "1", name: "Sid", email: "sid@example.com" });

// ============================================================================
// WHY THIS MATTERS:
// - Changing the email template only touches EmailService — nothing else
//   can accidentally break.
// - Each class is small enough to unit-test in complete isolation
//   (UserValidator's tests never need a database or an email provider).
// - New requirement ("also generate a PDF on signup")? Inject a
//   PdfGenerator into UserService — no existing class's internals change.
// - This is the SAME idea as the "Service Layer" + "Repository" patterns
//   working together: each collaborator does one job, and a thin
//   orchestrator wires them into a use case.
// ============================================================================
