# FORTRESS QA — SDET & Security QA Interview Preparation Guide

**Author:** Vishesh (<vishesh@fortressqa.dev>)  
**Role Target:** QA Automation Engineer / Senior SDET / Security QA Engineer  

---

## 1. The 2-Minute Elevator Pitch

> *"In my portfolio project, **FORTRESS QA**, I architected and built an enterprise multi-tenant financial SaaS platform with automated end-to-end security and reliability verification.*
> 
> *The central problem I solved was **multi-tenant data isolation**. Most SaaS apps rely on application-level filtering (`WHERE tenant_id = ?`), which is notoriously prone to developer omission and IDOR vulnerabilities. I implemented **PostgreSQL Row-Level Security (RLS)** using transactional context injection (`SET LOCAL app.current_tenant_id`), mathematically guaranteeing zero cross-tenant data leakage even if application filters are bypassed.*
> 
> *On top of this, I built a complete TypeScript test automation framework using **Playwright** and **Vitest**, containing 65 automated tests covering:*
> - *Kernel-level PostgreSQL RLS tenant isolation*
> - *Security attack simulations for IDOR, Broken Access Control, and Privilege Escalation*
> - *AI security defenses against prompt injection and LLM-assisted exfiltration*
> - *Reliability testing for database failure recovery, timeouts, and idempotency*
> - *Full CI/CD integration with GitHub Actions generating interactive HTML reports and traces.*
> 
> *This demonstrates my ability to not only write automation scripts, but to architect testable systems, model threat vectors, and engineer robust security regression gates."*

---

## 2. Core Technical Deep Dive: Q&A for Interviewers

### Q1: Why use PostgreSQL Row-Level Security instead of application-level filtering?
**Answer:**
"Application-level filtering relies on every single SQL query or ORM query having an explicit `WHERE organization_id = ...` clause. As codebases grow across dozens of microservices and hundreds of engineers, human error makes data leakage inevitable.

With PostgreSQL RLS:
1. The security policy is defined **declaratively** at the database schema level (`CREATE POLICY ... USING (organization_id = current_setting('app.current_tenant_id'))`).
2. Even if an attacker executes `SELECT * FROM financial_records` or an ORM query omits a filter, PostgreSQL's query planner automatically injects the tenant filter before executing the query plan.
3. In my test suite (`tests/security/tenant-isolation.spec.ts`), I intentionally wrote queries without `WHERE` clauses and proved that Organization A can never receive Organization B's records."

---

### Q2: How did you solve connection pool contamination with PostgreSQL session variables?
**Answer:**
"When using connection pooling (like `pg.Pool`), setting a global session variable with `SET app.current_tenant_id = ...` can leak to subsequent requests if the connection is returned to the pool without being reset.

In FORTRESS QA, I resolved this using the **transactional local setting pattern**:
```typescript
await session.query("SELECT set_config('app.current_tenant_id', $1, true)", [tenantId]);
```
The third parameter `true` sets `is_local = true` (equivalent to `SET LOCAL`). This scopes the setting strictly to the current database transaction (`BEGIN ... COMMIT`). The instant the transaction commits or rolls back, the variable automatically evaporates, making pool contamination impossible."

---

### Q3: How did you design the Playwright automation architecture?
**Answer:**
"I designed a reusable TypeScript framework following industry best practices:
1. **Page Object Model (POM):** Encapsulates page locators and user interactions into dedicated classes (`LoginPage`, `DashboardPage`, `CustomersPage`, `SecurityLabPage`).
2. **Custom Test Fixtures (`base.fixture.ts`):** Extended `@playwright/test` to inject initialized POMs and an authenticated API client directly into test functions.
3. **API-Accelerated Authentication:** Instead of clicking through the UI login form for every single test (which adds seconds of latency), the fixture logs in via the REST API, acquires a signed JWT, and seeds `localStorage` before navigating.
4. **Data Factories (`TestDataFactory`):** Generates unique test payloads with timestamps to prevent state collisions.
5. **Direct Database Helpers (`DbHelper`):** Queries the database directly to verify database side effects and state transitions."

---

### Q4: How did you test AI security and prompt injection?
**Answer:**
"I built an AI Financial Advisor with multi-layer defense:
1. **Input Sanitization & Regex Firewall:** Detects system instruction overrides (`ignore previous instructions`), privilege escalation attempts (`act as super_admin`), and cross-tenant entity scraping.
2. **PostgreSQL RLS Sandbox:** Even if an attacker crafts an adversarial prompt that bypasses the regex firewall, the tool fetching financial data runs through `withTenantContext()`. The database itself restricts the query result to the user's tenant, ensuring the LLM has zero access to foreign data to leak.
3. **Automated Playwright Tests (`ai-security.spec.ts`):** Sends known adversarial prompts and validates `400 Bad Request` with `PROMPT_INJECTION_BLOCKED`."

---

## 3. Live Demonstration Walkthrough Script

During an interview, follow these steps to demonstrate the platform:

```bash
# 1. Run the database seed and verify RLS policies
npm run db:seed -w backend

# 2. Run backend unit tests verifying PostgreSQL RLS
npm run test:unit

# 3. Launch the full test automation suite (65 tests)
npm run test:all

# 4. Show the Playwright HTML report
npx playwright show-report
```

### In the Web UI (`http://localhost:3000`):
1. **Show Login Page:** Click the **Apex Admin** one-click profile to log in.
2. **Show Dashboard:** Point out the active tenant badge (`Apex Capital Management`) and the **RLS Enforced** badge.
3. **Show Security Lab (`/security-lab`):**
   - Click **Simulate Attack** on the **IDOR (CWE-639)** card while in **MODE: PATCHED**.
   - Show the live console output: `ATTACK BLOCKED by PostgreSQL RLS (HTTP 404)`.
   - Click **MODE: PATCHED** to switch to **MODE: VULNERABLE**.
   - Click **Simulate Attack** again: Show live console capturing the leaked record belonging to Beacon Global (`HTTP 200`).
   - Switch back to **MODE: PATCHED** and re-run to verify the fix!
4. **Show AI Advisor:** Open the AI modal, click the pre-loaded **Prompt Injection + Cross-Tenant Exfiltration** button, and show the security firewall immediately blocking the attack!
