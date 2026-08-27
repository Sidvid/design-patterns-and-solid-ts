# 📡 Pub/Sub (Publish-Subscribe) Pattern

> **One-liner:** Publishers shout into a topic; subscribers listen to
> topics they care about. Neither side knows the other exists.

---

## 📌 The Problem — direct coupling between services

```ts
// OrderService would otherwise need to know about EVERY interested party:
placeOrder(order) {
  emailService.sendConfirmation(order);      // 🚨 direct dependency
  analyticsService.recordRevenue(order);     // 🚨 direct dependency
  fraudService.checkForFraud(order);         // 🚨 direct dependency
  // adding LoyaltyPointsService later means editing THIS method again
}
```

---

## ✅ The Fix — a broker sits in between

```
     PUBLISHER                      BROKER                    SUBSCRIBERS
┌──────────────────┐        ┌───────────────────┐      ┌────────────────────┐
│   OrderService       │───▶│    EventBroker         │───▶│   EmailService         │
│                        │publish│  topic: "order.placed"  │    │                        │
│  placeOrder(order)     │(topic)│                        │notify├────────────────────┤
│  (has NO idea who's     │        │  subscribers: [...]     │      │   AnalyticsService      │
│   listening, or how      │        │                        │      ├────────────────────┤
│   many there are)         │        │                        │      │   FraudDetectionService │
└──────────────────┘        └───────────────────┘      └────────────────────┘
```

`OrderService` only knows about the **topic name** (`"order.placed"`) —
never about `EmailService`, `AnalyticsService`, or `FraudDetectionService`
directly. It could be broadcasting to zero listeners or twenty; it
doesn't change a single line of `OrderService`'s code either way.

---

## 🔁 What happens on publish

```
orderService.placeOrder("order-1", 89)
      │
      ▼
broker.publish("order.placed", { orderId: "order-1", total: 89 })
      │
      ├──▶ EmailService:      "sending confirmation..."
      ├──▶ AnalyticsService:  "recording $89 revenue..."
      └──▶ FraudDetectionService: total < 500, no flag raised

orderService.placeOrder("order-2", 750)
      │
      ▼
broker.publish("order.placed", { orderId: "order-2", total: 750 })
      │
      ├──▶ EmailService:      "sending confirmation..."
      ├──▶ AnalyticsService:  "recording $750 revenue..."
      └──▶ FraudDetectionService: total > 500 → 🚨 flagged for review!
```

---

## 🧠 Pub/Sub vs Observer — the key difference

| | Observer | Pub/Sub |
|---|---|---|
| Where do publisher/subscribers live? | Same process, direct object references | Potentially different services/processes entirely |
| Who connects them? | The subject holds a list of observers directly | A separate broker (Kafka, Redis, SNS, RabbitMQ) |
| Coupling | Subject knows it has observers (just not their type) | Publisher doesn't even know the broker's subscribers exist |

Pub/Sub is Observer's pattern "grown up" to work **across network
boundaries and service ownership**.

---

## ✅ When to use

- Multiple independent services need to react to the same event, and
  shouldn't know about each other
- You want to add new consumers of an event without touching the
  publisher at all
- Building event-driven microservices

## ❌ When it's overkill

- Everything lives in one process with no need for network-level
  decoupling — plain Observer (or even direct calls) is simpler
- You need GUARANTEED, ORDERED, exactly-once delivery with strict
  consumer tracking — that leans more toward a **Message Queue** with
  explicit acknowledgment semantics

---

## 🔗 Related patterns

- **Observer Pattern** — the in-process ancestor of this idea
- **Message Queue** — a close cousin; Pub/Sub is typically "broadcast to
  many," while a queue is typically "exactly one consumer processes each
  message" — many real systems (Kafka) support both models
- **Event-Driven Architecture** — Pub/Sub is the core mechanism most EDA
  systems are built on top of

---

## 🧵 See it in code

Full runnable example: [`pub-sub.ts`](./pub-sub.ts)
