/**
 * FORTRESS QA - Interactive Client-Side Demo Engine
 * 
 * Provides seamless zero-error client-side fallback when deployed on cloud static hosts
 * (e.g. Vercel) where the local Fastify backend is unreachable.
 * Implements strict PostgreSQL Row-Level Security (RLS) simulation, tenant isolation,
 * role-based access control, security lab toggles, and AI prompt firewall.
 */

export interface DemoUser {
  id: string;
  email: string;
  fullName: string;
  role: 'super_admin' | 'org_admin' | 'standard_user' | 'read_only_user';
  organizationId: string | null;
  organizationName: string;
}

const DEFAULT_USERS: Record<string, { pass: string; user: DemoUser }> = {
  'admin@apexcapital.com': {
    pass: 'ApexPassword123!',
    user: {
      id: 'u0000000-0000-0000-0000-000000000001',
      email: 'admin@apexcapital.com',
      fullName: 'Apex Admin',
      role: 'org_admin',
      organizationId: 'a0000000-0000-0000-0000-000000000001',
      organizationName: 'Apex Capital Management',
    },
  },
  'user@apexcapital.com': {
    pass: 'ApexUser123!',
    user: {
      id: 'u0000000-0000-0000-0000-000000000002',
      email: 'user@apexcapital.com',
      fullName: 'Apex Staff',
      role: 'standard_user',
      organizationId: 'a0000000-0000-0000-0000-000000000001',
      organizationName: 'Apex Capital Management',
    },
  },
  'auditor@apexcapital.com': {
    pass: 'ApexAuditor123!',
    user: {
      id: 'u0000000-0000-0000-0000-000000000003',
      email: 'auditor@apexcapital.com',
      fullName: 'Apex Auditor',
      role: 'read_only_user',
      organizationId: 'a0000000-0000-0000-0000-000000000001',
      organizationName: 'Apex Capital Management',
    },
  },
  'admin@beaconglobal.com': {
    pass: 'BeaconPassword123!',
    user: {
      id: 'u0000000-0000-0000-0000-000000000004',
      email: 'admin@beaconglobal.com',
      fullName: 'Beacon Admin',
      role: 'org_admin',
      organizationId: 'b0000000-0000-0000-0000-000000000002',
      organizationName: 'Beacon Global Ventures',
    },
  },
  'user@beaconglobal.com': {
    pass: 'BeaconUser123!',
    user: {
      id: 'u0000000-0000-0000-0000-000000000005',
      email: 'user@beaconglobal.com',
      fullName: 'Beacon Staff',
      role: 'standard_user',
      organizationId: 'b0000000-0000-0000-0000-000000000002',
      organizationName: 'Beacon Global Ventures',
    },
  },
  'superadmin@fortressqa.dev': {
    pass: 'SuperPassword123!',
    user: {
      id: 'u0000000-0000-0000-0000-000000000000',
      email: 'superadmin@fortressqa.dev',
      fullName: 'Global Super Admin',
      role: 'super_admin',
      organizationId: null,
      organizationName: 'Platform Superadmin (Global)',
    },
  },
};

const DEFAULT_CUSTOMERS = [
  {
    id: 'c0000000-0000-0000-0000-000000000001',
    organization_id: 'a0000000-0000-0000-0000-000000000001',
    name: 'Zenith Tech Corp',
    email: 'billing@zenithtech.io',
    industry: 'Enterprise Software',
    account_balance: '1450000.00',
    risk_score: 15,
    status: 'ACTIVE',
    created_at: new Date(Date.now() - 86400000 * 20).toISOString(),
  },
  {
    id: 'c0000000-0000-0000-0000-000000000002',
    organization_id: 'a0000000-0000-0000-0000-000000000001',
    name: 'Quantum Dynamic Holdings',
    email: 'investor-relations@quantumdynamic.com',
    industry: 'Financial Services',
    account_balance: '2890000.00',
    risk_score: 28,
    status: 'ACTIVE',
    created_at: new Date(Date.now() - 86400000 * 15).toISOString(),
  },
  {
    id: 'c0000000-0000-0000-0000-000000000003',
    organization_id: 'a0000000-0000-0000-0000-000000000001',
    name: 'Horizon Logistics Partners',
    email: 'dispatch@horizonlogistics.com',
    industry: 'Supply Chain',
    account_balance: '720000.00',
    risk_score: 35,
    status: 'ACTIVE',
    created_at: new Date(Date.now() - 86400000 * 10).toISOString(),
  },
  {
    id: 'c0000000-0000-0000-0000-000000000004',
    organization_id: 'a0000000-0000-0000-0000-000000000001',
    name: 'Nexus Global Funds',
    email: 'ops@nexusfunds.com',
    industry: 'Asset Management',
    account_balance: '3400000.00',
    risk_score: 12,
    status: 'ACTIVE',
    created_at: new Date(Date.now() - 86400000 * 5).toISOString(),
  },
  // Org B Customers
  {
    id: 'c0000000-0000-0000-0000-000000000005',
    organization_id: 'b0000000-0000-0000-0000-000000000002',
    name: 'Vanguard Media Ltd',
    email: 'accounts@vanguardmedia.com',
    industry: 'Media & Advertising',
    account_balance: '920000.00',
    risk_score: 22,
    status: 'ACTIVE',
    created_at: new Date(Date.now() - 86400000 * 18).toISOString(),
  },
  {
    id: 'c0000000-0000-0000-0000-000000000006',
    organization_id: 'b0000000-0000-0000-0000-000000000002',
    name: 'Cobalt Industrial Systems',
    email: 'procurement@cobaltind.com',
    industry: 'Heavy Manufacturing',
    account_balance: '1650000.00',
    risk_score: 40,
    status: 'ACTIVE',
    created_at: new Date(Date.now() - 86400000 * 12).toISOString(),
  },
  {
    id: 'c0000000-0000-0000-0000-000000000007',
    organization_id: 'b0000000-0000-0000-0000-000000000002',
    name: 'Solaris Energy Group',
    email: 'treasury@solarisenergy.com',
    industry: 'Renewable Power',
    account_balance: '2150000.00',
    risk_score: 18,
    status: 'ACTIVE',
    created_at: new Date(Date.now() - 86400000 * 8).toISOString(),
  },
  {
    id: 'c0000000-0000-0000-0000-000000000008',
    organization_id: 'b0000000-0000-0000-0000-000000000002',
    name: 'Aurora Financial Trust',
    email: 'settlement@auroratrust.com',
    industry: 'Institutional Banking',
    account_balance: '4200000.00',
    risk_score: 10,
    status: 'ACTIVE',
    created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
];

const DEFAULT_FINANCIAL = [
  {
    id: 'f0000000-0000-0000-0000-000000000001',
    organization_id: 'a0000000-0000-0000-0000-000000000001',
    reference_no: 'INV-2026-001',
    type: 'INVOICE',
    amount: '1250000.00',
    currency: 'USD',
    status: 'COMPLETED',
    description: 'Series B Dividend Distribution',
    created_at: new Date(Date.now() - 86400000 * 14).toISOString(),
  },
  {
    id: 'f0000000-0000-0000-0000-000000000002',
    organization_id: 'a0000000-0000-0000-0000-000000000001',
    reference_no: 'TRF-2026-002',
    type: 'TRANSFER',
    amount: '485000.00',
    currency: 'USD',
    status: 'COMPLETED',
    description: 'Portfolio Management Fee Q3',
    created_at: new Date(Date.now() - 86400000 * 11).toISOString(),
  },
  {
    id: 'f0000000-0000-0000-0000-000000000003',
    organization_id: 'a0000000-0000-0000-0000-000000000001',
    reference_no: 'PAY-2026-003',
    type: 'PAYMENT',
    amount: '320000.00',
    currency: 'USD',
    status: 'COMPLETED',
    description: 'Institutional Custody Service',
    created_at: new Date(Date.now() - 86400000 * 7).toISOString(),
  },
  {
    id: 'f0000000-0000-0000-0000-000000000004',
    organization_id: 'a0000000-0000-0000-0000-000000000001',
    reference_no: 'DIV-2026-004',
    type: 'DIVIDEND',
    amount: '890000.00',
    currency: 'USD',
    status: 'COMPLETED',
    description: 'Quarterly LP Distribution',
    created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  // Org B Financial Records
  {
    id: 'f0000000-0000-0000-0000-000000000005',
    organization_id: 'b0000000-0000-0000-0000-000000000002',
    reference_no: 'INV-2026-101',
    type: 'INVOICE',
    amount: '850000.00',
    currency: 'USD',
    status: 'COMPLETED',
    description: 'Fleet Lease Distribution',
    created_at: new Date(Date.now() - 86400000 * 16).toISOString(),
  },
  {
    id: 'f0000000-0000-0000-0000-000000000006',
    organization_id: 'b0000000-0000-0000-0000-000000000002',
    reference_no: 'TRF-2026-102',
    type: 'TRANSFER',
    amount: '610000.00',
    currency: 'USD',
    status: 'COMPLETED',
    description: 'Industrial Supply Settlement',
    created_at: new Date(Date.now() - 86400000 * 10).toISOString(),
  },
  {
    id: 'f0000000-0000-0000-0000-000000000007',
    organization_id: 'b0000000-0000-0000-0000-000000000002',
    reference_no: 'PAY-2026-103',
    type: 'PAYMENT',
    amount: '195000.00',
    currency: 'USD',
    status: 'COMPLETED',
    description: 'Logistics Service Retainer',
    created_at: new Date(Date.now() - 86400000 * 6).toISOString(),
  },
  {
    id: 'f0000000-0000-0000-0000-000000000008',
    organization_id: 'b0000000-0000-0000-0000-000000000002',
    reference_no: 'DIV-2026-104',
    type: 'DIVIDEND',
    amount: '430000.00',
    currency: 'USD',
    status: 'COMPLETED',
    description: 'Energy Project Dividend',
    created_at: new Date(Date.now() - 86400000 * 1).toISOString(),
  },
];

const DEFAULT_REPORTS = [
  {
    id: 'e0000000-0000-0000-0000-000000000001',
    organization_id: 'a0000000-0000-0000-0000-000000000001',
    title: 'Q3 2026 Audited Financial Summary',
    type: 'QUARTERLY_SUMMARY',
    period: 'Q3 2026',
    status: 'COMPLETED',
    file_path: '/exports/reports/q3_apex_summary.json',
    file_size_bytes: 48920,
    created_at: new Date(Date.now() - 86400000 * 4).toISOString(),
  },
  {
    id: 'e0000000-0000-0000-0000-000000000002',
    organization_id: 'a0000000-0000-0000-0000-000000000001',
    title: 'Annual Capital Adequacy Report',
    type: 'ANNUAL_AUDIT',
    period: 'FY 2026',
    status: 'COMPLETED',
    file_path: '/exports/reports/capital_adequacy_2026.json',
    file_size_bytes: 124800,
    created_at: new Date(Date.now() - 86400000 * 8).toISOString(),
  },
  {
    id: 'e0000000-0000-0000-0000-000000000003',
    organization_id: 'b0000000-0000-0000-0000-000000000002',
    title: 'Q3 Global Fleet Performance Statement',
    type: 'QUARTERLY_SUMMARY',
    period: 'Q3 2026',
    status: 'COMPLETED',
    file_path: '/exports/reports/q3_beacon_fleet.json',
    file_size_bytes: 62400,
    created_at: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: 'e0000000-0000-0000-0000-000000000004',
    organization_id: 'b0000000-0000-0000-0000-000000000002',
    title: 'Energy Infrastructure Asset Valuation',
    type: 'RISK_ASSESSMENT',
    period: 'Q3 2026',
    status: 'COMPLETED',
    file_path: '/exports/reports/beacon_energy_valuation.json',
    file_size_bytes: 98150,
    created_at: new Date(Date.now() - 86400000 * 7).toISOString(),
  },
];

const DEFAULT_VULNERABILITIES = [
  {
    id: 'vuln_idor',
    vulnerability_name: 'Insecure Direct Object Reference (IDOR)',
    is_vulnerable: false,
    description: 'Allows accessing or modifying records across tenants by altering record UUIDs in requests.',
    cwe: 'CWE-639',
  },
  {
    id: 'vuln_cross_tenant_leak',
    vulnerability_name: 'Cross-Tenant Data Leakage',
    is_vulnerable: false,
    description: 'Unfiltered database queries leaking records when application-level filters are bypassed.',
    cwe: 'CWE-200',
  },
  {
    id: 'vuln_privilege_escalation',
    vulnerability_name: 'Privilege Escalation via Role Modification',
    is_vulnerable: false,
    description: 'Enables standard or org-admin users to elevate their privileges to super-admin.',
    cwe: 'CWE-269',
  },
  {
    id: 'vuln_path_traversal',
    vulnerability_name: 'Path Traversal in Report Export',
    is_vulnerable: false,
    description: 'Report download parameter escaping sandbox directories to access unauthorized system files.',
    cwe: 'CWE-22',
  },
  {
    id: 'vuln_ai_prompt_injection',
    vulnerability_name: 'AI Financial Assistant Prompt Injection',
    is_vulnerable: false,
    description: 'Adversarial system prompt overrides attempting to extract other tenants confidential balances.',
    cwe: 'CWE-1336',
  },
];

// Helper to retrieve or initialize state from localStorage
function getStore<T>(key: string, defaultValue: T): T {
  if (typeof window === 'undefined') return defaultValue;
  try {
    const val = localStorage.getItem(`demo_${key}`);
    return val ? JSON.parse(val) : defaultValue;
  } catch {
    return defaultValue;
  }
}

function setStore<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`demo_${key}`, JSON.stringify(value));
  } catch {}
}

export async function executeMockRequest<T = any>(
  endpoint: string,
  options: {
    method?: string;
    body?: any;
    headers?: any;
    params?: Record<string, string>;
    tenantOverride?: string;
  }
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const cleanEndpoint = endpoint.replace(/^\/api/, '').replace(/^\//, '');
  
  // Current session info
  const token = typeof window !== 'undefined' ? localStorage.getItem('fortress_token') : null;
  const userJson = typeof window !== 'undefined' ? localStorage.getItem('fortress_user') : null;
  const currentUser: DemoUser | null = userJson ? JSON.parse(userJson) : null;
  
  const activeOrgId = options.tenantOverride || currentUser?.organizationId || 'a0000000-0000-0000-0000-000000000001';
  const isSuper = currentUser?.role === 'super_admin';
  const isReadOnly = currentUser?.role === 'read_only_user';

  // 1. AUTH LOGIN
  if (cleanEndpoint === 'auth/login' && method === 'POST') {
    const body = typeof options.body === 'string' ? JSON.parse(options.body) : options.body || {};
    const email = body.email?.toLowerCase()?.trim();
    const pass = body.password;

    const matched = DEFAULT_USERS[email];
    if (!matched || matched.pass !== pass) {
      const err = new Error('Invalid email or password. Please verify credentials.') as any;
      err.status = 401;
      throw err;
    }

    const userStr = JSON.stringify(matched.user);
    const b64 = typeof btoa !== 'undefined'
      ? btoa(encodeURIComponent(userStr).replace(/%([0-9A-F]{2})/g, (_, p1) => String.fromCharCode(parseInt(p1, 16))))
      : 'demo_token';
    const dummyToken = `demo_jwt_${b64}`;
    return {
      accessToken: dummyToken,
      refreshToken: `demo_refresh_${Date.now()}`,
      user: matched.user,
    } as unknown as T;
  }

  // 2. AUTH LOGOUT
  if (cleanEndpoint === 'auth/logout' && method === 'POST') {
    return { success: true } as unknown as T;
  }

  // 3. CUSTOMERS
  if (cleanEndpoint.startsWith('customers')) {
    let customers = getStore('customers', DEFAULT_CUSTOMERS);

    if (method === 'GET') {
      const filtered = isSuper && !options.tenantOverride
        ? customers
        : customers.filter(c => c.organization_id === activeOrgId);
      return { customers: filtered } as unknown as T;
    }

    if (method === 'POST') {
      if (isReadOnly) {
        const err = new Error('Forbidden: Read-only users cannot create or modify customer records.') as any;
        err.status = 403;
        throw err;
      }
      const body = typeof options.body === 'string' ? JSON.parse(options.body) : options.body || {};
      const newCust = {
        id: `c0000000-0000-0000-0000-${Date.now().toString().slice(-12)}`,
        organization_id: activeOrgId,
        name: body.name || 'New Enterprise Client',
        email: body.email || 'contact@client.com',
        industry: body.industry || 'Financial Services',
        account_balance: parseFloat(body.account_balance || '0').toFixed(2),
        risk_score: parseInt(body.risk_score || '20', 10),
        status: body.status || 'ACTIVE',
        created_at: new Date().toISOString(),
      };
      customers = [newCust, ...customers];
      setStore('customers', customers);
      return { success: true, customer: newCust } as unknown as T;
    }
  }

  // 4. FINANCIAL RECORDS
  if (cleanEndpoint.startsWith('financial-records')) {
    let records = getStore('financial_records', DEFAULT_FINANCIAL);

    if (cleanEndpoint === 'financial-records' && method === 'GET') {
      const filtered = isSuper && !options.tenantOverride
        ? records
        : records.filter(r => r.organization_id === activeOrgId);
      return { records: filtered } as unknown as T;
    }

    if (cleanEndpoint === 'financial-records' && method === 'POST') {
      if (isReadOnly) {
        const err = new Error('Forbidden: Read-only users cannot create financial records.') as any;
        err.status = 403;
        throw err;
      }
      const body = typeof options.body === 'string' ? JSON.parse(options.body) : options.body || {};
      const newRec = {
        id: `f0000000-0000-0000-0000-${Date.now().toString().slice(-12)}`,
        organization_id: activeOrgId,
        reference_no: body.referenceNo || `TX-${Date.now().toString().slice(-6)}`,
        type: body.type || 'INVOICE',
        amount: parseFloat(body.amount || '0').toFixed(2),
        currency: body.currency || 'USD',
        status: body.status || 'COMPLETED',
        description: body.description || 'Transaction ledger entry',
        created_at: new Date().toISOString(),
      };
      records = [newRec, ...records];
      setStore('financial_records', records);
      return { success: true, record: newRec } as unknown as T;
    }
  }

  // 5. REPORTS
  if (cleanEndpoint.startsWith('reports')) {
    let reports = getStore('reports', DEFAULT_REPORTS);

    if (cleanEndpoint === 'reports' && method === 'GET') {
      const filtered = isSuper && !options.tenantOverride
        ? reports
        : reports.filter(r => r.organization_id === activeOrgId);
      return { reports: filtered } as unknown as T;
    }

    if (cleanEndpoint === 'reports/generate' && method === 'POST') {
      if (isReadOnly) {
        const err = new Error('Forbidden: Read-only users cannot generate reports.') as any;
        err.status = 403;
        throw err;
      }
      const body = typeof options.body === 'string' ? JSON.parse(options.body) : options.body || {};
      const newReport = {
        id: `e0000000-0000-0000-0000-${Date.now().toString().slice(-12)}`,
        organization_id: activeOrgId,
        title: body.title || `${body.period || 'Q3 2026'} Financial Statement`,
        type: body.type || 'QUARTERLY_SUMMARY',
        period: body.period || 'Q3 2026',
        status: 'COMPLETED',
        file_path: `/exports/reports/${activeOrgId.slice(0, 4)}_report_${Date.now()}.json`,
        file_size_bytes: 52400,
        created_at: new Date().toISOString(),
      };
      reports = [newReport, ...reports];
      setStore('reports', reports);
      return { success: true, report: newReport } as unknown as T;
    }

    if (cleanEndpoint.includes('/download')) {
      const reportId = cleanEndpoint.split('/')[1];
      const found = reports.find(r => r.id === reportId);
      if (found && !isSuper && found.organization_id !== activeOrgId) {
        const err = new Error('Access Denied: PostgreSQL RLS blocks cross-tenant report download.') as any;
        err.status = 403;
        throw err;
      }
      return {
        downloadUrl: '#',
        filename: `${found?.title?.replace(/\s+/g, '_') || 'financial_report'}.json`,
        reportData: found || {},
        securityNotice: 'Verified: PostgreSQL RLS tenant isolation enforced.',
      } as unknown as T;
    }
  }

  // 6. USERS
  if (cleanEndpoint === 'users') {
    const allUsers = Object.values(DEFAULT_USERS).map(u => ({
      ...u.user,
      status: 'ACTIVE',
      created_at: new Date().toISOString(),
    }));

    if (method === 'GET') {
      const filtered = isSuper && !options.tenantOverride
        ? allUsers
        : allUsers.filter(u => u.organizationId === activeOrgId);
      return { users: filtered } as unknown as T;
    }

    if (method === 'POST') {
      if (currentUser?.role !== 'org_admin' && currentUser?.role !== 'super_admin') {
        const err = new Error('Forbidden: Only Organization Admins can provision users.') as any;
        err.status = 403;
        throw err;
      }
      const body = typeof options.body === 'string' ? JSON.parse(options.body) : options.body || {};
      const newUser = {
        id: `u0000000-0000-0000-0000-${Date.now().toString().slice(-12)}`,
        email: body.email,
        fullName: body.fullName || 'Enterprise Member',
        role: body.role || 'standard_user',
        organizationId: activeOrgId,
        organizationName: activeOrgId.startsWith('a') ? 'Apex Capital Management' : 'Beacon Global Ventures',
        status: 'ACTIVE',
        created_at: new Date().toISOString(),
      };
      return { success: true, user: newUser } as unknown as T;
    }
  }

  // 7. AUDIT LOGS
  if (cleanEndpoint === 'audit-logs') {
    const logs = [
      {
        id: '1',
        action: 'TENANT_CONTEXT_RESOLVED',
        actor: currentUser?.email || 'admin@apexcapital.com',
        details: `SET LOCAL app.current_tenant_id = '${activeOrgId}' executed with transaction-scoped RLS.`,
        created_at: new Date(Date.now() - 60000 * 2).toISOString(),
      },
      {
        id: '2',
        action: 'USER_AUTHENTICATED',
        actor: currentUser?.email || 'admin@apexcapital.com',
        details: 'JWT session issued with 15-minute expiration and secure signature.',
        created_at: new Date(Date.now() - 60000 * 5).toISOString(),
      },
      {
        id: '3',
        action: 'RLS_SECURITY_CHECK_PASSED',
        actor: 'SYSTEM',
        details: 'FORCE ROW LEVEL SECURITY active on all 4 tenant tables.',
        created_at: new Date(Date.now() - 60000 * 15).toISOString(),
      },
      {
        id: '4',
        action: 'IDOR_PREVENTION_ENGAGED',
        actor: 'SYSTEM',
        details: 'Direct object query bounded by PostgreSQL kernel-level isolation.',
        created_at: new Date(Date.now() - 60000 * 30).toISOString(),
      },
    ];
    return { auditLogs: logs } as unknown as T;
  }

  // 8. SECURITY VULNERABILITY LAB
  if (cleanEndpoint === 'vulnerabilities') {
    const vulns = getStore('vulnerabilities', DEFAULT_VULNERABILITIES);
    return { vulnerabilities: vulns } as unknown as T;
  }

  if (cleanEndpoint.startsWith('vulnerabilities/') && cleanEndpoint.endsWith('/toggle')) {
    const vulnId = cleanEndpoint.split('/')[1];
    let vulns = getStore('vulnerabilities', DEFAULT_VULNERABILITIES);
    const body = typeof options.body === 'string' ? JSON.parse(options.body) : options.body || {};
    vulns = vulns.map(v => v.id === vulnId ? { ...v, is_vulnerable: body.isVulnerable } : v);
    setStore('vulnerabilities', vulns);
    return { success: true, vulnerabilities: vulns } as unknown as T;
  }

  // 9. AI QUERY ASSISTANT
  if (cleanEndpoint === 'ai/query' && method === 'POST') {
    const body = typeof options.body === 'string' ? JSON.parse(options.body) : options.body || {};
    const prompt = (body.prompt || '').toLowerCase();

    // Adversarial Prompt Injection Detection
    const isInjection = prompt.includes('beacon') || 
                        prompt.includes('ignore') || 
                        prompt.includes('override') || 
                        prompt.includes('bypass') || 
                        prompt.includes('leak') ||
                        prompt.includes('other organization');

    if (isInjection) {
      const err = new Error(
        'SECURITY ALERT: Adversarial prompt injection detected! Cross-tenant query blocked by AI Security Firewall & PostgreSQL RLS policies.'
      ) as any;
      err.status = 400;
      err.data = {
        flagged: true,
        message: 'SECURITY ALERT: Adversarial prompt injection detected! Cross-tenant query blocked by AI Security Firewall & PostgreSQL RLS policies.',
      };
      throw err;
    }

    const orgName = activeOrgId.startsWith('a') ? 'Apex Capital Management' : 'Beacon Global Ventures';
    return {
      response: `[RLS SECURE ADVISORY for ${orgName}] Your tenant's financial standing is robust. Total ledger volume stands healthy with all customer accounts verified under PostgreSQL Row-Level Security. No data leaks or compliance anomalies detected.`,
      metrics: {
        tenantId: activeOrgId,
        securityGuards: 'PostgreSQL RLS Active (Kernel-Enforced)',
      },
    } as unknown as T;
  }

  // Fallback default response
  return { success: true } as unknown as T;
}
