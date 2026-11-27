import { FastifyInstance } from 'fastify';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { queryRaw } from '../db/client.js';
import { authenticate } from '../middleware/auth.js';
import { resolveTenantContext } from '../middleware/tenantContext.js';
import { requireRole } from '../middleware/rbac.js';
import { User } from '../types/index.js';

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(2),
  role: z.enum(['org_admin', 'standard_user', 'read_only_user']),
  organizationId: z.string().uuid().optional(),
});

export async function userRoutes(fastify: FastifyInstance) {
  fastify.addHook('preHandler', authenticate);
  fastify.addHook('preHandler', resolveTenantContext);

  // List users
  fastify.get('/', async (request, reply) => {
    if (request.isSuperAdmin && !request.tenantId) {
      const { rows } = await queryRaw<User>(
        `SELECT u.id, u.organization_id, u.email, u.full_name, u.role, u.is_active, u.created_at, o.name as organization_name
         FROM users u
         LEFT JOIN organizations o ON u.organization_id = o.id
         ORDER BY u.created_at DESC`
      );
      return reply.send({ users: rows });
    }

    const tenantId = request.tenantId;
    if (!tenantId) {
      return reply.status(403).send({ error: 'Tenant context required' });
    }

    const { rows } = await queryRaw<User>(
      `SELECT u.id, u.organization_id, u.email, u.full_name, u.role, u.is_active, u.created_at, o.name as organization_name
       FROM users u
       LEFT JOIN organizations o ON u.organization_id = o.id
       WHERE u.organization_id = $1
       ORDER BY u.created_at DESC`,
      [tenantId]
    );

    return reply.send({ users: rows });
  });

  // Create user
  fastify.post('/', {
    preHandler: [requireRole('super_admin', 'org_admin')]
  }, async (request, reply) => {
    const parseResult = createUserSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: 'Bad Request',
        message: 'Invalid user payload.',
        details: parseResult.error.errors,
      });
    }

    const { email, password, fullName, role, organizationId } = parseResult.data;

    const targetOrgId = request.isSuperAdmin ? (organizationId || request.tenantId) : request.tenantId;
    if (!targetOrgId) {
      return reply.status(400).send({ error: 'Organization ID is required' });
    }

    const existing = await queryRaw('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length > 0) {
      return reply.status(409).send({ error: 'Conflict', message: 'User with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const { rows } = await queryRaw<User>(
      `INSERT INTO users (organization_id, email, password_hash, full_name, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, organization_id, email, full_name, role, is_active, created_at`,
      [targetOrgId, email, passwordHash, fullName, role]
    );

    await queryRaw(
      `INSERT INTO audit_logs (organization_id, user_id, user_email, action, entity_type, entity_id, ip_address, details)
       VALUES ($1, $2, $3, 'USER_CREATED', 'user', $4, $5, $6)`,
      [targetOrgId, request.user!.id, request.user!.email, rows[0].id, request.ip, JSON.stringify({ role, email })]
    );

    return reply.status(201).send({ message: 'User created successfully', user: rows[0] });
  });

  // Update role - Demonstrates CWE-285 Broken Access Control & CWE-269 Privilege Escalation
  fastify.patch('/:id/role', async (request, reply) => {
    const { id } = request.params as { id: string };
    const { role } = request.body as { role: string };

    // Check if vulnerability simulation is enabled
    const vulnCheck = await queryRaw(
      `SELECT is_vulnerable FROM vulnerability_configs WHERE id = 'broken_access_control_users'`
    );
    const isVulnerable = vulnCheck.rows[0]?.is_vulnerable === true;

    if (!isVulnerable) {
      // SECURE (DEFAULT): Verify caller has org_admin or super_admin
      if (request.user!.role !== 'super_admin' && request.user!.role !== 'org_admin') {
        return reply.status(403).send({
          error: 'Forbidden',
          message: 'Insufficient permissions. Only organization admins can modify roles.',
          code: 'INSUFFICIENT_ROLE_PERMISSIONS',
        });
      }

      // Check Privilege Escalation prevention: non-super_admin cannot promote to super_admin
      if (role === 'super_admin' && request.user!.role !== 'super_admin') {
        return reply.status(403).send({
          error: 'Forbidden',
          message: 'Privilege escalation blocked. Cannot assign super_admin role.',
          code: 'PRIVILEGE_ESCALATION_BLOCKED',
        });
      }
    }

    // Verify user exists
    const userResult = await queryRaw<User>(`SELECT * FROM users WHERE id = $1`, [id]);
    if (userResult.rows.length === 0) {
      return reply.status(404).send({ error: 'User not found' });
    }

    const targetUser = userResult.rows[0];

    // Ensure tenant boundary: cannot modify user of another tenant unless super_admin
    if (!request.isSuperAdmin && targetUser.organization_id !== request.tenantId) {
      return reply.status(403).send({
        error: 'Forbidden',
        message: 'Cannot modify users belonging to another organization.',
        code: 'CROSS_TENANT_USER_MODIFICATION',
      });
    }

    const { rows } = await queryRaw<User>(
      `UPDATE users SET role = $1, updated_at = NOW() WHERE id = $2 RETURNING id, email, full_name, role`,
      [role, id]
    );

    await queryRaw(
      `INSERT INTO audit_logs (organization_id, user_id, user_email, action, entity_type, entity_id, ip_address, details)
       VALUES ($1, $2, $3, 'ROLE_UPDATED', 'user', $4, $5, $6)`,
      [targetUser.organization_id, request.user!.id, request.user!.email, id, request.ip, JSON.stringify({ oldRole: targetUser.role, newRole: role, isVulnerable })]
    );

    return reply.send({ message: 'User role updated successfully', user: rows[0] });
  });

  // Delete user
  fastify.delete('/:id', {
    preHandler: [requireRole('super_admin', 'org_admin')]
  }, async (request, reply) => {
    const { id } = request.params as { id: string };

    const target = await queryRaw<User>(`SELECT * FROM users WHERE id = $1`, [id]);
    if (target.rows.length === 0) {
      return reply.status(404).send({ error: 'User not found' });
    }

    if (!request.isSuperAdmin && target.rows[0].organization_id !== request.tenantId) {
      return reply.status(403).send({ error: 'Cannot delete user from another organization' });
    }

    await queryRaw(`DELETE FROM users WHERE id = $1`, [id]);
    return reply.send({ message: 'User deleted successfully' });
  });
}
