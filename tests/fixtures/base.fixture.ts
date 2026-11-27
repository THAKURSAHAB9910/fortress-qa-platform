import { test as baseTest, expect } from '@playwright/test';
import { LoginPage } from '../pages/login.page';
import { DashboardPage } from '../pages/dashboard.page';
import { CustomersPage } from '../pages/customers.page';
import { SecurityLabPage } from '../pages/security-lab.page';
import { ApiHelper } from '../helpers/api.helper';
import { TEST_USERS } from './test-users';

type FortressFixtures = {
  loginPage: LoginPage;
  dashboardPage: DashboardPage;
  customersPage: CustomersPage;
  securityLabPage: SecurityLabPage;
  apiHelper: ApiHelper;
  authenticatedAs: (userKey: keyof typeof TEST_USERS) => Promise<void>;
};

export const test = baseTest.extend<FortressFixtures>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  dashboardPage: async ({ page }, use) => {
    await use(new DashboardPage(page));
  },
  customersPage: async ({ page }, use) => {
    await use(new CustomersPage(page));
  },
  securityLabPage: async ({ page }, use) => {
    await use(new SecurityLabPage(page));
  },
  apiHelper: async ({}, use) => {
    await use(new ApiHelper());
  },
  authenticatedAs: async ({ page, apiHelper }, use) => {
    const fn = async (userKey: keyof typeof TEST_USERS) => {
      const user = TEST_USERS[userKey];
      const token = await apiHelper.getToken(userKey);

      await page.goto('/login');
      await page.evaluate(
        ({ token, user }) => {
          localStorage.setItem('fortress_token', token);
          localStorage.setItem('fortress_user', JSON.stringify({
            id: user.organizationId ? 'user-id' : 'super-id',
            email: user.email,
            fullName: user.name,
            role: user.role,
            organizationId: user.organizationId,
            organizationName: (user as any).organizationName || 'Global Platform',
          }));
        },
        { token, user }
      );
    };
    await use(fn);
  },
});

export { expect };
