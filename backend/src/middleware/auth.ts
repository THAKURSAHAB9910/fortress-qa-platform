import { FastifyReply, FastifyRequest } from 'fastify';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { UserPayload } from '../types/index.js';

// In-memory blacklist for revoked sessions / tokens
export const tokenBlacklist = new Set<string>();

export function generateAccessToken(payload: UserPayload): string {
  return jwt.sign({ ...payload, jti: crypto.randomUUID() }, config.jwtSecret, { expiresIn: config.jwtExpiresIn as any });
}

export function generateRefreshToken(payload: UserPayload): string {
  return jwt.sign({ id: payload.id }, config.refreshSecret, { expiresIn: config.refreshExpiresIn as any });
}

export async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  try {
    const authHeader = request.headers.authorization;
    let token: string | undefined;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else if (request.cookies?.access_token) {
      token = request.cookies.access_token;
    }

    if (!token) {
      return reply.status(401).send({
        error: 'Unauthorized',
        message: 'Authentication token missing or invalid format.',
        code: 'TOKEN_MISSING',
      });
    }

    if (tokenBlacklist.has(token)) {
      return reply.status(401).send({
        error: 'Unauthorized',
        message: 'Token has been revoked.',
        code: 'TOKEN_REVOKED',
      });
    }

    const decoded = jwt.verify(token, config.jwtSecret) as UserPayload;
    request.user = decoded;
    request.tenantId = decoded.organizationId || undefined;
    request.isSuperAdmin = decoded.role === 'super_admin';
  } catch (err: any) {
    if (err.name === 'TokenExpiredError') {
      return reply.status(401).send({
        error: 'Unauthorized',
        message: 'Token has expired. Please refresh token or login again.',
        code: 'TOKEN_EXPIRED',
      });
    }
    return reply.status(401).send({
      error: 'Unauthorized',
      message: 'Invalid signature or malformed authentication token.',
      code: 'TOKEN_INVALID',
    });
  }
}
