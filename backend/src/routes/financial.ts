import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { queryRaw, withTenantContext } from '../db/client.js';
import { authenticate } from '../middleware/auth.js';
import { resolveTenantContext } from '../middleware/tenantContext.js';
import { requireWriteAccess } from '../middleware/rbac.js';
import { FinancialRecord } from '../types/index.js';

const financialRecordSchema = z.object({
  customerId: z.string().uuid().optional().nullable(),
  referenceNo: z.string().min(3),
  type: z.enum(['INVOICE', 'PAYMENT', 'CREDIT_MEMO', 'DISBURSEMENT']),
  amount: z.number().positive(),
  currency: z.string().default('USD'),
  status: z.enum(['PENDING', 'COMPLETED', 'FAILED', 'DISPUTED']).default('PENDING'),
  description: z.string().optional(),
});

export async function financialRoutes(fastify: FastifyInstance) {
  fastify.addHook('preHandler', authenticate);
  fastify.addHook('preHandler', resolveTenantContext);

  // List financial records with RLS
  fastify.get('/', async (request, reply) => {
    const records = await withTenantContext(request.tenantId || null, request.isSuperAdmin, async (session) => {
      const { rows } = await session.query<FinancialRecord>(
        `SELECT f.*, c.name as customer_name
         FROM financial_records f
         LEFT JOIN customers c ON f.customer_id = c.id
         ORDER BY f.transaction_date DESC`
      );
      return rows;
    });

    return reply.send({ records });
  });

  // Get single record - Demonstrates CWE-639 IDOR
  fastify.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    // Check if IDOR vulnerability toggle is active
    const vulnCheck = await queryRaw(
      `SELECT is_vulnerable FROM vulnerability_configs WHERE id = 'idor_financial_records'`
    );
    const isVulnerable = vulnCheck.rows[0]?.is_vulnerable === true;

    if (isVulnerable) {
      // VULNERABLE IMPLEMENTATION:
      // Direct raw query by ID without tenant verification or RLS context!
      const { rows } = await queryRaw<FinancialRecord>(
        `SELECT f.*, c.name as customer_name, o.name as org_name
         FROM financial_records f
         LEFT JOIN customers c ON f.customer_id = c.id
         LEFT JOIN organizations o ON f.organization_id = o.id
         WHERE f.id = $1`,
        [id]
      );

      if (rows.length === 0) {
        return reply.status(404).send({ error: 'Record not found' });
      }

      return reply.send({
        record: rows[0],
        _security_warning: 'VULNERABILITY ACTIVE: CWE-639 IDOR allowed unauthorized record access!',
      });
    }

    // SECURE (DEFAULT): Enforces PostgreSQL Row-Level Security
    const record = await withTenantContext(request.tenantId || null, request.isSuperAdmin, async (session) => {
      const { rows } = await session.query<FinancialRecord>(
        `SELECT f.*, c.name as customer_name
         FROM financial_records f
         LEFT JOIN customers c ON f.customer_id = c.id
         WHERE f.id = $1`,
        [id]
      );
      return rows[0];
    });

    if (!record) {
      return reply.status(404).send({
        error: 'Not Found',
        message: 'Financial record not found or access restricted by tenant RLS policy.',
        code: 'RECORD_NOT_FOUND',
      });
    }

    return reply.send({ record });
  });

  // Create financial record
  fastify.post('/', { preHandler: [requireWriteAccess] }, async (request, reply) => {
    const parseResult = financialRecordSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: 'Bad Request',
        message: 'Invalid financial record payload.',
        details: parseResult.error.errors,
      });
    }

    const { customerId, referenceNo, type, amount, currency, status, description } = parseResult.data;
    const tenantId = request.tenantId;

    if (!tenantId) {
      return reply.status(400).send({ error: 'Tenant context required.' });
    }

    // If customerId is provided, verify it belongs to this tenant
    if (customerId) {
      const customerCheck = await withTenantContext(tenantId, request.isSuperAdmin, async (session) => {
        const { rows } = await session.query(`SELECT id FROM customers WHERE id = $1`, [customerId]);
        return rows.length > 0;
      });

      if (!customerCheck) {
        return reply.status(400).send({
          error: 'Bad Request',
          message: 'The specified customer does not belong to your organization.',
          code: 'CUSTOMER_TENANT_MISMATCH',
        });
      }
    }

    const newRecord = await withTenantContext(tenantId, request.isSuperAdmin, async (session) => {
      const { rows } = await session.query<FinancialRecord>(
        `INSERT INTO financial_records (organization_id, customer_id, reference_no, type, amount, currency, status, description)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [tenantId, customerId || null, referenceNo, type, amount, currency, status, description || null]
      );
      return rows[0];
    });

    await queryRaw(
      `INSERT INTO audit_logs (organization_id, user_id, user_email, action, entity_type, entity_id, ip_address, details)
       VALUES ($1, $2, $3, 'TRANSACTION_CREATED', 'financial_record', $4, $5, $6)`,
      [tenantId, request.user!.id, request.user!.email, newRecord.id, request.ip, JSON.stringify({ referenceNo, amount, type })]
    );

    return reply.status(201).send({ message: 'Financial record created successfully.', record: newRecord });
  });

  // Export Financial Records as CSV (with RLS isolation)
  fastify.get('/export/csv', async (request, reply) => {
    const records = await withTenantContext(request.tenantId || null, request.isSuperAdmin, async (session) => {
      const { rows } = await session.query<FinancialRecord>(
        `SELECT f.reference_no, f.type, f.amount, f.currency, f.status, f.transaction_date, f.description
         FROM financial_records f
         ORDER BY f.transaction_date DESC`
      );
      return rows;
    });

    let csv = 'Reference No,Type,Amount,Currency,Status,Transaction Date,Description\n';
    for (const r of records) {
      csv += `"${r.reference_no}","${r.type}","${r.amount}","${r.currency}","${r.status}","${r.transaction_date}","${(r.description || '').replace(/"/g, '""')}"\n`;
    }

    reply.header('Content-Type', 'text/csv');
    reply.header('Content-Disposition', `attachment; filename="financial-export-${request.tenantId || 'all'}.csv"`);
    return reply.send(csv);
  });
}
