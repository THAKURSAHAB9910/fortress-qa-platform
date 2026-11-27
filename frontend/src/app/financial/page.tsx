'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { Sidebar } from '@/components/Sidebar';
import { apiFetch } from '@/lib/api';
import { CreditCard, Download, Plus, AlertCircle, FileSpreadsheet } from 'lucide-react';

export default function FinancialPage() {
  const { user, tenantOverride } = useAuth();
  const [records, setRecords] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    referenceNo: '',
    type: 'INVOICE',
    amount: 0,
    currency: 'USD',
    status: 'COMPLETED',
    description: '',
  });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchRecords();
  }, [tenantOverride]);

  const fetchRecords = async () => {
    setIsLoading(true);
    try {
      const data = await apiFetch<any>('/financial-records', { tenantOverride: tenantOverride || undefined });
      setRecords(data.records || []);
    } catch (err: any) {
      setError(err.message || 'Failed to load financial records');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportCSV = () => {
    if (!records || records.length === 0) return;
    const headers = ['ID', 'Reference No', 'Type', 'Amount', 'Currency', 'Status', 'Description', 'Created At'];
    const rows = records.map(r => [
      r.id,
      r.reference_no,
      r.type,
      r.amount,
      r.currency,
      r.status,
      `"${(r.description || '').replace(/"/g, '""')}"`,
      r.created_at
    ]);
    const csvContent = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `financial_export_${user?.organizationName?.toLowerCase().replace(/\s+/g, '_') || 'ledger'}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCreateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      await apiFetch('/financial-records', {
        method: 'POST',
        body: JSON.stringify({
          ...formData,
          amount: parseFloat(formData.amount.toString()),
        }),
        tenantOverride: tenantOverride || undefined,
      });

      setModalOpen(false);
      setFormData({ referenceNo: '', type: 'INVOICE', amount: 0, currency: 'USD', status: 'COMPLETED', description: '' });
      fetchRecords();
    } catch (err: any) {
      setError(err.message || 'Failed to create financial transaction');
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
              Financial Ledgers & Transactions
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Encrypted transaction ledger under PostgreSQL RLS for <span className="text-slate-200 font-semibold">{user?.organizationName}</span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleExportCSV}
              data-testid="btn-export-csv"
              className="flex items-center gap-2 rounded-xl bg-slate-900 border border-slate-800 px-4 py-2.5 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <Download className="h-4 w-4" />
              <span>Export CSV</span>
            </button>

            <button
              onClick={() => setModalOpen(true)}
              disabled={isReadOnly}
              data-testid="btn-add-transaction"
              className="flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-sky-500/20 hover:bg-sky-400 transition-colors disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
              <span>{isReadOnly ? 'Read-Only (Locked)' : 'New Transaction'}</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="mt-6 flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            <AlertCircle className="h-5 w-5 text-red-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Ledger Table */}
        <div className="mt-6 rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
          <table className="w-full text-left text-sm" data-testid="table-financial-records">
            <thead className="bg-slate-950/60 border-b border-slate-800 text-xs uppercase font-semibold text-slate-400">
              <tr>
                <th className="px-6 py-4">Reference No</th>
                <th className="px-6 py-4">Transaction Type</th>
                <th className="px-6 py-4">Associated Entity</th>
                <th className="px-6 py-4">Amount (USD)</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Decrypting and loading tenant financial transactions...
                  </td>
                </tr>
              ) : records.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No transactions recorded for this organization.
                  </td>
                </tr>
              ) : (
                records.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-850 transition-colors" data-testid={`financial-row-${r.id}`}>
                    <td className="px-6 py-4 font-mono font-semibold text-white">{r.reference_no}</td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-0.5 rounded text-xs font-semibold bg-slate-800 text-slate-300">
                        {r.type}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-slate-300">{r.customer_name || 'Direct Allocation'}</td>
                    <td className="px-6 py-4 font-mono font-bold text-white">
                      ${parseFloat(r.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                        {r.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-400">
                      {new Date(r.transaction_date).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Modal: Add Transaction */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-800 p-6 shadow-2xl">
              <h2 className="text-lg font-bold text-white mb-4">Post Transaction to Ledger</h2>
              <form onSubmit={handleCreateRecord} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Reference Number</label>
                  <input
                    type="text"
                    required
                    data-testid="input-ref-no"
                    placeholder="e.g. APX-INV-2026-999"
                    value={formData.referenceNo}
                    onChange={(e) => setFormData({ ...formData, referenceNo: e.target.value })}
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Type</label>
                    <select
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                      className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white"
                    >
                      <option value="INVOICE">INVOICE</option>
                      <option value="PAYMENT">PAYMENT</option>
                      <option value="CREDIT_MEMO">CREDIT_MEMO</option>
                      <option value="DISBURSEMENT">DISBURSEMENT</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Amount ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      data-testid="input-amount"
                      value={formData.amount}
                      onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
                      className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Description / Memo</label>
                  <input
                    type="text"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    placeholder="Quarterly advisory settlement"
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white"
                  />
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
                    data-testid="btn-save-transaction"
                    className="px-4 py-2 rounded-xl bg-sky-500 text-xs font-semibold text-white hover:bg-sky-400"
                  >
                    Post Record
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
