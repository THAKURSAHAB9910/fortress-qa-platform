import { Page, Locator } from '@playwright/test';
import { BasePage } from './base.page';

export class LoginPage extends BasePage {
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly errorBanner: Locator;
  readonly quickApexAdminBtn: Locator;
  readonly quickBeaconAdminBtn: Locator;
  readonly quickApexAuditorBtn: Locator;
  readonly quickSuperAdminBtn: Locator;

  constructor(page: Page) {
    super(page);
    this.emailInput = page.locator('[data-testid="input-email"]');
    this.passwordInput = page.locator('[data-testid="input-password"]');
    this.submitButton = page.locator('[data-testid="btn-login-submit"]');
    this.errorBanner = page.locator('[data-testid="login-error-banner"]');
    this.quickApexAdminBtn = page.locator('[data-testid="quick-login-apex-admin"]');
    this.quickBeaconAdminBtn = page.locator('[data-testid="quick-login-beacon-admin"]');
    this.quickApexAuditorBtn = page.locator('[data-testid="quick-login-apex-auditor"]');
    this.quickSuperAdminBtn = page.locator('[data-testid="quick-login-super-admin"]');
  }

  async goto() {
    await this.navigateTo('/login');
  }

  async login(email: string, pass: string) {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(pass);
    await this.submitButton.click();
  }

  async clickQuickLogin(profile: 'apexAdmin' | 'beaconAdmin' | 'apexAuditor' | 'superAdmin') {
    switch (profile) {
      case 'apexAdmin':
        await this.quickApexAdminBtn.click();
        break;
      case 'beaconAdmin':
        await this.quickBeaconAdminBtn.click();
        break;
      case 'apexAuditor':
        await this.quickApexAuditorBtn.click();
        break;
      case 'superAdmin':
        await this.quickSuperAdminBtn.click();
        break;
    }
    await this.submitButton.click();
  }

  async getErrorMessage(): Promise<string> {
    await this.errorBanner.waitFor({ state: 'visible' });
    return (await this.errorBanner.textContent()) || '';
  }
}
