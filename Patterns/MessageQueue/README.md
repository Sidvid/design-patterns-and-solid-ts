# 📬 Message Queue Pattern

> **One-liner:** Drop the work in a queue and move on — a worker will get
> to it, retry it if it fails, and never lose it.

---

## 📌 The Problem — synchronous work blocks the caller

```ts
app.post("/signup", async (req, res) => {
  await createUser(req.body);
  await sendWelcomeEmail(req.body.email); // 🚨 slow — user waits for THIS too
  res.send("ok");
});
```

The user's signup request sits there waiting on an email provider's API,
even though the email is not something they need to wait for.

---

## ✅ The Fix — enqueue it, respond immediately, process later

```
  PRODUCER                        QUEUE                       CONSUMER (worker)
┌──────────────┐          ┌─────────────────────┐        ┌──────────────────┐
│ signup handler  │  enqueue │  [msg1] [msg2] [msg3]   │ dequeue│    EmailWorker      │
│                  │─────────▶│                          │────────▶│  processes ONE       │
│ res.send("ok")   │          │  durable, ordered buffer  │        │  message at a time    │
│  (returns FAST!)  │          │                          │        └──────────────────┘
└──────────────┘          └─────────────────────┘
```

`res.send("ok")` returns immediately — the actual email send happens
later, independently, whenever a worker gets to it.

---

## 🔁 Retry + Dead Letter Queue

```
processNext(handler)
      │
      ▼
  try { await handler(message) }
      │
   ┌──┴───┐
   ✅        ❌
   │          │
 ACK      attempts < max?
 (remove    │        │
  message)  yes       no
            │          │
        re-queue    ☠️ move to
        for retry    DEAD LETTER QUEUE
                     (for manual inspection —
                      never silently dropped)
```

```
Message "bad-address" fails 3 times → moved to DLQ instead of
retrying forever or vanishing without a trace.
```

---

## ⚙️ Scaling: add more workers, not more code

```
        ┌─────────────────────┐
        │   [msg][msg][msg][msg] │  ← ONE shared queue
        └──────────┬──────────┘
        ┌───────────┼───────────┐
        ▼           ▼           ▼
   Worker 1     Worker 2     Worker 3
   (parallel processing — just add more workers to go faster)
```

Each message is typically consumed by exactly **one** worker (unlike
Pub/Sub, where a message often broadcasts to *every* subscriber).

---

## 🧠 Real-world analogy

```
 📥 A restaurant order ticket rail

 The waiter (producer) clips the order and walks away immediately —
 doesn't stand there watching it cook. Any available cook (consumer)
 grabs the next ticket. If a dish gets burned (fails), it goes back
 for a retry, or gets flagged (dead letter) if it keeps failing.
```

---

## ✅ When to use

- Any slow, non-blocking side effect (emails, PDF generation, image
  processing, webhooks, notifications)
- You need reliable retries and no data loss for background work
- You want to scale processing throughput independently of your API's
  request-handling throughput

## ❌ When it's overkill

- The caller genuinely NEEDS the result synchronously to respond
  (e.g. "compute the total price to show right now")
- Extremely low-traffic internal tools where a direct function call is
  simpler and reliable enough

---

## 🔗 Related patterns

- **Pub/Sub** — close cousin; queues usually mean "one consumer per
  message," Pub/Sub usually means "broadcast to every subscriber"
- **Outbox Pattern** — ensures messages actually MAKE IT onto the queue
  reliably, even across a local database write
- **Retry Pattern** — the retry-on-failure logic inside message
  processing is a direct application of it
- **Circuit Breaker** — often wraps the handler logic to stop a worker
  from repeatedly hammering a downstream dependency that's clearly down

---

## 🧵 See it in code

Full runnable example: [`message-queue.ts`](./message-queue.ts)
