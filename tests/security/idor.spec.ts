import { test, expect } from '../fixtures/base.fixture';
import { SEEDED_RECORDS, ORG_IDS } from '../fixtures/test-users';

test.describe('CWE-639: Insecure Direct Object References (IDOR) Security Suite', () => {
  test.afterEach(async ({ apiHelper }) => {
    // Ensure vulnerability is toggled back to SECURE (false) after test
    await apiHelper.post(
      '/vulnerabilities/idor_financial_records/toggle',
      { isVulnerable: false },
      'superAdmin'
    );
  });

  test('Attack Simulation: When IDOR vulnerability is active, unauthorized cross-tenant record is leaked', async ({ apiHelper }) => {
    // 1. Enable vulnerability simulation
    const toggleRes = await apiHelper.post(
      '/vulnerabilities/idor_financial_records/toggle',
      { isVulnerable: true },
      'superAdmin'
    );
    expect(toggleRes.status()).toBe(200);

    // 2. Org A attacker queries Org B's financial record directly by ID
    const exploitResponse = await apiHelper.get(
      `/financial-records/${SEEDED_RECORDS.beaconFinancial1}`,
      'apexAdmin'
    );

    // Exploit succeeds in vulnerable mode
    expect(exploitResponse.status()).toBe(200);
    const body = await exploitResponse.json();
    expect(body._security_warning).toBeDefined();
    expect(body.record.id).toBe(SEEDED_RECORDS.beaconFinancial1);
    expect(body.record.organization_id).toBe(ORG_IDS.beacon);
  });

  test('Security Patch Verification: When secured with PostgreSQL RLS, IDOR is completely blocked', async ({ apiHelper }) => {
    // 1. Ensure patched state
    await apiHelper.post(
      '/vulnerabilities/idor_financial_records/toggle',
      { isVulnerable: false },
      'superAdmin'
    );

    // 2. Org A attempts to query Org B's financial record
    const response = await apiHelper.get(
      `/financial-records/${SEEDED_RECORDS.beaconFinancial1}`,
      'apexAdmin'
    );

    // Defense verification: Record access is blocked
    expect(response.status()).toBe(404);
    const body = await response.json();
    expect(body.error).toBe('Not Found');
    expect(body.code).toBe('RECORD_NOT_FOUND');
  });

  test('IDOR Boundary Test: Random or non-existent UUIDs return 404 without database error leaks', async ({ apiHelper }) => {
    const fakeUuid = '00000000-0000-0000-0000-999999999999';
    const response = await apiHelper.get(`/financial-records/${fakeUuid}`, 'apexAdmin');
    expect(response.status()).toBe(404);
    const body = await response.json();
    expect(body.code).toBe('RECORD_NOT_FOUND');
  });
});
