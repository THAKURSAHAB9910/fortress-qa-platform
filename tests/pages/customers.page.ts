import { Page, Locator } from '@playwright/test';
import { BasePage } from './base.page';

export class CustomersPage extends BasePage {
  readonly addCustomerBtn: Locator;
  readonly customersTable: Locator;
  readonly nameInput: Locator;
  readonly emailInput: Locator;
  readonly industryInput: Locator;
  readonly balanceInput: Locator;
  readonly riskInput: Locator;
  readonly saveCustomerBtn: Locator;

  constructor(page: Page) {
    super(page);
    this.addCustomerBtn = page.locator('[data-testid="btn-add-customer"]');
    this.customersTable = page.locator('[data-testid="table-customers"]');
    this.nameInput = page.locator('[data-testid="input-customer-name"]');
    this.emailInput = page.locator('[data-testid="input-customer-email"]');
    this.industryInput = page.locator('[data-testid="input-customer-industry"]');
    this.balanceInput = page.locator('[data-testid="input-customer-balance"]');
    this.riskInput = page.locator('[data-testid="input-customer-risk"]');
    this.saveCustomerBtn = page.locator('[data-testid="btn-save-customer"]');
  }

  async goto() {
    await this.navigateTo('/customers');
  }

  async createCustomer(data: { name: string; email: string; industry: string; balance: number; risk: number }) {
    await this.addCustomerBtn.click();
    await this.nameInput.fill(data.name);
    await this.emailInput.fill(data.email);
    await this.industryInput.fill(data.industry);
    await this.balanceInput.fill(data.balance.toString());
    await this.riskInput.fill(data.risk.toString());
    await this.saveCustomerBtn.click();
  }

  async isCustomerVisible(name: string): Promise<boolean> {
    await this.customersTable.waitFor({ state: 'visible' });
    return await this.page.locator(`text=${name}`).isVisible();
  }
}
