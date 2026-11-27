import { test, expect } from '../fixtures/base.fixture';
import { TestDataFactory } from '../helpers/data.factory';

test.describe('Financial Ledgers API & Export Suite', () => {
  test('Retrieves tenant financial ledger records', async ({ apiHelper }) => {
    const res = await apiHelper.get('/financial-records', 'apexAdmin');
    expect(res.status()).toBe(200);

    const body = await res.json();
    expect(body.records).toBeDefined();
    expect(body.records.length).toBeGreaterThan(0);
  });

  test('Posts new transaction record to tenant ledger', async ({ apiHelper }) => {
    const payload = TestDataFactory.createFinancialPayload();
    const res = await apiHelper.post('/financial-records', payload, 'apexAdmin');

    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(body.record.reference_no).toBe(payload.referenceNo);
    expect(parseFloat(body.record.amount)).toBe(payload.amount);
    expect(body.record.type).toBe('INVOICE');
  });

  test('Rejects linking financial record to a customer belonging to another tenant', async ({ apiHelper }) => {
    // Org B Customer ID:
    const beaconCustomerId = 'c0000000-0000-0000-0000-000000000003';
    const payload = TestDataFactory.createFinancialPayload({ customerId: beaconCustomerId });

    // Org A attempts to create transaction linked to Org B customer
    const res = await apiHelper.post('/financial-records', payload, 'apexAdmin');

    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.code).toBe('CUSTOMER_TENANT_MISMATCH');
  });

  test('Generates and verifies CSV export headers and data format', async ({ apiHelper }) => {
    const res = await apiHelper.get('/financial-records/export/csv', 'apexAdmin');
    expect(res.status()).toBe(200);

    const text = await res.text();
    expect(text).toContain('Reference No,Type,Amount,Currency,Status,Transaction Date,Description');
    expect(text.split('\n').length).toBeGreaterThan(1);
  });
});
