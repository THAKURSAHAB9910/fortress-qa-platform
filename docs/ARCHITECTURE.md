# FORTRESS QA — System Architecture & Multi-Tenant Isolation Blueprint

**Author:** Vishesh (<vishesh@fortressqa.dev>)  
**Role:** Senior SDET / Security QA Architect  
**Platform Version:** 1.0.0  

---

## 1. Executive Architectural Overview

**FORTRESS QA** is an enterprise-grade multi-tenant financial SaaS platform engineered to demonstrate robust security, database-level tenant isolation, and automated reliability testing. 

Unlike traditional multi-tenant applications that rely solely on application-level filtering (e.g. `WHERE organization_id = ?` in backend queries—which is susceptible to human oversight and SQL injection), FORTRESS QA enforces multi-tenancy at the **PostgreSQL database engine level** using **Row-Level Security (RLS)**.

```mermaid
graph TD
    Client["Clients & Automated Test Suites (Playwright)"]
    Frontend["Next.js 14 App Router UI (Port 3000)"]
    Backend["Fastify TypeScript REST Backend (Port 4000)"]
    
    subgraph "Fastify Middleware Pipeline"
        AuthMiddleware["JWT Authentication & Blacklist Guard"]
        TenantResolver["Tenant Context Resolver (JWT & Override)"]
        RBACGuard["Role-Based Access Control Guard"]
    end
    
    subgraph "Database Isolation Layer"
        RLSContext["withTenantContext() (Transaction Scope)"]
        SessionConfig["SET LOCAL app.current_tenant_id = $tenant_id"]
        PostgresEngine["PostgreSQL Engine with FORCE ROW LEVEL SECURITY"]
    end

    Client -->|HTTPS / UI & REST| Frontend
    Client -->|APIRequestContext / REST| Backend
    Frontend -->|Authenticated Fetch (Bearer JWT)| Backend
    
    Backend --> AuthMiddleware
    AuthMiddleware --> TenantResolver
    TenantResolver --> RBACGuard
    RBACGuard --> RLSContext
    RLSContext --> SessionConfig
    SessionConfig --> PostgresEngine
```

---

## 2. PostgreSQL Row-Level Security (RLS) Mechanics

### 2.1 The Central Technical Differentiator
In multi-tenant financial applications, accidental cross-tenant data leakage is an existential risk. Application code changes, new junior developer queries, or complex ORM joins can easily omit tenant filters.

FORTRESS QA eliminates this attack vector by delegating isolation to the PostgreSQL query planner:

```sql
-- 1. Enable and Force RLS on Multi-Tenant Tables
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers FORCE ROW LEVEL SECURITY;

ALTER TABLE financial_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_records FORCE ROW LEVEL SECURITY;

-- 2. Declarative Tenant Isolation Policy
CREATE POLICY customer_tenant_isolation ON customers
    FOR ALL
    USING (
        current_setting('app.is_super_admin', true) = 'true'
        OR (
            NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL
            AND organization_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
        )
    )
    WITH CHECK (
        current_setting('app.is_super_admin', true) = 'true'
        OR (
            NULLIF(current_setting('app.current_tenant_id', true), '') IS NOT NULL
            AND organization_id = NULLIF(current_setting('app.current_tenant_id', true), '')::uuid
        )
    );
```

### 2.2 Connection Pool Contamination Prevention
A major vulnerability in naive session variable implementations is connection pool leakage: if Request A sets a session variable on a pooled connection and finishes, Request B might reuse that connection and inherit Request A's tenant scope.

FORTRESS QA implements the transactional context pattern:

```mermaid
sequenceDiagram
    participant API as Fastify Request Handler
    participant Pool as Database Connection Pool
    participant PG as PostgreSQL Engine

    API->>Pool: Acquire Client Session
    Pool->>PG: BEGIN Transaction
    API->>PG: SET LOCAL ROLE fortress_app_user
    API->>PG: SELECT set_config('app.current_tenant_id', $tenantId, true)
    API->>PG: SELECT set_config('app.is_super_admin', 'false', true)
    
    Note over PG: Third parameter 'is_local = true' scopes setting strictly to current transaction.
    
    API->>PG: Execute Business Queries (SELECT, INSERT, UPDATE)
    PG-->>API: Filtered Rows Returned (Restricted to Tenant)
    
    API->>PG: COMMIT (or ROLLBACK on error)
    Note over PG: Transaction ends: local settings and role automatically evaporate.
    API->>Pool: Release Client back to Pool in pristine state
```

---

## 3. Role-Based Access Control (RBAC) Matrix

| Operation / Resource | Super Admin | Organization Admin | Standard User | Read-Only Auditor |
| :--- | :---: | :---: | :---: | :---: |
| **Cross-Tenant View** | Allowed | Denied | Denied | Denied |
| **View Tenant Dashboard** | Allowed | Allowed | Allowed | Allowed |
| **View Customers & Finances** | Allowed | Allowed | Allowed | Allowed |
| **Create Customer Records** | Allowed | Allowed | Allowed | **Blocked (403)** |
| **Post Financial Transactions** | Allowed | Allowed | Allowed | **Blocked (403)** |
| **Generate Financial Reports** | Allowed | Allowed | Allowed | **Blocked (403)** |
| **Download Tenant Reports** | Allowed | Allowed | Allowed | Allowed |
| **Provision New Organization Users** | Allowed | Allowed | **Blocked (403)** | **Blocked (403)** |
| **Modify User Roles** | Allowed | Allowed | **Blocked (403)** | **Blocked (403)** |
| **Promote User to Super Admin** | Allowed | **Blocked (403)** | **Blocked (403)** | **Blocked (403)** |

---

## 4. Test Automation Architecture

The automation framework is constructed in modern TypeScript using Playwright and Vitest:

```mermaid
graph LR
    subgraph "Playwright Test Architecture"
        Fixtures["Custom Fixtures (test.extend)"]
        POM["Page Object Models (Login, Dashboard, Customers, SecurityLab)"]
        APIClient["API Helper (Bearer Token Auth)"]
        DBValidator["Database Validation Helper"]
        DataFactory["TestDataFactory (Dynamic Payload Generators)"]
    end

    subgraph "Test Suites (65 Automated Tests)"
        UI["E2E UI Tests (Browser Chromium)"]
        API["API Integration & Schema Tests"]
        Isolation["PostgreSQL RLS Tenant Isolation Suite"]
        Security["Security Attack Simulations (IDOR, Broken Access, Escalation)"]
        AISecurity["AI Prompt Firewall & Exfiltration Tests"]
        Reliability["Reliability & Failure Recovery Tests"]
        Regression["Security Regression Verification"]
    end

    Fixtures --> UI
    Fixtures --> API
    Fixtures --> Isolation
    Fixtures --> Security
    Fixtures --> AISecurity
    Fixtures --> Reliability
    Fixtures --> Regression
    
    POM --> UI
    APIClient --> API
    APIClient --> Isolation
    APIClient --> Security
    APIClient --> AISecurity
    APIClient --> Reliability
```
