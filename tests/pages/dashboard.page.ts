import { Page, Locator } from '@playwright/test';
import { BasePage } from './base.page';

export class DashboardPage extends BasePage {
  readonly orgNameHeader: Locator;
  readonly totalVolumeKpi: Locator;
  readonly totalBalanceKpi: Locator;
  readonly customerCountKpi: Locator;

  constructor(page: Page) {
    super(page);
    this.orgNameHeader = page.locator('[data-testid="dashboard-org-name"]');
    this.totalVolumeKpi = page.locator('[data-testid="kpi-total-volume"]');
    this.totalBalanceKpi = page.locator('[data-testid="kpi-total-balance"]');
    this.customerCountKpi = page.locator('[data-testid="kpi-customer-count"]');
  }

  async goto() {
    await this.navigateTo('/dashboard');
  }

  async getMetrics() {
    await this.totalVolumeKpi.waitFor({ state: 'visible' });
    return {
      orgName: await this.orgNameHeader.textContent(),
      totalVolume: await this.totalVolumeKpi.textContent(),
      totalBalance: await this.totalBalanceKpi.textContent(),
      customerCount: await this.customerCountKpi.textContent(),
    };
  }
}
