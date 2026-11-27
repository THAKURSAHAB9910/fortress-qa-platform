import { PGlite } from '@electric-sql/pglite';
import { Pool, PoolClient } from 'pg';
import fs from 'fs';
import path from 'path';
import { config } from '../config/index.js';

export interface DbSession {
  query<R = any>(sql: string, params?: any[]): Promise<{ rows: R[]; rowCount: number }>;
}

let pgliteInstance: PGlite | null = null;
let pgPoolInstance: Pool | null = null;

export async function getDbInstance(): Promise<PGlite | Pool> {
  if (config.databaseUrl) {
    if (!pgPoolInstance) {
      pgPoolInstance = new Pool({ connectionString: config.databaseUrl });
    }
    return pgPoolInstance;
  }

  if (!pgliteInstance) {
    const dataDir = config.dataDir;
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    pgliteInstance = new PGlite(dataDir);
    await pgliteInstance.waitReady;
  }
  return pgliteInstance;
}

/**
 * Execute multi-statement SQL script (for migrations/schema initialization).
 */
export async function execRaw(sql: string): Promise<void> {
  const db = await getDbInstance();
  if (db instanceof Pool) {
    await db.query(sql);
  } else {
    await db.exec(sql);
  }
}

/**
 * Execute raw SQL query without tenant context (for admin/seed/auth operations).
 */
export async function queryRaw<T = any>(sql: string, params: any[] = []): Promise<{ rows: T[]; rowCount: number }> {
  const db = await getDbInstance();
  if (db instanceof Pool) {
    const result = await db.query(sql, params);
    return { rows: result.rows as T[], rowCount: result.rowCount || 0 };
  } else {
    const result = await db.query(sql, params);
    return { rows: result.rows as T[], rowCount: result.rows.length };
  }
}

/**
 * Executes a callback within a strict PostgreSQL Row-Level Security (RLS) tenant session.
 * Uses `set_config(..., true)` so that the tenant variable is local to the transaction.
 * Automatic ROLLBACK occurs on any error, eliminating connection pool cross-tenant contamination.
 */
export async function withTenantContext<T>(
  organizationId: string | null,
  isSuperAdmin: boolean = false,
  callback: (session: DbSession) => Promise<T>
): Promise<T> {
  const db = await getDbInstance();

  if (db instanceof Pool) {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      if (isSuperAdmin) {
        await client.query("SELECT set_config('app.is_super_admin', 'true', true)");
      } else {
        await client.query('SET LOCAL ROLE fortress_app_user');
        await client.query("SELECT set_config('app.is_super_admin', 'false', true)");
      }
      await client.query("SELECT set_config('app.current_tenant_id', $1, true)", [organizationId || '']);

      const session: DbSession = {
        query: async <R = any>(sql: string, params?: any[]) => {
          const res = await client.query(sql, params);
          return { rows: res.rows as R[], rowCount: res.rowCount || 0 };
        }
      };

      const result = await callback(session);
      await client.query('COMMIT');
      return result;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  } else {
    // PGlite instance: use native db.transaction
    return await (db as PGlite).transaction(async (tx) => {
      if (isSuperAdmin) {
        await tx.query("SELECT set_config('app.is_super_admin', 'true', true)");
      } else {
        await tx.query('SET LOCAL ROLE fortress_app_user');
        await tx.query("SELECT set_config('app.is_super_admin', 'false', true)");
      }
      await tx.query("SELECT set_config('app.current_tenant_id', $1, true)", [organizationId || '']);

      const session: DbSession = {
        query: async <R = any>(sql: string, params?: any[]) => {
          const res = await tx.query(sql, params);
          return { rows: res.rows as R[], rowCount: res.rows.length };
        }
      };

      return await callback(session);
    });
  }
}
