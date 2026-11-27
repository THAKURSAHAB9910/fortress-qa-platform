export type Role = 'super_admin' | 'org_admin' | 'standard_user' | 'read_only_user';

export interface UserPayload {
  id: string;
  email: string;
  organizationId: string | null;
  role: Role;
  fullName: string;
}

export interface Organization {
  id: string;
  name: string;
  slug: string;
  subscription_tier: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: string;
  organization_id: string | null;
  email: string;
  password_hash?: string;
  full_name: string;
  role: Role;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  organization_name?: string;
}

export interface Customer {
  id: string;
  organization_id: string;
  name: string;
  email: string;
  industry: string;
  account_balance: number;
  risk_score: number;
  status: string;
  created_at: string;
  updated_at: string;
}

export type FinancialType = 'INVOICE' | 'PAYMENT' | 'CREDIT_MEMO' | 'DISBURSEMENT';
export type FinancialStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'DISPUTED';

export interface FinancialRecord {
  id: string;
  organization_id: string;
  customer_id: string | null;
  reference_no: string;
  type: FinancialType;
  amount: number;
  currency: string;
  status: FinancialStatus;
  description: string | null;
  transaction_date: string;
  created_at: string;
  customer_name?: string;
}

export type ReportType = 'QUARTERLY_SUMMARY' | 'BALANCE_SHEET' | 'AUDIT_TRAIL' | 'REVENUE_ANALYSIS';

export interface Report {
  id: string;
  organization_id: string;
  title: string;
  type: ReportType;
  period: string;
  file_path: string;
  generated_by: string | null;
  status: string;
  summary_data: Record<string, any>;
  created_at: string;
}

export interface AuditLog {
  id: string;
  organization_id: string | null;
  user_id: string | null;
  user_email: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  ip_address: string | null;
  details: Record<string, any>;
  timestamp: string;
}

export interface VulnerabilityConfig {
  id: string;
  vulnerability_name: string;
  is_vulnerable: boolean;
  description: string;
  cwe: string;
  updated_at: string;
}

declare module 'fastify' {
  interface FastifyRequest {
    user?: UserPayload;
    tenantId?: string;
    isSuperAdmin?: boolean;
  }
}
