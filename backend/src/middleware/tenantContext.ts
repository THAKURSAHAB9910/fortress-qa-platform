import { FastifyReply, FastifyRequest } from 'fastify';

export async function resolveTenantContext(request: FastifyRequest, reply: FastifyReply) {
  if (!request.user) {
    return;
  }

  // Super admin can inspect any organization via header override
  if (request.user.role === 'super_admin') {
    const override = request.headers['x-tenant-override'] as string | undefined;
    request.tenantId = override || request.user.organizationId || undefined;
    request.isSuperAdmin = !override; // if overriding to tenant, behave as tenant scope
    return;
  }

  // Regular tenant users are strictly bound to their organizationId
  const requestedTenantOverride = request.headers['x-tenant-override'];
  if (requestedTenantOverride && requestedTenantOverride !== request.user.organizationId) {
    return reply.status(403).send({
      error: 'Forbidden',
      message: 'Cross-tenant override attempt detected and rejected.',
      code: 'TENANT_OVERRIDE_FORBIDDEN',
    });
  }

  request.tenantId = request.user.organizationId || undefined;
  request.isSuperAdmin = false;
}
