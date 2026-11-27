import { Page, Locator } from '@playwright/test';
import { BasePage } from './base.page';

export class SecurityLabPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  async goto() {
    await this.navigateTo('/security-lab');
  }

  async toggleVulnerability(vulnId: string) {
    const toggleBtn = this.page.locator(`[data-testid="toggle-vuln-${vulnId}"]`);
    await toggleBtn.click();
    await this.page.waitForTimeout(500);
  }

  async runAttackSimulation(vulnId: string) {
    const attackBtn = this.page.locator(`[data-testid="btn-simulate-attack-${vulnId}"]`);
    await attackBtn.click();
    // Wait for output card
    const card = this.page.locator(`[data-testid="vuln-card-${vulnId}"]`);
    await card.locator('text=Live Attack Execution Log:').waitFor({ state: 'visible', timeout: 10000 });
  }

  async getAttackOutcome(vulnId: string): Promise<string> {
    const card = this.page.locator(`[data-testid="vuln-card-${vulnId}"]`);
    return (await card.locator('text=Live Attack Execution Log:').locator('..').textContent()) || '';
  }
}
