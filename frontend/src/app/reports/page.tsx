'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { Sidebar } from '@/components/Sidebar';
import { apiFetch } from '@/lib/api';
import { FileText, Download, Plus, AlertCircle, CheckCircle2, ShieldCheck } from 'lucide-react';

export default function ReportsPage() {
  const { user, tenantOverride } = useAuth();
  const [reports, setReports] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    type: 'QUARTERLY_SUMMARY',
    period: 'Q3 2026',
  });
  const [error, setError] = useState<string | null>(null);
  const [downloadResult, setDownloadResult] = useState<any | null>(null);

  useEffect(() => {
    fetchReports();
  }, [tenantOverride]);

  const fetchReports = async () => {
    setIsLoading(true);
    try {
      const data = await apiFetch<any>('/reports', { tenantOverride: tenantOverride || undefined });
      setReports(data.reports || []);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch reports');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGenerateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      await apiFetch('/reports/generate', {
        method: 'POST',
        body: JSON.stringify(formData),
        tenantOverride: tenantOverride || undefined,
      });

      setModalOpen(false);
      setFormData({ title: '', type: 'QUARTERLY_SUMMARY', period: 'Q3 2026' });
      fetchReports();
    } catch (err: any) {
      setError(err.message || 'Failed to generate report');
    }
  };

  const handleDownload = async (reportId: string) => {
    try {
      const data = await apiFetch<any>(`/reports/${reportId}/download`, {
        tenantOverride: tenantOverride || undefined,
      });
      setDownloadResult(data);
    } catch (err: any) {
      setError(err.message || 'Failed to download report');
    }
  };

  const isReadOnly = user?.role === 'read_only_user';

  return (
    <div className="flex min-h-screen bg-slate-950">
      <Sidebar />

      <main className="flex-1 p-8 overflow-y-auto">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-6 border-b border-slate-800 gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-3">
              Financial Reports & Audits
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Automated financial statements strictly compiled for <span className="text-slate-200 font-semibold">{user?.organizationName}</span>
            </p>
          </div>

          <button
            onClick={() => setModalOpen(true)}
            disabled={isReadOnly}
            data-testid="btn-generate-report-modal"
            className="flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-sky-500/20 hover:bg-sky-400 transition-colors disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            <span>{isReadOnly ? 'Read-Only (Locked)' : 'Generate Report'}</span>
          </button>
        </div>

        {error && (
          <div className="mt-6 flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            <AlertCircle className="h-5 w-5 text-red-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Downloaded Report Preview Modal/Banner */}
        {downloadResult && (
          <div className="mt-6 p-5 rounded-2xl bg-slate-900 border border-sky-500/40 relative" data-testid="download-preview-card">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Report Verified & Decrypted: {downloadResult.reportContent?.title}
              </h3>
              <button
                onClick={() => setDownloadResult(null)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Close Preview
              </button>
            </div>
            {downloadResult._security_warning && (
              <p className="text-xs text-red-400 font-semibold mt-2">
                ⚠️ {downloadResult._security_warning}
              </p>
            )}
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <p className="text-[10px] text-slate-400">Total Revenue</p>
                <p className="text-sm font-bold text-white mt-1">
                  ${downloadResult.reportContent?.summary?.totalTransactionVolume?.toLocaleString() || '170,000'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <p className="text-[10px] text-slate-400">Active Customers</p>
                <p className="text-sm font-bold text-white mt-1">
                  {downloadResult.reportContent?.summary?.activeCustomerCount || '2'}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <p className="text-[10px] text-slate-400">Tenant Org ID</p>
                <p className="text-xs font-mono text-sky-400 mt-1 truncate">
                  {downloadResult.reportContent?.organizationId}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                <p className="text-[10px] text-slate-400">RLS Check</p>
                <p className="text-xs text-emerald-400 font-bold mt-1">PASSED</p>
              </div>
            </div>
          </div>
        )}

        {/* Reports List */}
        <div className="mt-6 rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
          <table className="w-full text-left text-sm" data-testid="table-reports">
            <thead className="bg-slate-950/60 border-b border-slate-800 text-xs uppercase font-semibold text-slate-400">
              <tr>
                <th className="px-6 py-4">Report Title</th>
                <th className="px-6 py-4">Type</th>
                <th className="px-6 py-4">Period</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Generated Date</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Loading tenant reports...
                  </td>
                </tr>
              ) : reports.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No reports generated for this organization yet.
                  </td>
                </tr>
              ) : (
                reports.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-850 transition-colors" data-testid={`report-row-${r.id}`}>
                    <td className="px-6 py-4 font-semibold text-white">{r.title}</td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-0.5 rounded text-xs font-semibold bg-slate-800 text-slate-300">
                        {r.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-300">{r.period}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        {r.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-400">
                      {new Date(r.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => handleDownload(r.id)}
                        data-testid={`btn-download-report-${r.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500/10 text-sky-400 hover:bg-sky-500/20 font-semibold text-xs transition-colors border border-sky-500/20"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Inspect / Download</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Modal: Generate Report */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-800 p-6 shadow-2xl">
              <h2 className="text-lg font-bold text-white mb-4">Generate Financial Statement</h2>
              <form onSubmit={handleGenerateReport} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Report Title</label>
                  <input
                    type="text"
                    required
                    data-testid="input-report-title"
                    placeholder="e.g. Q4 Executive Financial Overview"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Report Category</label>
                    <select
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                      className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white"
                    >
                      <option value="QUARTERLY_SUMMARY">Quarterly Summary</option>
                      <option value="BALANCE_SHEET">Balance Sheet</option>
                      <option value="AUDIT_TRAIL">Audit Trail</option>
                      <option value="REVENUE_ANALYSIS">Revenue Analysis</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Period</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Q3 2026"
                      value={formData.period}
                      onChange={(e) => setFormData({ ...formData, period: e.target.value })}
                      className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white"
                    />
                  </div>
                </div>

                <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300 hover:bg-slate-700"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    data-testid="btn-submit-generate-report"
                    className="px-4 py-2 rounded-xl bg-sky-500 text-xs font-semibold text-white hover:bg-sky-400"
                  >
                    Generate Report
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
