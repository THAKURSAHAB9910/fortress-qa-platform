import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { queryRaw, withTenantContext } from '../db/client.js';
import { authenticate } from '../middleware/auth.js';
import { resolveTenantContext } from '../middleware/tenantContext.js';
import { requireWriteAccess } from '../middleware/rbac.js';
import { Customer } from '../types/index.js';

const customerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  industry: z.string().min(2),
  account_balance: z.number().default(0),
  risk_score: z.number().min(0).max(100).default(20),
  status: z.string().default('ACTIVE'),
});

export async function customerRoutes(fastify: FastifyInstance) {
  fastify.addHook('preHandler', authenticate);
  fastify.addHook('preHandler', resolveTenantContext);

  // List customers
  fastify.get('/', async (request, reply) => {
    // Check if vulnerability simulation (CWE-200 Cross-Tenant Data Leakage) is enabled
    const vulnCheck = await queryRaw(
      `SELECT is_vulnerable FROM vulnerability_configs WHERE id = 'cross_tenant_leakage'`
    );
    const isVulnerable = vulnCheck.rows[0]?.is_vulnerable === true;

    if (isVulnerable) {
      // VULNERABLE DEMONSTRATION: Bypasses tenant RLS context and dumps all customers!
      const { rows } = await queryRaw<Customer>(
        `SELECT * FROM customers ORDER BY created_at DESC`
      );
      return reply.send({
        customers: rows,
        _security_warning: 'VULNERABILITY ACTIVE: Cross-tenant data leakage detected!',
      });
    }

    // SECURE (DEFAULT): Runs through PostgreSQL Row-Level Security
    const customers = await withTenantContext(request.tenantId || null, request.isSuperAdmin, async (session) => {
      const { rows } = await session.query<Customer>(
        `SELECT * FROM customers ORDER BY created_at DESC`
      );
      return rows;
    });

    return reply.send({ customers });
  });

  // Get single customer
  fastify.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    const customer = await withTenantContext(request.tenantId || null, request.isSuperAdmin, async (session) => {
      const { rows } = await session.query<Customer>(
        `SELECT * FROM customers WHERE id = $1`,
        [id]
      );
      return rows[0];
    });

    if (!customer) {
      return reply.status(404).send({
        error: 'Not Found',
        message: 'Customer not found or access denied by Row-Level Security.',
        code: 'CUSTOMER_NOT_FOUND',
      });
    }

    return reply.send({ customer });
  });

  // Create customer
  fastify.post('/', { preHandler: [requireWriteAccess] }, async (request, reply) => {
    const parseResult = customerSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: 'Bad Request',
        message: 'Validation failed for customer creation.',
        details: parseResult.error.errors,
      });
    }

    const { name, email, industry, account_balance, risk_score, status } = parseResult.data;
    const tenantId = request.tenantId;

    if (!tenantId) {
      return reply.status(400).send({ error: 'Tenant context required to create customer.' });
    }

    const newCustomer = await withTenantContext(tenantId, request.isSuperAdmin, async (session) => {
      const { rows } = await session.query<Customer>(
        `INSERT INTO customers (organization_id, name, email, industry, account_balance, risk_score, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [tenantId, name, email, industry, account_balance, risk_score, status]
      );
      return rows[0];
    });

    await queryRaw(
      `INSERT INTO audit_logs (organization_id, user_id, user_email, action, entity_type, entity_id, ip_address, details)
       VALUES ($1, $2, $3, 'CUSTOMER_CREATED', 'customer', $4, $5, $6)`,
      [tenantId, request.user!.id, request.user!.email, newCustomer.id, request.ip, JSON.stringify({ name, email })]
    );

    return reply.status(201).send({ message: 'Customer created successfully.', customer: newCustomer });
  });

  // Update customer
  fastify.put('/:id', { preHandler: [requireWriteAccess] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const { name, email, industry, account_balance, risk_score, status } = request.body as any;

    const updated = await withTenantContext(request.tenantId || null, request.isSuperAdmin, async (session) => {
      const { rows } = await session.query<Customer>(
        `UPDATE customers
         SET name = COALESCE($1, name),
             email = COALESCE($2, email),
             industry = COALESCE($3, industry),
             account_balance = COALESCE($4, account_balance),
             risk_score = COALESCE($5, risk_score),
             status = COALESCE($6, status),
             updated_at = NOW()
         WHERE id = $7
         RETURNING *`,
        [name, email, industry, account_balance, risk_score, status, id]
      );
      return rows[0];
    });

    if (!updated) {
      return reply.status(404).send({ error: 'Customer not found or unauthorized' });
    }

    return reply.send({ message: 'Customer updated successfully.', customer: updated });
  });

  // Delete customer
  fastify.delete('/:id', { preHandler: [requireWriteAccess] }, async (request, reply) => {
    const { id } = request.params as { id: string };

    const deleted = await withTenantContext(request.tenantId || null, request.isSuperAdmin, async (session) => {
      const { rows } = await session.query(
        `DELETE FROM customers WHERE id = $1 RETURNING id`,
        [id]
      );
      return rows[0];
    });

    if (!deleted) {
      return reply.status(404).send({ error: 'Customer not found or unauthorized' });
    }

    return reply.send({ message: 'Customer deleted successfully.' });
  });
}
