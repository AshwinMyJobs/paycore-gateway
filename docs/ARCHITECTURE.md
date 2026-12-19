
Architecture Design Document (ADD): Payment Gateway Platform


1. Document Metadata

• Project Name: PayCore Gateway (Full-Stack Reference Architecture)
• Author / Architect: Principal / Lead Engineer
• Status: Approved for Implementation
• Primary Stack: Java 21 (Spring Boot 3), React 18 (TypeScript), PostgreSQL 16, Redis 7, Apache Kafka, Docker

2. Executive Summary & Domain Scope

A fault-tolerant, strongly consistent Payment Gateway API enabling merchants to accept online payments (Cards as primary rail, UPI/NetBanking via pluggable adapters), track immutable double-entry ledgers, issue refunds, and receive asynchronous status updates via webhooks.

Key Domain Actors

• Customer: End-user initiating payment via the Hosted Checkout UI.
• Merchant: Business integrating the gateway via REST APIs and Merchant Dashboard.
• Payment Gateway (Our System): Orchestrates payment state, enforces idempotency, records ledgers, and routes bank requests.
• PSP / Acquiring Bank: Merchant-side financial processor handling settlement.
• Card Network / Payment Rail: Routing network (Visa/Mastercard for Cards; NPCI for UPI).
• Issuing Bank: Customer's bank authorizing funds.

3. Requirements & Architectural Trade-Offs


Functional Requirements (FR)

1. Pay-In Processing: Two-step Authorization (hold funds) and Capture (confirm funds) flow.
2. Idempotent APIs: Guarantee zero duplicate charges on client/network retries using Idempotency-Key.
3. Double-Entry Ledger: Immutable, append-only accounting log (DEBIT / CREDIT pairs) for every state transition.
4. Asynchronous Webhooks: Reliable push notifications to Merchant callback URLs upon terminal payment states.
5. Refunds & Settlements: Support merchant-initiated refunds and batch end-of-day payout calculations.

Non-Functional Requirements (NFR) & CAP Trade-Offs

• Strong Consistency over Availability (CP): Financial transactions prioritize ACID compliance and zero data loss over eventual consistency.
• High Durability: Database commits (fsync) and Transactional Outbox writes must succeed before returning 200/202 to clients.
• Low Latency: Gateway processing overhead < 300ms (excluding external bank network latency).
• Resilience: Circuit breakers and timeouts isolate slow external banking APIs.

4. High-Level Microservices Architecture


Component / Service	Technology	Core Responsibility
Frontend: Checkout & Portal	React 18, TypeScript, Tailwind	Hosted Checkout Modal (Card/UPI) + Merchant Dashboard (Txns, Refunds, Webhook Logs).
API Gateway	Spring Cloud Gateway	Auth (API Key/HMAC), Rate Limiting (Redis), SSL termination, request routing.
Payment Service	Java 21, Spring Boot 3	Payment state machine (INITIATED → AUTHORIZED → CAPTURED), idempotency, Outbox publisher.
PSP Connector Service	Java 21, Resilience4j	Strategy-pattern adapters for external banks/rails; circuit breakers & timeout handling.
Ledger Service	Java 21, PostgreSQL	Kafka consumer writing immutable double-entry accounting records.
Notification Service	Java 21, Kafka	Dispatches Merchant HTTP webhooks with exponential backoff & Dead Letter Queue (DLQ).


5. End-to-End Transaction & Failure Strategy

1. Sync Path: React Checkout → API Gateway → Payment Service checks Redis + PostgreSQL for Idempotency-Key, calls PSP Connector, updates payment status, and writes an event to the Transactional Outbox in a single ACID transaction.
2. Async Path: Outbox relay publishes PAYMENT_CAPTURED to Kafka. Independent consumers update the Double-Entry Ledger, calculate Merchant Settlements, and fire Merchant Webhooks.
3. Failure Handling:
	• Client Retries: Handled via Idempotency-Key unique constraint + Redis lock.
	• Bank Timeouts: Payment marked PENDING; background Reconciliation Poller queries bank status.
	• Merchant Server Down: Kafka retry topics with exponential backoff → DLQ surfaced on React Dashboard.

6. Target Local Development Stack (Dockerized)

• Runtime & Backend: Java 21 (Virtual Threads enabled), Spring Boot 3.x, Maven/Gradle
• Frontend: Node.js 20+, React 18 + Vite + TypeScript
• Infrastructure (Docker Compose): PostgreSQL 16, Redis 7, Apache Kafka (KRaft mode)


7. Implementation Roadmap & Setup Log


Phase Status Tracker

• Phase 1: Domain & Jargon – Defined 6 core actors, Authorization vs. Capture flow, Idempotency, Double-Entry Ledger, and Webhooks.
• Phase 2: High-Level Design (HLD) – Defined FR/NFR trade-offs (CP over AP), 5 core microservices, Sync + Async (Transactional Outbox + Kafka) flow, and failure recovery.
• Phase 3: Tech Stack & Architecture Doc – Locked in Java 21, Spring Boot 3, React 18 (TypeScript), PostgreSQL 16, Redis 7, and Kafka (KRaft).
• Phase 4: Environment & Repo Setup (In Progress)
	• Step 4.1: Initialized local Git monorepo (paycore-gateway) with docs/, infra/, backend/, and frontend/ structure.
	• Step 4.2: Configure infra/docker-compose.yml for PostgreSQL, Redis, and Kafka.
• Phase 5: Backend Implementation (Java 21 Microservices)
	• Step 5.1: payment-service (REST APIs, Idempotency check, State Machine, Transactional Outbox).
	• Step 5.2: psp-connector-service (Mock Bank/Card & UPI Strategy adapters + Resilience4j Circuit Breaker).
	• Step 5.3: ledger-service & notification-service (Kafka consumers for Double-Entry accounting & Merchant Webhooks).
• Phase 6: Frontend Implementation (React 18 + TypeScript)
	• Step 6.1: Hosted Checkout Modal (Card/UPI payment simulator).
	• Step 6.2: Merchant Dashboard (Live transactions, Refunds, Webhook logs).
	

All stages completed now moving on to implementing stage 2

---
---

## 7. Multi-Tenant SaaS Architecture & API Gateway

`paycore-gateway` operates as a **multi-tenant payment platform** serving multiple merchant tenants (**Amazon**, **Flipkart**, and **Swiggy**) over shared microservices while enforcing tenant isolation, authentication, and noisy-neighbor protection.

### Multi-Tenant Request Flow

```text
[React Multi-Tenant UI :5173]
   ├── Amazon   (X-API-Key: pk_live_amazon)
   ├── Flipkart (X-API-Key: pk_live_flipkart)
   └── Swiggy   (X-API-Key: pk_live_swiggy)
          │
          ▼
[Spring Cloud API Gateway :8000]
   ├── 1. Validates X-API-Key ──► Injects trusted X-Tenant-Id header
   └── 2. Redis Token-Bucket Rate Limiter (keyed by X-Tenant-Id ──► HTTP 429 on burst)
          │
          ├── /api/v1/payments/** ──► [payment-service :8080] ──► PostgreSQL (public) + Kafka
          └── /api/v1/ledger/**   ──► [settlement-ledger-service :8081] ──► PostgreSQL (ledger)
```

### Architectural Decisions
* **Shared Compute + Tenant Isolation (Pool + Schema-per-Service Model):** A single deployment of `payment-service` and `settlement-ledger-service` serves all tenants dynamically via `merchant_id` (`tenant_id`) partitioning, while Flyway isolates service schemas (`public` vs. `ledger`).
* **Unified Edge Entry Point (`api-gateway` on Port `8000`):** Spring Cloud Gateway exposes one single origin to frontend clients and routes traffic internally to downstream microservices.
* **Tenant Authentication & Anti-Spoofing (`X-API-Key` → `X-Tenant-Id`):** The gateway validates each merchant's API key and injects a trusted `X-Tenant-Id` header downstream so tenants cannot spoof another merchant's payload.
* **Noisy-Neighbor Protection (Per-Tenant Redis Rate Limiting):** A custom `KeyResolver` on `X-Tenant-Id` paired with Redis Token-Bucket rate limiting caps burst traffic per merchant tier (`HTTP 429 Too Many Requests`), ensuring a flash sale on one tenant never degrades latency for others.

### Implementation Status
- [x] **Multi-Tenant Checkout Simulator (Frontend):** Side-by-side checkout cards for Amazon (`MERCH-AMAZON-01`), Flipkart (`MERCH-FLIPKART-01`), and Swiggy (`MERCH-SWIGGY-01`), each sending its own `X-API-Key`, `merchantId`, and unique `Idempotency-Key`.
- [x] **Tenant-Isolated Merchant Dashboard (Frontend):** Dynamic tenant switcher querying isolated payment histories and net double-entry ledger balances per merchant.
- [ ] **Spring Cloud Gateway (`backend/api-gateway`):** Configure reactive routing, `X-API-Key` authentication filter, and Redis Token-Bucket per-tenant rate limiting.


# 1. Start PostgreSQL, Redis, and Kafka in the background
docker compose -f infra/docker-compose.yml up -d

# 2. Check that all 3 containers are Up / Healthy
docker ps

