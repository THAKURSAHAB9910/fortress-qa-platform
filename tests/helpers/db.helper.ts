import { queryRaw, withTenantContext } from '../../backend/src/db/client.js';

export class DbHelper {
  static async getCustomerById(id: string) {
    const { rows } = await queryRaw('SELECT * FROM customers WHERE id = $1', [id]);
    return rows[0];
  }

  static async getFinancialRecordById(id: string) {
    const { rows } = await queryRaw('SELECT * FROM financial_records WHERE id = $1', [id]);
    return rows[0];
  }

  static async getAuditLogsForTenant(orgId: string) {
    const { rows } = await queryRaw('SELECT * FROM audit_logs WHERE organization_id = $1 ORDER BY timestamp DESC', [orgId]);
    return rows;
  }

  static async setVulnerabilityState(id: string, isVulnerable: boolean) {
    await queryRaw('UPDATE vulnerability_configs SET is_vulnerable = $1 WHERE id = $2', [isVulnerable, id]);
  }

  static async testRlsDirectly(tenantId: string, isSuperAdmin: boolean, sql: string, params: any[] = []) {
    return await withTenantContext(tenantId, isSuperAdmin, async (session) => {
      const { rows } = await session.query(sql, params);
      return rows;
    });
  }
}
