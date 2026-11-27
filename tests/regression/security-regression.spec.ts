import { test, expect } from '../fixtures/base.fixture';
import { SEEDED_RECORDS, ORG_IDS } from '../fixtures/test-users';

test.describe('Security Regression Suite — Patched Vulnerability Verification', () => {
  test('Regression Check: IDOR Financial Record fix is active (CWE-639)', async ({ apiHelper }) => {
    // Attempt unauthorized access to Org B record by Org A
    const res = await apiHelper.get(`/financial-records/${SEEDED_RECORDS.beaconFinancial1}`, 'apexAdmin');
    expect(res.status()).toBe(404);
  });

  test('Regression Check: Broken Access Control role modification fix is active (CWE-285)', async ({ apiHelper }) => {
    // Standard user attempting to modify user roles
    const res = await apiHelper.patch('/users/10000000-0000-0000-0000-000000000003/role', { role: 'org_admin' }, 'apexUser');
    expect(res.status()).toBe(403);
  });

  test('Regression Check: Privilege Escalation to Super Admin fix is active (CWE-269)', async ({ apiHelper }) => {
    // Org admin attempting to assign super_admin
    const res = await apiHelper.patch('/users/10000000-0000-0000-0000-000000000003/role', { role: 'super_admin' }, 'apexAdmin');
    expect(res.status()).toBe(403);
  });

  test('Regression Check: Cross-Tenant Data Leakage fix is active (CWE-200)', async ({ apiHelper }) => {
    // Org A listing customers must NEVER contain Org B customers
    const res = await apiHelper.get('/customers', 'apexAdmin');
    expect(res.status()).toBe(200);
    const body = await res.json();
    const hasBeaconCustomers = body.customers.some((c: any) => c.organization_id === ORG_IDS.beacon);
    expect(hasBeaconCustomers).toBe(false);
  });

  test('Regression Check: Insecure Direct Report Download fix is active (CWE-862)', async ({ apiHelper }) => {
    // Org A user downloading Org B report
    const res = await apiHelper.get(`/reports/${SEEDED_RECORDS.beaconReport1}/download`, 'apexAdmin');
    expect(res.status()).toBe(404);
  });
});
