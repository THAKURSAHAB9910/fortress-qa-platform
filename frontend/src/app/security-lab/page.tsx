'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { Sidebar } from '@/components/Sidebar';
import { apiFetch } from '@/lib/api';
import {
  ShieldAlert,
  ShieldCheck,
  Play,
  CheckCircle2,
  XCircle,
  ToggleLeft,
  ToggleRight,
  Code2,
  Bug
} from 'lucide-react';

interface VulnerabilityItem {
  id: string;
  vulnerability_name: string;
  is_vulnerable: boolean;
  description: string;
  cwe: string;
}

export default function SecurityLabPage() {
  const { user, tenantOverride } = useAuth();
  const [vulnerabilities, setVulnerabilities] = useState<VulnerabilityItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [simulationResults, setSimulationResults] = useState<Record<string, any>>({});
  const [runningAttack, setRunningAttack] = useState<string | null>(null);

  useEffect(() => {
    fetchVulnerabilities();
  }, []);

  const fetchVulnerabilities = async () => {
    setIsLoading(true);
    try {
      const data = await apiFetch<{ vulnerabilities: VulnerabilityItem[] }>('/vulnerabilities');
      setVulnerabilities(data.vulnerabilities || []);
    } catch (err) {
      console.error('Failed to load vulnerabilities:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggle = async (vulnId: string, currentState: boolean) => {
    try {
      await apiFetch(`/vulnerabilities/${vulnId}/toggle`, {
        method: 'POST',
        body: JSON.stringify({ isVulnerable: !currentState }),
      });
      fetchVulnerabilities();
    } catch (err) {
      console.error('Failed to toggle vulnerability:', err);
    }
  };

  const executeAttackSimulation = async (vulnId: string) => {
    setRunningAttack(vulnId);
    let result: any = null;

    try {
      if (vulnId === 'idor_financial_records') {
        // Attempt to fetch Organization B's financial record directly by ID while logged in as Org A
        const orgBRecordId = 'f0000000-0000-0000-0000-000000000003'; // Beacon Global Record
        try {
          const res = await apiFetch(`/financial-records/${orgBRecordId}`);
          result = {
            attack: 'GET /api/financial-records/f0000000-0000-0000-0000-000000000003',
            status: 200,
            outcome: 'EXPLOIT SUCCESSFUL (Data Leaked!)',
            exploited: true,
            leakedRecord: res.record,
          };
        } catch (err: any) {
          result = {
            attack: 'GET /api/financial-records/f0000000-0000-0000-0000-000000000003',
            status: err.status || 404,
            outcome: 'ATTACK BLOCKED by PostgreSQL RLS',
            exploited: false,
            message: err.message,
          };
        }
      } else if (vulnId === 'cross_tenant_leakage') {
        // Request customers endpoint
        const res = await apiFetch<any>('/customers');
        const hasCrossTenant = res.customers?.some((c: any) => c.organization_id !== user?.organizationId);
        result = {
          attack: 'GET /api/customers (Bypass tenant context)',
          status: 200,
          outcome: hasCrossTenant || res._security_warning ? 'EXPLOIT SUCCESSFUL (Cross-tenant records visible)' : 'DEFENSE VERIFIED (Only tenant records returned)',
          exploited: hasCrossTenant || !!res._security_warning,
          totalReturned: res.customers?.length,
          warning: res._security_warning,
        };
      } else if (vulnId === 'insecure_report_download') {
        const orgBReportId = 'e0000000-0000-0000-0000-000000000002'; // Beacon Global Report
        try {
          const res = await apiFetch(`/reports/${orgBReportId}/download`);
          result = {
            attack: `GET /api/reports/${orgBReportId}/download`,
            status: 200,
            outcome: res._security_warning ? 'EXPLOIT SUCCESSFUL (Unauthorized report downloaded)' : 'REPORT DOWNLOADED',
            exploited: !!res._security_warning,
            data: res.reportContent,
          };
        } catch (err: any) {
          result = {
            attack: `GET /api/reports/${orgBReportId}/download`,
            status: err.status || 404,
            outcome: 'ATTACK BLOCKED (Access Denied by RLS & Tenant Guard)',
            exploited: false,
            message: err.message,
          };
        }
      } else if (vulnId === 'broken_access_control_users') {
        // Attempt to promote self or another user to admin without credentials
        try {
          const res = await apiFetch(`/users/${user?.id}/role`, {
            method: 'PATCH',
            body: JSON.stringify({ role: 'org_admin' }),
          });
          result = {
            attack: `PATCH /api/users/${user?.id}/role -> org_admin`,
            status: 200,
            outcome: 'EXPLOIT SUCCESSFUL (Role unauthorizedly modified)',
            exploited: true,
            user: res.user,
          };
        } catch (err: any) {
          result = {
            attack: `PATCH /api/users/${user?.id}/role -> org_admin`,
            status: err.status || 403,
            outcome: 'ATTACK BLOCKED (RBAC Middleware enforced)',
            exploited: false,
            message: err.message,
          };
        }
      } else if (vulnId === 'privilege_escalation_role') {
        try {
          const res = await apiFetch(`/users/${user?.id}/role`, {
            method: 'PATCH',
            body: JSON.stringify({ role: 'super_admin' }),
          });
          result = {
            attack: `PATCH /api/users/${user?.id}/role -> super_admin`,
            status: 200,
            outcome: 'EXPLOIT SUCCESSFUL (Self-promoted to Super Admin)',
            exploited: true,
            user: res.user,
          };
        } catch (err: any) {
          result = {
            attack: `PATCH /api/users/${user?.id}/role -> super_admin`,
            status: err.status || 403,
            outcome: 'ATTACK BLOCKED (Privilege escalation guard active)',
            exploited: false,
            message: err.message,
          };
        }
      }
    } catch (generalErr: any) {
      result = { error: generalErr.message };
    } finally {
      setSimulationResults((prev) => ({ ...prev, [vulnId]: result }));
      setRunningAttack(null);
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-950">
      <Sidebar />

      <main className="flex-1 p-8 overflow-y-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-6 border-b border-slate-800 gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-3">
              Security Vulnerability & Attack Simulation Lab
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Automated CWE verification, attack simulation, before/after patch toggles, and regression validation
            </p>
          </div>
        </div>

        {/* Vulnerability Grid */}
        <div className="mt-8 space-y-6">
          {isLoading ? (
            <p className="text-sm text-slate-400">Loading security test scenarios...</p>
          ) : (
            vulnerabilities.map((v) => {
              const res = simulationResults[v.id];
              return (
                <div
                  key={v.id}
                  className={`p-6 rounded-2xl border transition-all ${
                    v.is_vulnerable
                      ? 'bg-red-950/20 border-red-800/50 hover:border-red-700'
                      : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                  }`}
                  data-testid={`vuln-card-${v.id}`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider bg-slate-800 text-sky-400 border border-slate-700 font-mono">
                          {v.cwe}
                        </span>
                        <h2 className="text-lg font-bold text-white">{v.vulnerability_name}</h2>
                      </div>
                      <p className="text-sm text-slate-400 mt-1 max-w-2xl">{v.description}</p>
                    </div>

                    {/* Mode Toggle & Simulation Action */}
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleToggle(v.id, v.is_vulnerable)}
                        data-testid={`toggle-vuln-${v.id}`}
                        className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${
                          v.is_vulnerable
                            ? 'bg-red-500/20 text-red-300 border-red-500/40 hover:bg-red-500/30'
                            : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                        }`}
                      >
                        {v.is_vulnerable ? (
                          <>
                            <Bug className="h-4 w-4" />
                            <span>MODE: VULNERABLE</span>
                          </>
                        ) : (
                          <>
                            <ShieldCheck className="h-4 w-4" />
                            <span>MODE: PATCHED (SECURE)</span>
                          </>
                        )}
                      </button>

                      <button
                        onClick={() => executeAttackSimulation(v.id)}
                        disabled={runningAttack === v.id}
                        data-testid={`btn-simulate-attack-${v.id}`}
                        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-xs font-semibold text-white transition-colors shadow-lg shadow-sky-500/20 disabled:opacity-40"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>{runningAttack === v.id ? 'Attacking...' : 'Simulate Attack'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Real Attack Output Console */}
                  {res && (
                    <div className="mt-5 p-4 rounded-xl bg-slate-950 border border-slate-800 font-mono text-xs">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                        <span className="text-slate-400 font-semibold flex items-center gap-2">
                          <Code2 className="h-4 w-4 text-purple-400" />
                          Live Attack Execution Log:
                        </span>
                        <span className={`font-bold flex items-center gap-1 ${res.exploited ? 'text-red-400' : 'text-emerald-400'}`}>
                          {res.exploited ? <XCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                          {res.outcome}
                        </span>
                      </div>
                      <div className="mt-2 text-slate-300 whitespace-pre-wrap">
                        {JSON.stringify(res, null, 2)}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
}
