// ============================================================================
// MESSAGE QUEUE PATTERN
// Decouple a producer from a consumer with a durable, ordered buffer in
// between. The producer doesn't wait for the work to be done — it just
// enqueues a message and moves on. A consumer (or pool of consumers)
// processes messages independently, at its own pace, with retries on
// failure. Unlike Pub/Sub's typical "broadcast to many", a queue message
// is usually consumed by exactly ONE worker.
// ============================================================================

interface QueueMessage<T> {
  id: string;
  payload: T;
  attempts: number;
}

// --- A simplified in-memory queue (real ones: SQS, RabbitMQ, BullMQ/Redis) -
class MessageQueue<T> {
  private readonly messages: QueueMessage<T>[] = [];
  private readonly maxAttempts = 3;

  enqueue(payload: T): void {
    const message: QueueMessage<T> = {
      id: Math.random().toString(36).slice(2, 8),
      payload,
      attempts: 0,
    };
    this.messages.push(message);
    console.log(`📨 Enqueued message ${message.id}`);
  }

  // A worker pulls the next message, processes it, and either:
  // - ACKs (acknowledges) on success -> message is permanently removed
  // - NACKs (fails) -> message goes back on the queue for retry (up to a
  //   limit), or to a "dead letter queue" if retries are exhausted
  async processNext(handler: (payload: T) => Promise<void>): Promise<void> {
    const message = this.messages.shift();
    if (!message) {
      console.log("📭 Queue is empty");
      return;
    }

    message.attempts++;
    try {
      await handler(message.payload);
      console.log(`✅ Message ${message.id} processed and ACKed (attempt ${message.attempts})`);
    } catch (err) {
      console.log(`❌ Message ${message.id} failed (attempt ${message.attempts}): ${(err as Error).message}`);

      if (message.attempts < this.maxAttempts) {
        console.log(`🔁 Re-queueing message ${message.id} for retry`);
        this.messages.push(message); // back of the queue, will be retried
      } else {
        console.log(`☠️  Message ${message.id} exceeded max attempts — moving to DEAD LETTER QUEUE`);
        // In real systems: a separate DLQ stores these for manual inspection.
      }
    }
  }

  size(): number {
    return this.messages.length;
  }
}

// --- Usage: producer enqueues work; a worker processes it independently ---
interface EmailJob {
  to: string;
  subject: string;
}

const emailQueue = new MessageQueue<EmailJob>();

// PRODUCER: fires off jobs without waiting for them to be sent.
emailQueue.enqueue({ to: "sid@example.com", subject: "Welcome!" });
emailQueue.enqueue({ to: "mike@example.com", subject: "Order shipped" });
emailQueue.enqueue({ to: "bad-address", subject: "Will fail" });

// CONSUMER (worker): processes messages one at a time, independently of
// whenever they were originally enqueued.
let processedCount = 0;
async function sendEmail(job: EmailJob): Promise<void> {
  if (job.to === "bad-address") {
    throw new Error("Invalid email address"); // simulate a permanent failure
  }
  console.log(`   -> Sending email to ${job.to}: "${job.subject}"`);
}

async function runWorker() {
  while (emailQueue.size() > 0) {
    await emailQueue.processNext(sendEmail);
    processedCount++;
    if (processedCount > 10) break; // safety guard against infinite retry loop in this demo
  }
}
runWorker();

// ============================================================================
// WHY THIS MATTERS:
// - The producer (whatever enqueues the email job) doesn't block waiting
//   for the email to actually send — it returns immediately. This is
//   crucial for keeping API response times fast (queue the slow work,
//   respond to the user right away).
// - If a worker crashes mid-processing, the message isn't lost — most
//   real queues only remove a message once it's explicitly ACKed.
// - Multiple workers can pull from the SAME queue to process messages IN
//   PARALLEL, scaling throughput horizontally just by adding more workers.
// - Failed messages retry automatically, and permanently-failing ones go
//   to a DEAD LETTER QUEUE instead of blocking the whole queue forever or
//   being silently dropped.
// ============================================================================
