import { test, expect } from '../fixtures/base.fixture';
import { TEST_USERS } from '../fixtures/test-users';

test.describe('Authentication & Session Management API Suite', () => {
  test('Successful login returns access token, refresh token, and user session payload', async ({ apiHelper }) => {
    const res = await apiHelper.post('/auth/login', {
      email: TEST_USERS.apexAdmin.email,
      password: TEST_USERS.apexAdmin.password,
    });

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.accessToken).toBeDefined();
    expect(body.refreshToken).toBeDefined();
    expect(body.user.email).toBe(TEST_USERS.apexAdmin.email);
    expect(body.user.role).toBe('org_admin');
    expect(body.user.organizationName).toBe('Apex Capital Management');
  });

  test('Invalid credentials returns 401 Unauthorized', async ({ apiHelper }) => {
    const res = await apiHelper.post('/auth/login', {
      email: TEST_USERS.apexAdmin.email,
      password: 'WrongPassword999!',
    });

    expect(res.status()).toBe(401);
    const body = await res.json();
    expect(body.code).toBe('INVALID_CREDENTIALS');
  });

  test('Malformed email or empty password triggers 400 Bad Request schema validation', async ({ apiHelper }) => {
    const res = await apiHelper.post('/auth/login', {
      email: 'not-an-email',
      password: '',
    });

    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.error).toBe('Bad Request');
  });

  test('Protected endpoint rejects request without Bearer token', async ({ apiHelper }) => {
    const res = await apiHelper.get('/customers');
    expect(res.status()).toBe(401);
    const body = await res.json();
    expect(body.code).toBe('TOKEN_MISSING');
  });

  test('Protected endpoint rejects forged / invalid signature JWT', async ({ apiHelper }) => {
    const res = await apiHelper.get('/customers', undefined, {
      headers: { Authorization: 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.invalid.signature' },
    });
    expect(res.status()).toBe(401);
    const body = await res.json();
    expect(body.code).toBe('TOKEN_INVALID');
  });

  test('Token refresh endpoint issues new access token', async ({ apiHelper }) => {
    const loginRes = await apiHelper.post('/auth/login', {
      email: TEST_USERS.apexUser.email,
      password: TEST_USERS.apexUser.password,
    });
    const loginData = await loginRes.json();

    // Wait 1 second to ensure new JWT timestamp (iat)
    await new Promise((resolve) => setTimeout(resolve, 1000));

    const refreshRes = await apiHelper.post('/auth/refresh', {
      refreshToken: loginData.refreshToken,
    });

    expect(refreshRes.status()).toBe(200);
    const refreshData = await refreshRes.json();
    expect(refreshData.accessToken).toBeDefined();
    expect(refreshData.accessToken).not.toBe(loginData.accessToken);
  });

  test('Logout blacklists token and revokes subsequent requests', async ({ apiHelper }) => {
    const loginRes = await apiHelper.post('/auth/login', {
      email: TEST_USERS.apexAdmin.email,
      password: TEST_USERS.apexAdmin.password,
    });
    const { accessToken } = await loginRes.json();

    // Verify token works initially
    const preRes = await apiHelper.get('/auth/me', undefined, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(preRes.status()).toBe(200);

    // Perform logout
    const logoutRes = await apiHelper.post('/auth/logout', {}, undefined, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(logoutRes.status()).toBe(200);

    // Subsequent request with the same token must be rejected
    const postRes = await apiHelper.get('/auth/me', undefined, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    expect(postRes.status()).toBe(401);
    const body = await postRes.json();
    expect(body.code).toBe('TOKEN_REVOKED');

    // Clear token cache for subsequent test suites
    apiHelper.clearTokens();
  });
});
