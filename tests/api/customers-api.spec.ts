import { test, expect } from '../fixtures/base.fixture';
import { TestDataFactory } from '../helpers/data.factory';

test.describe('Customers Module API & Boundary Test Suite', () => {
  test('Positive: Creates new customer and validates database persistence', async ({ apiHelper }) => {
    const payload = TestDataFactory.createCustomerPayload();
    const res = await apiHelper.post('/customers', payload, 'apexAdmin');

    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(body.customer.name).toBe(payload.name);
    expect(body.customer.email).toBe(payload.email);
    expect(parseFloat(body.customer.account_balance)).toBe(payload.account_balance);
  });

  test('Boundary: Fails validation when risk score exceeds 100', async ({ apiHelper }) => {
    const payload = TestDataFactory.createCustomerPayload({ risk_score: 150 });
    const res = await apiHelper.post('/customers', payload, 'apexAdmin');

    expect(res.status()).toBe(400);
    const body = await res.json();
    expect(body.error).toBe('Bad Request');
  });

  test('Boundary: Fails validation when name is too short', async ({ apiHelper }) => {
    const payload = TestDataFactory.createCustomerPayload({ name: 'A' });
    const res = await apiHelper.post('/customers', payload, 'apexAdmin');

    expect(res.status()).toBe(400);
  });

  test('Update: Modifies existing customer fields and verifies changes', async ({ apiHelper }) => {
    // 1. Create
    const createRes = await apiHelper.post('/customers', TestDataFactory.createCustomerPayload(), 'apexAdmin');
    const { customer } = await createRes.json();

    // 2. Update
    const updateRes = await apiHelper.put(`/customers/${customer.id}`, {
      name: 'Updated Company Name Inc',
      industry: 'Biotechnology',
    }, 'apexAdmin');

    expect(updateRes.status()).toBe(200);
    const updatedBody = await updateRes.json();
    expect(updatedBody.customer.name).toBe('Updated Company Name Inc');
    expect(updatedBody.customer.industry).toBe('Biotechnology');
  });

  test('Delete: Removes customer record from tenant database', async ({ apiHelper }) => {
    const createRes = await apiHelper.post('/customers', TestDataFactory.createCustomerPayload(), 'apexAdmin');
    const { customer } = await createRes.json();

    const deleteRes = await apiHelper.delete(`/customers/${customer.id}`, 'apexAdmin');
    expect(deleteRes.status()).toBe(200);

    // Verify subsequent GET returns 404
    const getRes = await apiHelper.get(`/customers/${customer.id}`, 'apexAdmin');
    expect(getRes.status()).toBe(404);
  });
});
