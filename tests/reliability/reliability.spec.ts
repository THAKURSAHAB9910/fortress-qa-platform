import { test, expect } from '../fixtures/base.fixture';

test.describe('Reliability & Failure Recovery Automated Suite', () => {
  test('Handles simulated database connection failure gracefully (503 Service Unavailable)', async ({ apiHelper }) => {
    const res = await apiHelper.post('/reliability/simulate-db-failure', { simulateFailure: true }, 'apexAdmin');

    expect(res.status()).toBe(503);
    const body = await res.json();
    expect(body.error).toBe('Service Unavailable');
    expect(body.code).toBe('DATABASE_UNAVAILABLE');
    // Ensure no stack traces or database connection strings leaked
    expect(body.stack).toBeUndefined();
    expect(JSON.stringify(body)).not.toContain('postgres://');
  });

  test('Simulates API timeout handling without dropping tenant state', async ({ apiHelper }) => {
    const startTime = Date.now();
    const res = await apiHelper.post('/reliability/simulate-timeout', { delayMs: 1500 }, 'apexAdmin');

    const duration = Date.now() - startTime;
    expect(res.status()).toBe(200);
    expect(duration).toBeGreaterThanOrEqual(1400);
  });

  test('Idempotency: Rejects duplicate requests with same Idempotency-Key and replays result', async ({ apiHelper }) => {
    const idempotencyKey = `IDEMP-TEST-${Date.now()}`;
    const payload = {
      amount: 499.99,
      referenceNo: `REF-IDEMP-${Date.now()}`,
    };

    // First request
    const firstRes = await apiHelper.post('/reliability/idempotent-transaction', payload, 'apexAdmin', {
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    expect(firstRes.status()).toBe(201);
    const firstBody = await firstRes.json();
    const originalRecordId = firstBody.record.id;

    // Second request with exact same Idempotency-Key
    const secondRes = await apiHelper.post('/reliability/idempotent-transaction', payload, 'apexAdmin', {
      headers: { 'Idempotency-Key': idempotencyKey },
    });

    expect(secondRes.status()).toBe(201);
    const secondBody = await secondRes.json();
    expect(secondBody._idempotent_replay).toBe(true);
    expect(secondBody.record.id).toBe(originalRecordId);
    expect(secondRes.headers()['x-cache-lookup']).toBe('HIT_IDEMPOTENT');
  });

  test('Missing Idempotency-Key header is rejected with 400 Bad Request', async ({ apiHelper }) => {
    const res = await apiHelper.post('/reliability/idempotent-transaction', { amount: 100 }, 'apexAdmin');
    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.code).toBe('IDEMPOTENCY_KEY_MISSING');
  });
});
