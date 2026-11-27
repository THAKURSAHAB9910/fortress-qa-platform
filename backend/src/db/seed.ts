import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'url';
import { queryRaw } from './client.js';
import { runMigrations } from './migrate.js';

export const SEED_IDS = {
  orgA: 'a0000000-0000-0000-0000-000000000001',
  orgB: 'b0000000-0000-0000-0000-000000000002',
  userSuperAdmin: '10000000-0000-0000-0000-000000000001',
  userApexAdmin: '10000000-0000-0000-0000-000000000002',
  userApexUser: '10000000-0000-0000-0000-000000000003',
  userApexAuditor: '10000000-0000-0000-0000-000000000004',
  userBeaconAdmin: '10000000-0000-0000-0000-000000000005',
  userBeaconUser: '10000000-0000-0000-0000-000000000006',
  userBeaconAuditor: '10000000-0000-0000-0000-000000000007',
  customerApex1: 'c0000000-0000-0000-0000-000000000001',
  customerApex2: 'c0000000-0000-0000-0000-000000000002',
  customerBeacon1: 'c0000000-0000-0000-0000-000000000003',
  customerBeacon2: 'c0000000-0000-0000-0000-000000000004',
  financialApex1: 'f0000000-0000-0000-0000-000000000001',
  financialApex2: 'f0000000-0000-0000-0000-000000000002',
  financialBeacon1: 'f0000000-0000-0000-0000-000000000003',
  financialBeacon2: 'f0000000-0000-0000-0000-000000000004',
  reportApex1: 'e0000000-0000-0000-0000-000000000001',
  reportBeacon1: 'e0000000-0000-0000-0000-000000000002',
};

export async function seedDatabase() {
  console.log('[SEED] Running migrations before seeding...');
  await runMigrations();

  console.log('[SEED] Seeding Organizations, Users, Customers, Financials, Reports & Audit Logs...');

  // 1. Organizations
  await queryRaw(`
    INSERT INTO organizations (id, name, slug, subscription_tier, status)
    VALUES
      ($1, 'Apex Capital Management', 'apex-capital', 'ENTERPRISE', 'ACTIVE'),
      ($2, 'Beacon Global Ventures', 'beacon-global', 'ENTERPRISE', 'ACTIVE')
    ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, updated_at = NOW();
  `, [SEED_IDS.orgA, SEED_IDS.orgB]);

  // Passwords
  const hashSuper = await bcrypt.hash('SuperPassword123!', 10);
  const hashApexAdmin = await bcrypt.hash('ApexPassword123!', 10);
  const hashApexUser = await bcrypt.hash('ApexUser123!', 10);
  const hashApexAuditor = await bcrypt.hash('ApexAuditor123!', 10);
  const hashBeaconAdmin = await bcrypt.hash('BeaconPassword123!', 10);
  const hashBeaconUser = await bcrypt.hash('BeaconUser123!', 10);
  const hashBeaconAuditor = await bcrypt.hash('BeaconAuditor123!', 10);

  // 2. Users
  await queryRaw(`
    INSERT INTO users (id, organization_id, email, password_hash, full_name, role, is_active)
    VALUES
      ($1, NULL, 'superadmin@fortressqa.dev', $2, 'Vishesh (Super Admin)', 'super_admin', TRUE),
      ($3, $4, 'admin@apexcapital.com', $5, 'Alice Apex (Org Admin)', 'org_admin', TRUE),
      ($6, $4, 'user@apexcapital.com', $7, 'Sam Standard (Apex Staff)', 'standard_user', TRUE),
      ($8, $4, 'auditor@apexcapital.com', $9, 'Rachel Readonly (Apex Auditor)', 'read_only_user', TRUE),
      ($10, $11, 'admin@beaconglobal.com', $12, 'Bob Beacon (Org Admin)', 'org_admin', TRUE),
      ($13, $11, 'user@beaconglobal.com', $14, 'Brian Beacon (Beacon Staff)', 'standard_user', TRUE),
      ($15, $11, 'auditor@beaconglobal.com', $16, 'Bella Beacon (Beacon Auditor)', 'read_only_user', TRUE)
    ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email, password_hash = EXCLUDED.password_hash, updated_at = NOW();
  `, [
    SEED_IDS.userSuperAdmin, hashSuper,
    SEED_IDS.userApexAdmin, SEED_IDS.orgA, hashApexAdmin,
    SEED_IDS.userApexUser, hashApexUser,
    SEED_IDS.userApexAuditor, hashApexAuditor,
    SEED_IDS.userBeaconAdmin, SEED_IDS.orgB, hashBeaconAdmin,
    SEED_IDS.userBeaconUser, hashBeaconUser,
    SEED_IDS.userBeaconAuditor, hashBeaconAuditor,
  ]);

  // 3. Customers
  await queryRaw(`
    INSERT INTO customers (id, organization_id, name, email, industry, account_balance, risk_score, status)
    VALUES
      ($1, $2, 'Quantum Hedge Fund Ltd', 'billing@quantumhedge.com', 'Hedge Fund', 1250000.00, 15, 'ACTIVE'),
      ($3, $2, 'Vertex Logistics Global', 'accounts@vertexlogistics.com', 'Supply Chain', 450000.00, 32, 'ACTIVE'),
      ($4, $5, 'Horizon Media Networks', 'finance@horizonmedia.com', 'Digital Media', 820000.00, 12, 'ACTIVE'),
      ($6, $5, 'Titan Mining Group Corp', 'invoices@titanmining.com', 'Commodities', 2450000.00, 48, 'ACTIVE')
    ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, account_balance = EXCLUDED.account_balance;
  `, [
    SEED_IDS.customerApex1, SEED_IDS.orgA,
    SEED_IDS.customerApex2,
    SEED_IDS.customerBeacon1, SEED_IDS.orgB,
    SEED_IDS.customerBeacon2,
  ]);

  // 4. Financial Records
  await queryRaw(`
    INSERT INTO financial_records (id, organization_id, customer_id, reference_no, type, amount, currency, status, description)
    VALUES
      ($1, $2, $3, 'APX-INV-2026-001', 'INVOICE', 125000.00, 'USD', 'COMPLETED', 'Q3 Management & Performance Advisory Fees'),
      ($4, $2, $5, 'APX-PAY-2026-002', 'PAYMENT', 45000.00, 'USD', 'COMPLETED', 'Retainer settlement for automated logistics routing'),
      ($6, $7, $8, 'BCN-INV-2026-001', 'INVOICE', 320000.00, 'USD', 'COMPLETED', 'Global Media Placement Syndicate Funding'),
      ($9, $7, $10, 'BCN-DIS-2026-002', 'DISBURSEMENT', 180000.00, 'USD', 'COMPLETED', 'Heavy Machinery Fleet Equipment Lease Payment')
    ON CONFLICT (id) DO UPDATE SET amount = EXCLUDED.amount, status = EXCLUDED.status;
  `, [
    SEED_IDS.financialApex1, SEED_IDS.orgA, SEED_IDS.customerApex1,
    SEED_IDS.financialApex2, SEED_IDS.customerApex2,
    SEED_IDS.financialBeacon1, SEED_IDS.orgB, SEED_IDS.customerBeacon1,
    SEED_IDS.financialBeacon2, SEED_IDS.customerBeacon2,
  ]);

  // 5. Reports
  await queryRaw(`
    INSERT INTO reports (id, organization_id, title, type, period, file_path, status, summary_data)
    VALUES
      ($1, $2, 'Apex Capital Q3 Financial Performance Audit', 'QUARTERLY_SUMMARY', 'Q3 2026', '/exports/apex_q3_summary.pdf', 'READY', '{"totalRevenue": 170000, "portfolioValuation": 1700000, "riskIndex": "Low"}'),
      ($3, $4, 'Beacon Global Q3 Consolidated Liquidity Statement', 'BALANCE_SHEET', 'Q3 2026', '/exports/beacon_q3_liquidity.pdf', 'READY', '{"totalRevenue": 500000, "portfolioValuation": 3270000, "riskIndex": "Moderate"}')
    ON CONFLICT (id) DO UPDATE SET title = EXCLUDED.title;
  `, [
    SEED_IDS.reportApex1, SEED_IDS.orgA,
    SEED_IDS.reportBeacon1, SEED_IDS.orgB,
  ]);

  // 6. Audit Logs
  await queryRaw(`
    INSERT INTO audit_logs (organization_id, user_id, user_email, action, entity_type, entity_id, ip_address, details)
    VALUES
      ($1, $2, 'admin@apexcapital.com', 'ORGANIZATION_INITIALIZED', 'organization', $3, '127.0.0.1', '{"tier": "ENTERPRISE"}'),
      ($4, $5, 'admin@beaconglobal.com', 'ORGANIZATION_INITIALIZED', 'organization', $6, '127.0.0.1', '{"tier": "ENTERPRISE"}')
  `, [
    SEED_IDS.orgA, SEED_IDS.userApexAdmin, SEED_IDS.orgA,
    SEED_IDS.orgB, SEED_IDS.userBeaconAdmin, SEED_IDS.orgB,
  ]);

  // 7. Vulnerability Demo Configs
  await queryRaw(`
    INSERT INTO vulnerability_configs (id, vulnerability_name, is_vulnerable, description, cwe)
    VALUES
      ('idor_financial_records', 'Insecure Direct Object Reference (Financial Records)', FALSE, 'Allows fetching record by ID without checking tenant ownership when vulnerable', 'CWE-639'),
      ('broken_access_control_users', 'Broken Access Control (User Role Management)', FALSE, 'Allows Standard User or Read-Only user to modify user roles when vulnerable', 'CWE-285'),
      ('privilege_escalation_role', 'Privilege Escalation (Self-Promote to Super Admin)', FALSE, 'Accepts unauthorized role change on profile update when vulnerable', 'CWE-269'),
      ('cross_tenant_leakage', 'Cross-Tenant Customer Listing Leakage', FALSE, 'Returns unfiltered customer records bypassing tenant filter when vulnerable', 'CWE-200'),
      ('insecure_report_download', 'Insecure Direct Report File Access', FALSE, 'Allows downloading any report file via static path without verifying session or tenant', 'CWE-862')
    ON CONFLICT (id) DO UPDATE SET description = EXCLUDED.description;
  `);

  console.log('[SEED] Database seeding complete! Test accounts and organizations ready.');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
