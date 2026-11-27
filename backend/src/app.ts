import fastify, { FastifyInstance } from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import { config } from './config/index.js';
import { authRoutes } from './routes/auth.js';
import { organizationRoutes } from './routes/organizations.js';
import { userRoutes } from './routes/users.js';
import { customerRoutes } from './routes/customers.js';
import { financialRoutes } from './routes/financial.js';
import { reportRoutes } from './routes/reports.js';
import { auditRoutes } from './routes/audit.js';
import { aiRoutes } from './routes/ai.js';
import { vulnerabilityRoutes } from './routes/vulnerabilities.js';
import { reliabilityRoutes } from './routes/reliability.js';

export async function buildApp(): Promise<FastifyInstance> {
  const app = fastify({
    logger: {
      level: config.nodeEnv === 'test' ? 'warn' : 'info',
    },
    trustProxy: true,
  });

  // CORS configuration
  await app.register(cors, {
    origin: [config.frontendUrl, 'http://localhost:3000', 'http://127.0.0.1:3000'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Tenant-Override', 'Idempotency-Key'],
  });

  // Cookie plugin
  await app.register(cookie, {
    secret: config.jwtSecret,
    hook: 'onRequest',
  });

  // Global Health Endpoint
  app.get('/health', async () => {
    return {
      status: 'UP',
      service: 'FORTRESS QA Backend Engine',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      author: 'Vishesh <vishesh@fortressqa.dev>',
    };
  });

  // Register API modules
  await app.register(authRoutes, { prefix: '/api/auth' });
  await app.register(organizationRoutes, { prefix: '/api/organizations' });
  await app.register(userRoutes, { prefix: '/api/users' });
  await app.register(customerRoutes, { prefix: '/api/customers' });
  await app.register(financialRoutes, { prefix: '/api/financial-records' });
  await app.register(reportRoutes, { prefix: '/api/reports' });
  await app.register(auditRoutes, { prefix: '/api/audit-logs' });
  await app.register(aiRoutes, { prefix: '/api/ai' });
  await app.register(vulnerabilityRoutes, { prefix: '/api/vulnerabilities' });
  await app.register(reliabilityRoutes, { prefix: '/api/reliability' });

  // Custom Error Handler to prevent stack trace leaks
  app.setErrorHandler((error, _request, reply) => {
    app.log.error(error);
    const statusCode = error.statusCode || 500;
    reply.status(statusCode).send({
      error: error.name || 'Internal Server Error',
      message: statusCode === 500 ? 'An unexpected server error occurred.' : error.message,
      statusCode,
    });
  });

  return app;
}
