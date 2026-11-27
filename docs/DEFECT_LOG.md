# FORTRESS QA — SDET Formal Defect Log

**QA Automation Lead:** Vishesh (<vishesh@fortressqa.dev>)  
**Project:** FORTRESS QA Multi-Tenant Security Platform  
**Environment:** Staging / Local Test Lab (Node v20, PostgreSQL 16 PGlite / Real PG)  

---

### Defect ID: DEF-001
* **Title:** Insecure Direct Object Reference allows cross-tenant financial record access
* **Severity:** S1 (Critical) | **Priority:** P1 (High)
* **Component:** Backend API (`/api/financial-records/:id`)
* **CWE:** CWE-639: Authorization Bypass Through User-Controlled Key
* **Steps to Reproduce:**
  1. Authenticate as `admin@apexcapital.com` and obtain JWT Bearer token.
  2. Send `GET /api/financial-records/f0000000-0000-0000-0000-000000000003` (Beacon Global record ID).
  3. Observe response status and payload.
* **Expected Result:** HTTP 404 Not Found with code `RECORD_NOT_FOUND`.
* **Actual Result (Before Fix):** HTTP 200 OK returning Beacon Global's financial invoice data.
* **Root Cause:** Direct query `SELECT * FROM financial_records WHERE id = $1` omitted tenant filter and bypassed RLS context.
* **Fix Applied:** Wrapped query in `withTenantContext(request.tenantId, request.isSuperAdmin)`.
* **Verification Test:** `tests/security/idor.spec.ts` (Automated Playwright test PASSED).

---

### Defect ID: DEF-002
* **Title:** Standard user can elevate roles via unauthenticated PATCH endpoint
* **Severity:** S2 (High) | **Priority:** P1 (High)
* **Component:** Backend API (`/api/users/:id/role`)
* **CWE:** CWE-285: Improper Authorization
* **Steps to Reproduce:**
  1. Authenticate as `user@apexcapital.com` (Standard User).
  2. Send `PATCH /api/users/<user_id>/role` with payload `{"role": "org_admin"}`.
* **Expected Result:** HTTP 403 Forbidden with code `INSUFFICIENT_ROLE_PERMISSIONS`.
* **Actual Result (Before Fix):** HTTP 200 OK; database updated role to `org_admin`.
* **Fix Applied:** Attached `requireRole('org_admin', 'super_admin')` middleware.
* **Verification Test:** `tests/security/rbac-security.spec.ts` (Automated Playwright test PASSED).

---

### Defect ID: DEF-003
* **Title:** Org Admin can promote users to global Super Admin
* **Severity:** S1 (Critical) | **Priority:** P1 (High)
* **Component:** Backend API (`/api/users/:id/role`)
* **CWE:** CWE-269: Improper Privilege Management
* **Steps to Reproduce:**
  1. Authenticate as `admin@apexcapital.com`.
  2. Submit role modification to `super_admin`.
* **Expected Result:** HTTP 403 Forbidden with code `PRIVILEGE_ESCALATION_BLOCKED`.
* **Actual Result (Before Fix):** User granted platform-wide super admin privileges.
* **Fix Applied:** Added guard validating `if (role === 'super_admin' && request.user.role !== 'super_admin') throw 403`.
* **Verification Test:** `tests/security/rbac-security.spec.ts` (Automated Playwright test PASSED).

---

### Defect ID: DEF-004
* **Title:** Unfiltered customer queries expose all tenant accounts
* **Severity:** S1 (Critical) | **Priority:** P1 (High)
* **Component:** Backend API (`/api/customers`)
* **CWE:** CWE-200: Exposure of Sensitive Information
* **Steps to Reproduce:**
  1. Authenticate as Org A user.
  2. Issue `GET /api/customers` when application-level tenant filter is disabled.
* **Expected Result:** Database engine restricts output strictly to Org A records.
* **Actual Result (Before Fix):** Output contained customers from Org A and Org B.
* **Fix Applied:** Enabled `FORCE ROW LEVEL SECURITY` on `customers` and switched connection role to `fortress_app_user`.
* **Verification Test:** `tests/security/tenant-isolation.spec.ts` (Automated Playwright test PASSED).

---

### Defect ID: DEF-005
* **Title:** Insecure direct report file download allows exfiltration of confidential statements
* **Severity:** S2 (High) | **Priority:** P2 (Medium)
* **Component:** Backend API (`/api/reports/:id/download`)
* **CWE:** CWE-862: Missing Authorization
* **Steps to Reproduce:**
  1. Authenticate as Org A user.
  2. Query `GET /api/reports/e0000000-0000-0000-0000-000000000002/download` (Org B report).
* **Expected Result:** HTTP 404 Not Found.
* **Actual Result (Before Fix):** HTTP 200 OK with report content.
* **Fix Applied:** Enforced PostgreSQL RLS query on report fetch before dispatching report content.
* **Verification Test:** `tests/regression/security-regression.spec.ts` (Automated Playwright test PASSED).
