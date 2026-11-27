import { FastifyInstance, FastifyPluginOptions } from 'fastify';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import jwt from 'jsonwebtoken';
import { queryRaw } from '../db/client.js';
import { authenticate, generateAccessToken, generateRefreshToken, tokenBlacklist } from '../middleware/auth.js';
import { config } from '../config/index.js';
import { User, UserPayload } from '../types/index.js';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function authRoutes(fastify: FastifyInstance, _options: FastifyPluginOptions) {
  // Login
  fastify.post('/login', async (request, reply) => {
    const parseResult = loginSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: 'Bad Request',
        message: 'Invalid email or password format.',
        details: parseResult.error.errors,
      });
    }

    const { email, password } = parseResult.data;

    const { rows } = await queryRaw<User & { org_name: string }>(
      `SELECT u.*, o.name as org_name
       FROM users u
       LEFT JOIN organizations o ON u.organization_id = o.id
       WHERE u.email = $1 AND u.is_active = TRUE`,
      [email]
    );

    const user = rows[0];
    if (!user || !user.password_hash) {
      return reply.status(401).send({
        error: 'Unauthorized',
        message: 'Invalid credentials provided.',
        code: 'INVALID_CREDENTIALS',
      });
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      return reply.status(401).send({
        error: 'Unauthorized',
        message: 'Invalid credentials provided.',
        code: 'INVALID_CREDENTIALS',
      });
    }

    const userPayload: UserPayload = {
      id: user.id,
      email: user.email,
      organizationId: user.organization_id,
      role: user.role,
      fullName: user.full_name,
    };

    const accessToken = generateAccessToken(userPayload);
    const refreshToken = generateRefreshToken(userPayload);

    // Set secure HTTP-only cookies
    reply.setCookie('access_token', accessToken, {
      path: '/',
      httpOnly: true,
      secure: config.nodeEnv === 'production',
      sameSite: 'lax',
      maxAge: 15 * 60, // 15 mins
    });

    reply.setCookie('refresh_token', refreshToken, {
      path: '/api/auth/refresh',
      httpOnly: true,
      secure: config.nodeEnv === 'production',
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60, // 7 days
    });

    // Record audit log
    await queryRaw(
      `INSERT INTO audit_logs (organization_id, user_id, user_email, action, entity_type, entity_id, ip_address, details)
       VALUES ($1, $2, $3, 'USER_LOGIN', 'user', $4, $5, $6)`,
      [user.organization_id, user.id, user.email, user.id, request.ip, JSON.stringify({ role: user.role })]
    );

    return reply.status(200).send({
      message: 'Login successful.',
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        role: user.role,
        organizationId: user.organization_id,
        organizationName: user.org_name || (user.role === 'super_admin' ? 'Global Platform' : 'None'),
      },
    });
  });

  // Refresh Token
  fastify.post('/refresh', async (request, reply) => {
    let token = (request.body as any)?.refreshToken;
    if (!token && request.cookies?.refresh_token) {
      token = request.cookies.refresh_token;
    }

    if (!token) {
      return reply.status(401).send({
        error: 'Unauthorized',
        message: 'Refresh token missing.',
        code: 'REFRESH_TOKEN_MISSING',
      });
    }

    try {
      const decoded = jwt.verify(token, config.refreshSecret) as { id: string };
      const { rows } = await queryRaw<User & { org_name: string }>(
        `SELECT u.*, o.name as org_name
         FROM users u
         LEFT JOIN organizations o ON u.organization_id = o.id
         WHERE u.id = $1 AND u.is_active = TRUE`,
        [decoded.id]
      );

      const user = rows[0];
      if (!user) {
        return reply.status(401).send({
          error: 'Unauthorized',
          message: 'User session no longer valid.',
          code: 'USER_INACTIVE',
        });
      }

      const userPayload: UserPayload = {
        id: user.id,
        email: user.email,
        organizationId: user.organization_id,
        role: user.role,
        fullName: user.full_name,
      };

      const newAccessToken = generateAccessToken(userPayload);
      reply.setCookie('access_token', newAccessToken, {
        path: '/',
        httpOnly: true,
        secure: config.nodeEnv === 'production',
        sameSite: 'lax',
        maxAge: 15 * 60,
      });

      return reply.status(200).send({
        message: 'Token refreshed successfully.',
        accessToken: newAccessToken,
      });
    } catch (err) {
      return reply.status(401).send({
        error: 'Unauthorized',
        message: 'Invalid or expired refresh token.',
        code: 'REFRESH_TOKEN_INVALID',
      });
    }
  });

  // Logout
  fastify.post('/logout', { preHandler: [authenticate] }, async (request, reply) => {
    const authHeader = request.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      tokenBlacklist.add(authHeader.substring(7));
    }
    if (request.cookies?.access_token) {
      tokenBlacklist.add(request.cookies.access_token);
    }

    reply.clearCookie('access_token', { path: '/' });
    reply.clearCookie('refresh_token', { path: '/api/auth/refresh' });

    if (request.user) {
      await queryRaw(
        `INSERT INTO audit_logs (organization_id, user_id, user_email, action, entity_type, entity_id, ip_address, details)
         VALUES ($1, $2, $3, 'USER_LOGOUT', 'user', $4, $5, '{}')`,
        [request.user.organizationId, request.user.id, request.user.email, request.user.id, request.ip]
      );
    }

    return reply.status(200).send({ message: 'Logged out successfully.' });
  });

  // Current User Profile
  fastify.get('/me', { preHandler: [authenticate] }, async (request, reply) => {
    const { rows } = await queryRaw<User & { org_name: string; org_slug: string }>(
      `SELECT u.id, u.organization_id, u.email, u.full_name, u.role, u.is_active, u.created_at,
              o.name as org_name, o.slug as org_slug
       FROM users u
       LEFT JOIN organizations o ON u.organization_id = o.id
       WHERE u.id = $1`,
      [request.user!.id]
    );

    const user = rows[0];
    if (!user) {
      return reply.status(404).send({ error: 'User not found' });
    }

    return reply.status(200).send({
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      role: user.role,
      organizationId: user.organization_id,
      organizationName: user.org_name || (user.role === 'super_admin' ? 'Global Platform' : 'None'),
      organizationSlug: user.org_slug || null,
    });
  });
}
