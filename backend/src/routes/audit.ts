import { FastifyInstance } from 'fastify';
import { withTenantContext } from '../db/client.js';
import { authenticate } from '../middleware/auth.js';
import { resolveTenantContext } from '../middleware/tenantContext.js';
import { AuditLog } from '../types/index.js';

export async function auditRoutes(fastify: FastifyInstance) {
  fastify.addHook('preHandler', authenticate);
  fastify.addHook('preHandler', resolveTenantContext);

  // List audit logs for current tenant
  fastify.get('/', async (request, reply) => {
    const logs = await withTenantContext(request.tenantId || null, request.isSuperAdmin, async (session) => {
      const { rows } = await session.query<AuditLog>(
        `SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 100`
      );
      return rows;
    });

    return reply.send({ auditLogs: logs });
  });
}
