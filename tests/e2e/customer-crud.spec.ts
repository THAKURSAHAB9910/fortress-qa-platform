import { test, expect } from '../fixtures/base.fixture';

test.describe('End-to-End Customer Directory & RBAC CRUD Suite', () => {
  test('Org Admin can view customer table and create a new customer record', async ({ authenticatedAs, customersPage, page }) => {
    await authenticatedAs('apexAdmin');
    await customersPage.goto();

    const timestamp = Date.now();
    const customerData = {
      name: `UI Client Enterprise ${timestamp}`,
      email: `contact_${timestamp}@uiclient.com`,
      industry: 'Aerospace Engineering',
      balance: 920000.50,
      risk: 15,
    };

    await customersPage.createCustomer(customerData);

    // Verify newly added customer is present in table
    await expect(page.locator(`text=${customerData.name}`)).toBeVisible();
  });

  test('Read-Only Auditor has customer creation button disabled', async ({ authenticatedAs, customersPage, page }) => {
    await authenticatedAs('apexAuditor');
    await customersPage.goto();

    const addBtn = page.locator('[data-testid="btn-add-customer"]');
    await expect(addBtn).toBeDisabled();
    await expect(addBtn).toContainText('Read-Only');
  });
});
