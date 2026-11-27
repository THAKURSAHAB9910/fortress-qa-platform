import { FastifyReply, FastifyRequest } from 'fastify';
import { Role } from '../types/index.js';

export function requireRole(...allowedRoles: Role[]) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.user) {
      return reply.status(401).send({
        error: 'Unauthorized',
        message: 'Authentication required before checking permissions.',
        code: 'UNAUTHENTICATED',
      });
    }

    if (request.user.role === 'super_admin') {
      return; // Super admin possesses overarching platform privileges
    }

    if (!allowedRoles.includes(request.user.role)) {
      return reply.status(403).send({
        error: 'Forbidden',
        message: `Access denied. Role '${request.user.role}' lacks necessary permissions for this resource.`,
        code: 'INSUFFICIENT_PERMISSIONS',
        requiredRoles: allowedRoles,
      });
    }
  };
}

export async function requireWriteAccess(request: FastifyRequest, reply: FastifyReply) {
  if (!request.user) {
    return reply.status(401).send({ error: 'Unauthorized', code: 'UNAUTHENTICATED' });
  }

  if (request.user.role === 'read_only_user') {
    return reply.status(403).send({
      error: 'Forbidden',
      message: 'Read-only users are strictly forbidden from creating, updating, or deleting data.',
      code: 'WRITE_PERMISSION_DENIED',
    });
  }
}
