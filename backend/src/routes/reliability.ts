import { FastifyInstance } from 'fastify';
import { authenticate } from '../middleware/auth.js';
import { resolveTenantContext } from '../middleware/tenantContext.js';
import { withTenantContext } from '../db/client.js';

const processedIdempotencyKeys = new Map<string, { status: number; body: any; timestamp: number }>();

export async function reliabilityRoutes(fastify: FastifyInstance) {
  fastify.addHook('preHandler', authenticate);
  fastify.addHook('preHandler', resolveTenantContext);

  // 1. Database Connection Failure Simulation
  fastify.post('/simulate-db-failure', async (request, reply) => {
    const { simulateFailure } = request.body as { simulateFailure?: boolean };

    if (simulateFailure) {
      // Graceful error response, no data corruption or stack trace disclosure
      return reply.status(503).send({
        error: 'Service Unavailable',
        message: 'Simulated temporary database connection failure. Circuit breaker engaged.',
        code: 'DATABASE_UNAVAILABLE',
        retryAfterSeconds: 5,
      });
    }

    // Normal operation check
    return reply.status(200).send({
      status: 'HEALTHY',
      database: 'CONNECTED',
      timestamp: new Date().toISOString(),
    });
  });

  // 2. Simulated Latency / Timeout
  fastify.post('/simulate-timeout', async (request, reply) => {
    const { delayMs = 3000 } = request.body as { delayMs?: number };
    const maxDelay = Math.min(delayMs, 10000);

    await new Promise((resolve) => setTimeout(resolve, maxDelay));

    return reply.status(200).send({
      message: `Completed processing after ${maxDelay}ms latency simulation.`,
      status: 'COMPLETED',
    });
  });

  // 3. Idempotent Transaction (Duplicate Request Handling)
  fastify.post('/idempotent-transaction', async (request, reply) => {
    const idempotencyKey = request.headers['idempotency-key'] as string;

    if (!idempotencyKey) {
      return reply.status(400).send({
        error: 'Bad Request',
        message: 'Idempotency-Key header is required for this operation.',
        code: 'IDEMPOTENCY_KEY_MISSING',
      });
    }

    // Check if this key was already processed
    if (processedIdempotencyKeys.has(idempotencyKey)) {
      const cached = processedIdempotencyKeys.get(idempotencyKey)!;
      return reply
        .status(cached.status)
        .header('X-Cache-Lookup', 'HIT_IDEMPOTENT')
        .send({
          ...cached.body,
          _idempotent_replay: true,
        });
    }

    const { amount, referenceNo } = request.body as { amount: number; referenceNo: string };
    const tenantId = request.tenantId;

    if (!tenantId) {
      return reply.status(400).send({ error: 'Tenant context required' });
    }

    // Create record safely
    const record = await withTenantContext(tenantId, request.isSuperAdmin, async (session) => {
      const { rows } = await session.query(
        `INSERT INTO financial_records (organization_id, reference_no, type, amount, currency, status, description)
         VALUES ($1, $2, 'PAYMENT', $3, 'USD', 'COMPLETED', 'Idempotent Payment Simulation')
         RETURNING *`,
        [tenantId, referenceNo || `IDEMP-${Date.now()}`, amount || 100.0]
      );
      return rows[0];
    });

    const responseData = {
      message: 'Transaction processed successfully.',
      record,
      idempotencyKey,
    };

    processedIdempotencyKeys.set(idempotencyKey, {
      status: 201,
      body: responseData,
      timestamp: Date.now(),
    });

    return reply.status(201).send(responseData);
  });
}
