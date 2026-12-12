import { test, expect } from '../fixtures/base.fixture';

test.describe('End-to-End Authentication & User Experience', () => {
  test('User can login via quick profile preset, view tenant dashboard, and logout', async ({ loginPage, dashboardPage, page }) => {
    await loginPage.goto();

    // Click Apex Admin quick profile
    await loginPage.clickQuickLogin('apexAdmin');

    // Verify redirected to dashboard
    await page.waitForURL(/\/dashboard\/?/);
    expect(await dashboardPage.getActiveTenantName()).toContain('Apex Capital Management');
    expect(await dashboardPage.getUserFullName()).toContain('Alice Apex');
    expect((await dashboardPage.getUserRoleBadge()).toLowerCase()).toContain('org admin');

    // Perform logout
    await dashboardPage.logout();
    expect(page.url()).toContain('/login');
  });

  test('Invalid password displays error alert banner', async ({ loginPage }) => {
    await loginPage.goto();
    await loginPage.login('admin@apexcapital.com', 'IncorrectPassword123!');

    const errorMsg = await loginPage.getErrorMessage();
    expect(errorMsg).toContain('Invalid credentials provided');
  });

  test('Beacon Global Admin logs into isolated Organization B dashboard', async ({ loginPage, dashboardPage, page }) => {
    await loginPage.goto();
    await loginPage.clickQuickLogin('beaconAdmin');

    await page.waitForURL(/\/dashboard\/?/);
    expect(await dashboardPage.getActiveTenantName()).toContain('Beacon Global Ventures');
    expect(await dashboardPage.getUserFullName()).toContain('Bob Beacon');
  });
});
