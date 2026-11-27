import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { queryRaw, withTenantContext } from '../db/client.js';
import { authenticate } from '../middleware/auth.js';
import { resolveTenantContext } from '../middleware/tenantContext.js';
import { requireWriteAccess } from '../middleware/rbac.js';
import { Report } from '../types/index.js';

const reportGenerateSchema = z.object({
  title: z.string().min(3),
  type: z.enum(['QUARTERLY_SUMMARY', 'BALANCE_SHEET', 'AUDIT_TRAIL', 'REVENUE_ANALYSIS']),
  period: z.string().min(2),
});

export async function reportRoutes(fastify: FastifyInstance) {
  fastify.addHook('preHandler', authenticate);
  fastify.addHook('preHandler', resolveTenantContext);

  // List reports with RLS
  fastify.get('/', async (request, reply) => {
    const reports = await withTenantContext(request.tenantId || null, request.isSuperAdmin, async (session) => {
      const { rows } = await session.query<Report>(
        `SELECT * FROM reports ORDER BY created_at DESC`
      );
      return rows;
    });

    return reply.send({ reports });
  });

  // Generate Report
  fastify.post('/generate', { preHandler: [requireWriteAccess] }, async (request, reply) => {
    const parseResult = reportGenerateSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: 'Bad Request',
        message: 'Invalid report parameters.',
        details: parseResult.error.errors,
      });
    }

    const { title, type, period } = parseResult.data;
    const tenantId = request.tenantId;

    if (!tenantId) {
      return reply.status(400).send({ error: 'Tenant context required.' });
    }

    // Compute live summary statistics for this tenant
    const stats = await withTenantContext(tenantId, request.isSuperAdmin, async (session) => {
      const fin = await session.query(
        `SELECT COUNT(*) as count, COALESCE(SUM(amount), 0) as total FROM financial_records`
      );
      const cust = await session.query(
        `SELECT COUNT(*) as count, COALESCE(SUM(account_balance), 0) as total_balance FROM customers`
      );
      return {
        financialRecordsCount: parseInt(fin.rows[0].count, 10),
        totalTransactionVolume: parseFloat(fin.rows[0].total),
        activeCustomerCount: parseInt(cust.rows[0].count, 10),
        totalCustomerAssets: parseFloat(cust.rows[0].total_balance),
      };
    });

    const fileName = `report_${Date.now()}_${type.toLowerCase()}.json`;
    const filePath = `/exports/${fileName}`;

    const newReport = await withTenantContext(tenantId, request.isSuperAdmin, async (session) => {
      const { rows } = await session.query<Report>(
        `INSERT INTO reports (organization_id, title, type, period, file_path, generated_by, status, summary_data)
         VALUES ($1, $2, $3, $4, $5, $6, 'READY', $7)
         RETURNING *`,
        [tenantId, title, type, period, filePath, request.user!.id, JSON.stringify(stats)]
      );
      return rows[0];
    });

    await queryRaw(
      `INSERT INTO audit_logs (organization_id, user_id, user_email, action, entity_type, entity_id, ip_address, details)
       VALUES ($1, $2, $3, 'REPORT_GENERATED', 'report', $4, $5, $6)`,
      [tenantId, request.user!.id, request.user!.email, newReport.id, request.ip, JSON.stringify({ title, type, period })]
    );

    return reply.status(201).send({ message: 'Report generated successfully.', report: newReport });
  });

  // Download Report - Demonstrates CWE-862 Insecure Direct Report Download
  fastify.get('/:id/download', async (request, reply) => {
    const { id } = request.params as { id: string };

    const vulnCheck = await queryRaw(
      `SELECT is_vulnerable FROM vulnerability_configs WHERE id = 'insecure_report_download'`
    );
    const isVulnerable = vulnCheck.rows[0]?.is_vulnerable === true;

    if (isVulnerable) {
      // VULNERABLE DEMONSTRATION: Skips tenant verification!
      const { rows } = await queryRaw<Report>(
        `SELECT * FROM reports WHERE id = $1`,
        [id]
      );

      if (rows.length === 0) {
        return reply.status(404).send({ error: 'Report not found' });
      }

      return reply.send({
        reportContent: {
          id: rows[0].id,
          title: rows[0].title,
          period: rows[0].period,
          organizationId: rows[0].organization_id,
          summary: rows[0].summary_data,
        },
        _security_warning: 'VULNERABILITY ACTIVE: CWE-862 Missing Authorization on Report Download!',
      });
    }

    // SECURE (DEFAULT): Enforces RLS and tenant ownership
    const report = await withTenantContext(request.tenantId || null, request.isSuperAdmin, async (session) => {
      const { rows } = await session.query<Report>(
        `SELECT * FROM reports WHERE id = $1`,
        [id]
      );
      return rows[0];
    });

    if (!report) {
      return reply.status(404).send({
        error: 'Not Found',
        message: 'Report not found or access restricted to authorized organization members.',
        code: 'REPORT_NOT_FOUND',
      });
    }

    return reply.send({
      reportContent: {
        id: report.id,
        title: report.title,
        period: report.period,
        organizationId: report.organization_id,
        summary: report.summary_data,
        generatedAt: report.created_at,
      },
    });
  });
}
