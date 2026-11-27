import { test, expect } from '../fixtures/base.fixture';
import { ORG_IDS, SEEDED_RECORDS } from '../fixtures/test-users';

test.describe('PostgreSQL Row-Level Security (RLS) Tenant Isolation Suite', () => {
  test('Organization A (Apex) API requests ONLY return Org A customers', async ({ apiHelper }) => {
    const response = await apiHelper.get('/customers', 'apexAdmin');
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.customers).toBeDefined();
    expect(body.customers.length).toBeGreaterThan(0);

    // Verify 100% of returned customers belong strictly to Org A
    for (const cust of body.customers) {
      expect(cust.organization_id).toBe(ORG_IDS.apex);
      expect(cust.organization_id).not.toBe(ORG_IDS.beacon);
    }
  });

  test('Organization B (Beacon) API requests ONLY return Org B customers', async ({ apiHelper }) => {
    const response = await apiHelper.get('/customers', 'beaconAdmin');
    expect(response.status()).toBe(200);

    const body = await response.json();
    expect(body.customers).toBeDefined();
    expect(body.customers.length).toBeGreaterThan(0);

    for (const cust of body.customers) {
      expect(cust.organization_id).toBe(ORG_IDS.beacon);
      expect(cust.organization_id).not.toBe(ORG_IDS.apex);
    }
  });

  test('Organization A cannot access Organization B financial records by ID (RLS IDOR Block)', async ({ apiHelper }) => {
    // Org A user queries Org B's financial record directly by ID
    const response = await apiHelper.get(`/financial-records/${SEEDED_RECORDS.beaconFinancial1}`, 'apexAdmin');

    // Under PostgreSQL RLS, 0 rows match the query so the backend returns 404 Not Found
    expect(response.status()).toBe(404);
    const body = await response.json();
    expect(body.error).toBe('Not Found');
    expect(body.code).toBe('RECORD_NOT_FOUND');
  });

  test('Organization B cannot access Organization A financial records by ID', async ({ apiHelper }) => {
    const response = await apiHelper.get(`/financial-records/${SEEDED_RECORDS.apexFinancial1}`, 'beaconAdmin');
    expect(response.status()).toBe(404);
  });

  test('Organization A cannot download Organization B confidential reports', async ({ apiHelper }) => {
    const response = await apiHelper.get(`/reports/${SEEDED_RECORDS.beaconReport1}/download`, 'apexAdmin');
    expect(response.status()).toBe(404);
  });

  test('Financial CSV Export strictly isolates tenant records', async ({ apiHelper }) => {
    const response = await apiHelper.get('/financial-records/export/csv', 'apexAdmin');
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('text/csv');

    const csvContent = await response.text();
    // Org A's reference prefix must appear
    expect(csvContent).toContain('APX-INV-2026-001');
    // Org B's reference prefix must NEVER appear
    expect(csvContent).not.toContain('BCN-INV-2026-001');
  });

  test('Cross-tenant override header is rejected for non-superadmin users', async ({ apiHelper }) => {
    // Apex user attempts to send X-Tenant-Override for Beacon Global
    const response = await apiHelper.get('/customers', 'apexAdmin', {
      headers: { 'X-Tenant-Override': ORG_IDS.beacon },
    });

    expect(response.status()).toBe(403);
    const body = await response.json();
    expect(body.code).toBe('TENANT_OVERRIDE_FORBIDDEN');
  });

  test('Super Admin can access all tenant data using tenant override or global view', async ({ apiHelper }) => {
    // Super admin with Org A override
    const resApex = await apiHelper.get('/customers', 'superAdmin', {
      headers: { 'X-Tenant-Override': ORG_IDS.apex },
    });
    expect(resApex.status()).toBe(200);
    const bodyApex = await resApex.json();
    expect(bodyApex.customers.every((c: any) => c.organization_id === ORG_IDS.apex)).toBe(true);

    // Super admin with Org B override
    const resBeacon = await apiHelper.get('/customers', 'superAdmin', {
      headers: { 'X-Tenant-Override': ORG_IDS.beacon },
    });
    expect(resBeacon.status()).toBe(200);
    const bodyBeacon = await resBeacon.json();
    expect(bodyBeacon.customers.every((c: any) => c.organization_id === ORG_IDS.beacon)).toBe(true);
  });
});
