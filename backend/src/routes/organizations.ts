import { FastifyInstance } from 'fastify';
import { queryRaw } from '../db/client.js';
import { authenticate } from '../middleware/auth.js';
import { resolveTenantContext } from '../middleware/tenantContext.js';
import { requireRole } from '../middleware/rbac.js';
import { Organization } from '../types/index.js';

export async function organizationRoutes(fastify: FastifyInstance) {
  fastify.addHook('preHandler', authenticate);
  fastify.addHook('preHandler', resolveTenantContext);

  // List organizations
  fastify.get('/', async (request, reply) => {
    if (request.isSuperAdmin) {
      const { rows } = await queryRaw<Organization>(
        `SELECT * FROM organizations ORDER BY name ASC`
      );
      return reply.send({ organizations: rows });
    }

    if (!request.tenantId) {
      return reply.status(403).send({ error: 'User is not associated with an organization' });
    }

    const { rows } = await queryRaw<Organization>(
      `SELECT * FROM organizations WHERE id = $1`,
      [request.tenantId]
    );
    return reply.send({ organizations: rows });
  });

  // Get single organization
  fastify.get('/:id', async (request, reply) => {
    const { id } = request.params as { id: string };

    if (!request.isSuperAdmin && request.tenantId !== id) {
      return reply.status(403).send({
        error: 'Forbidden',
        message: 'Cannot view details of another organization.',
        code: 'CROSS_TENANT_ORGANIZATION_FORBIDDEN',
      });
    }

    const { rows } = await queryRaw<Organization>(
      `SELECT * FROM organizations WHERE id = $1`,
      [id]
    );

    if (rows.length === 0) {
      return reply.status(404).send({ error: 'Organization not found' });
    }

    return reply.send({ organization: rows[0] });
  });

  // Update organization
  fastify.patch('/:id', {
    preHandler: [requireRole('super_admin', 'org_admin')]
  }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const { name, subscription_tier, status } = request.body as any;

    if (!request.isSuperAdmin && request.tenantId !== id) {
      return reply.status(403).send({
        error: 'Forbidden',
        message: 'Cannot modify another organization.',
        code: 'CROSS_TENANT_UPDATE_FORBIDDEN',
      });
    }

    const { rows } = await queryRaw<Organization>(
      `UPDATE organizations
       SET name = COALESCE($1, name),
           subscription_tier = COALESCE($2, subscription_tier),
           status = COALESCE($3, status),
           updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [name, subscription_tier, status, id]
    );

    if (rows.length === 0) {
      return reply.status(404).send({ error: 'Organization not found' });
    }

    return reply.send({ message: 'Organization updated successfully', organization: rows[0] });
  });
}
