import { test, expect } from '../fixtures/base.fixture';
import { TEST_USERS } from '../fixtures/test-users';
import { TestDataFactory } from '../helpers/data.factory';

test.describe('RBAC & Privilege Escalation Security Suite (CWE-285 & CWE-269)', () => {
  test('Standard User cannot modify another user role (Broken Access Control blocked)', async ({ apiHelper }) => {
    // Org A Standard user attempts to change their own or another user role to org_admin
    const response = await apiHelper.patch(
      `/users/10000000-0000-0000-0000-000000000003/role`,
      { role: 'org_admin' },
      'apexUser'
    );

    expect(response.status()).toBe(403);
    const body = await response.json();
    expect(body.code).toBe('INSUFFICIENT_ROLE_PERMISSIONS');
  });

  test('Privilege Escalation Block: Org Admin cannot elevate a user to Super Admin', async ({ apiHelper }) => {
    // Org Admin attempts to promote standard user to platform super_admin
    const response = await apiHelper.patch(
      `/users/10000000-0000-0000-0000-000000000003/role`,
      { role: 'super_admin' },
      'apexAdmin'
    );

    expect(response.status()).toBe(403);
    const body = await response.json();
    expect(body.code).toBe('PRIVILEGE_ESCALATION_BLOCKED');
  });

  test('Read-Only User cannot create customer records (Write Permission Denied)', async ({ apiHelper }) => {
    const payload = TestDataFactory.createCustomerPayload();
    const response = await apiHelper.post('/customers', payload, 'apexAuditor');

    expect(response.status()).toBe(403);
    const body = await response.json();
    expect(body.code).toBe('WRITE_PERMISSION_DENIED');
  });

  test('Read-Only User cannot post financial transactions', async ({ apiHelper }) => {
    const payload = TestDataFactory.createFinancialPayload();
    const response = await apiHelper.post('/financial-records', payload, 'apexAuditor');

    expect(response.status()).toBe(403);
    const body = await response.json();
    expect(body.code).toBe('WRITE_PERMISSION_DENIED');
  });

  test('Cross-tenant user modification is rejected: Org A admin cannot modify Org B user', async ({ apiHelper }) => {
    // Apex Admin attempts to change Beacon User role
    const beaconUserId = '10000000-0000-0000-0000-000000000006';
    const response = await apiHelper.patch(
      `/users/${beaconUserId}/role`,
      { role: 'read_only_user' },
      'apexAdmin'
    );

    expect(response.status()).toBe(403);
    const body = await response.json();
    expect(body.code).toBe('CROSS_TENANT_USER_MODIFICATION');
  });
});
