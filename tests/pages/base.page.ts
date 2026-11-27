import { Page } from '@playwright/test';

export class BasePage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async navigateTo(path: string) {
    await this.page.goto(path);
    await this.page.waitForLoadState('domcontentloaded');
  }

  async getActiveTenantName(): Promise<string> {
    return (await this.page.locator('[data-testid="active-tenant-name"]').textContent()) || '';
  }

  async getUserFullName(): Promise<string> {
    return (await this.page.locator('[data-testid="user-full-name"]').textContent()) || '';
  }

  async getUserRoleBadge(): Promise<string> {
    return (await this.page.locator('[data-testid="user-role-badge"]').textContent()) || '';
  }

  async logout() {
    await this.page.locator('[data-testid="btn-logout"]').click();
    await this.page.waitForURL('**/login**');
  }

  async openAIAssistant() {
    await this.page.locator('[data-testid="btn-open-ai-assistant"]').click();
  }
}
