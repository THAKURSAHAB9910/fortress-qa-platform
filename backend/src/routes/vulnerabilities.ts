import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { queryRaw } from '../db/client.js';
import { authenticate } from '../middleware/auth.js';
import { VulnerabilityConfig } from '../types/index.js';

const toggleSchema = z.object({
  isVulnerable: z.boolean(),
});

export async function vulnerabilityRoutes(fastify: FastifyInstance) {
  // Public or authenticated list of vulnerability configurations
  fastify.get('/', async (_request, reply) => {
    const { rows } = await queryRaw<VulnerabilityConfig>(
      `SELECT * FROM vulnerability_configs ORDER BY id ASC`
    );
    return reply.send({ vulnerabilities: rows });
  });

  // Toggle vulnerability mode (restricted or for QA test lab)
  fastify.post('/:id/toggle', { preHandler: [authenticate] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const parseResult = toggleSchema.safeParse(request.body);

    if (!parseResult.success) {
      return reply.status(400).send({
        error: 'Bad Request',
        message: 'isVulnerable boolean required in request body.',
      });
    }

    const { isVulnerable } = parseResult.data;

    const { rows } = await queryRaw<VulnerabilityConfig>(
      `UPDATE vulnerability_configs
       SET is_vulnerable = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [isVulnerable, id]
    );

    if (rows.length === 0) {
      return reply.status(404).send({ error: 'Vulnerability scenario not found.' });
    }

    return reply.send({
      message: `Vulnerability '${id}' state updated to ${isVulnerable ? 'VULNERABLE' : 'SECURE (PATCHED)'}.`,
      vulnerability: rows[0],
    });
  });
}
