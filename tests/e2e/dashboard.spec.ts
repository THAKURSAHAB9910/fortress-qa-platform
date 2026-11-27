import { test, expect } from '../fixtures/base.fixture';

test.describe('End-to-End Executive Dashboard Metrics Suite', () => {
  test('Renders KPI statistics, RLS enforcement badge, and navigation sidebar', async ({ authenticatedAs, dashboardPage, page }) => {
    await authenticatedAs('apexAdmin');
    await dashboardPage.goto();

    const metrics = await dashboardPage.getMetrics();
    expect(metrics.orgName).toContain('Apex Capital Management');
    expect(metrics.totalVolume).toContain('$');
    expect(metrics.totalBalance).toContain('$');
    expect(Number(metrics.customerCount)).toBeGreaterThan(0);

    // Verify RLS status badge is visible
    await expect(page.locator('text=RLS Enforced')).toBeVisible();
  });
});
