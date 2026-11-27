import { describe, it, expect, beforeAll } from 'vitest';
import { seedDatabase, SEED_IDS } from '../../src/db/seed.js';
import { withTenantContext } from '../../src/db/client.js';

describe('PostgreSQL Row-Level Security (RLS) Isolation Engine', () => {
  beforeAll(async () => {
    await seedDatabase();
  });

  it('enforces isolation: Org A can only see Org A customers', async () => {
    const customers = await withTenantContext(SEED_IDS.orgA, false, async (session) => {
      const { rows } = await session.query('SELECT * FROM customers');
      return rows;
    });

    expect(customers.length).toBeGreaterThan(0);
    // Every single returned customer MUST belong to Org A
    for (const c of customers) {
      expect(c.organization_id).toBe(SEED_IDS.orgA);
    }
  });

  it('enforces isolation: Org B can only see Org B customers', async () => {
    const customers = await withTenantContext(SEED_IDS.orgB, false, async (session) => {
      const { rows } = await session.query('SELECT * FROM customers');
      return rows;
    });

    expect(customers.length).toBeGreaterThan(0);
    for (const c of customers) {
      expect(c.organization_id).toBe(SEED_IDS.orgB);
    }
  });

  it('blocks IDOR at database level: Org A cannot read Org B financial record by ID', async () => {
    const record = await withTenantContext(SEED_IDS.orgA, false, async (session) => {
      // Query Org B's financial record directly by primary key
      const { rows } = await session.query(
        'SELECT * FROM financial_records WHERE id = $1',
        [SEED_IDS.financialBeacon1]
      );
      return rows[0];
    });

    // PostgreSQL RLS must return undefined/null (0 rows returned)
    expect(record).toBeUndefined();
  });

  it('blocks cross-tenant insert: Org A context cannot insert record tagged with Org B', async () => {
    await expect(
      withTenantContext(SEED_IDS.orgA, false, async (session) => {
        await session.query(
          `INSERT INTO customers (organization_id, name, email, industry, account_balance)
           VALUES ($1, 'Malicious Tenant Inject', 'hack@inject.com', 'Tech', 1000)`,
          [SEED_IDS.orgB] // Attempting to insert under Org B while Org A context is active
        );
      })
    ).rejects.toThrow();
  });

  it('allows Super Admin to view cross-organization records', async () => {
    const allCustomers = await withTenantContext(null, true, async (session) => {
      const { rows } = await session.query('SELECT * FROM customers');
      return rows;
    });

    const orgIds = new Set(allCustomers.map((c: any) => c.organization_id));
    expect(orgIds.has(SEED_IDS.orgA)).toBe(true);
    expect(orgIds.has(SEED_IDS.orgB)).toBe(true);
  });
});
