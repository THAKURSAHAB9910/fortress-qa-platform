'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { Sidebar } from '@/components/Sidebar';
import { apiFetch } from '@/lib/api';
import { History, ShieldCheck, RefreshCw } from 'lucide-react';

export default function AuditPage() {
  const { user, tenantOverride } = useAuth();
  const [logs, setLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchLogs();
  }, [tenantOverride]);

  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      const data = await apiFetch<any>('/audit-logs', { tenantOverride: tenantOverride || undefined });
      setLogs(data.auditLogs || []);
    } catch (err) {
      console.error('Failed to load audit logs:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const getActionBadgeColor = (action: string) => {
    if (action.includes('LOGIN')) return 'bg-sky-500/10 text-sky-400 border-sky-500/20';
    if (action.includes('CREATED') || action.includes('INITIALIZED')) return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    if (action.includes('INJECTION') || action.includes('BLOCKED')) return 'bg-red-500/10 text-red-400 border-red-500/20';
    if (action.includes('ROLE')) return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
    return 'bg-slate-800 text-slate-300 border-slate-700';
  };

  return (
    <div className="flex min-h-screen bg-slate-950">
      <Sidebar />

      <main className="flex-1 p-8 overflow-y-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-6 border-b border-slate-800 gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-3">
              Immutable Security Audit Trail
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Tamper-evident activity logs bounded by PostgreSQL RLS for <span className="text-slate-200 font-semibold">{user?.organizationName}</span>
            </p>
          </div>

          <button
            onClick={fetchLogs}
            className="flex items-center gap-2 rounded-xl bg-slate-900 border border-slate-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh Logs</span>
          </button>
        </div>

        {/* Audit Logs Table */}
        <div className="mt-6 rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
          <table className="w-full text-left text-sm" data-testid="table-audit-logs">
            <thead className="bg-slate-950/60 border-b border-slate-800 text-xs uppercase font-semibold text-slate-400">
              <tr>
                <th className="px-6 py-4">Timestamp</th>
                <th className="px-6 py-4">Security Action</th>
                <th className="px-6 py-4">Actor</th>
                <th className="px-6 py-4">Entity</th>
                <th className="px-6 py-4">Client IP</th>
                <th className="px-6 py-4">Context Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Querying audit repository...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No audit records recorded yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-850 transition-colors">
                    <td className="px-6 py-4 font-mono text-xs text-slate-400">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-block px-2.5 py-0.5 rounded text-xs font-bold border ${getActionBadgeColor(log.action)}`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-white font-medium">{log.user_email || 'System Daemon'}</td>
                    <td className="px-6 py-4 text-slate-300 uppercase text-xs font-semibold">{log.entity_type}</td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-500">{log.ip_address || '127.0.0.1'}</td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-400 max-w-xs truncate">
                      {typeof log.details === 'object' ? JSON.stringify(log.details) : log.details}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
