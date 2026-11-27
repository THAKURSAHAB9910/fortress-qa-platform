'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { Sidebar } from '@/components/Sidebar';
import { apiFetch } from '@/lib/api';
import { Users, Plus, AlertCircle, CheckCircle2, ShieldAlert } from 'lucide-react';

export default function CustomersPage() {
  const { user, tenantOverride } = useAuth();
  const [customers, setCustomers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    industry: '',
    account_balance: 0,
    risk_score: 20,
    status: 'ACTIVE',
  });
  const [error, setError] = useState<string | null>(null);
  const [securityWarning, setSecurityWarning] = useState<string | null>(null);

  useEffect(() => {
    fetchCustomers();
  }, [tenantOverride]);

  const fetchCustomers = async () => {
    setIsLoading(true);
    setSecurityWarning(null);
    try {
      const data = await apiFetch<any>('/customers', { tenantOverride: tenantOverride || undefined });
      setCustomers(data.customers || []);
      if (data._security_warning) {
        setSecurityWarning(data._security_warning);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to fetch customers');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    try {
      await apiFetch('/customers', {
        method: 'POST',
        body: JSON.stringify({
          ...formData,
          account_balance: parseFloat(formData.account_balance.toString()),
          risk_score: parseInt(formData.risk_score.toString(), 10),
        }),
        tenantOverride: tenantOverride || undefined,
      });

      setModalOpen(false);
      setFormData({ name: '', email: '', industry: '', account_balance: 0, risk_score: 20, status: 'ACTIVE' });
      fetchCustomers();
    } catch (err: any) {
      setError(err.message || 'Failed to create customer');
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
              Customer Accounts
              <span className="text-xs font-semibold px-2 py-0.5 rounded bg-sky-500/10 text-sky-400 border border-sky-500/20">
                PostgreSQL RLS Filtered
              </span>
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Customer directory strictly isolated to <span className="text-slate-200 font-semibold">{user?.organizationName}</span>
            </p>
          </div>

          <button
            onClick={() => setModalOpen(true)}
            disabled={isReadOnly}
            data-testid="btn-add-customer"
            className="flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-sky-500/20 hover:bg-sky-400 transition-colors disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            <span>{isReadOnly ? 'Read-Only (Creation Blocked)' : 'Add New Customer'}</span>
          </button>
        </div>

        {securityWarning && (
          <div className="mt-6 flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            <ShieldAlert className="h-5 w-5 text-red-400 flex-shrink-0" />
            <span>{securityWarning}</span>
          </div>
        )}

        {error && (
          <div className="mt-6 flex items-center gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
            <AlertCircle className="h-5 w-5 text-red-400 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Customer Table */}
        <div className="mt-6 rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
          <table className="w-full text-left text-sm" data-testid="table-customers">
            <thead className="bg-slate-950/60 border-b border-slate-800 text-xs uppercase font-semibold text-slate-400">
              <tr>
                <th className="px-6 py-4">Customer Name</th>
                <th className="px-6 py-4">Corporate Email</th>
                <th className="px-6 py-4">Industry</th>
                <th className="px-6 py-4">Account Balance</th>
                <th className="px-6 py-4">Risk Score</th>
                <th className="px-6 py-4">Tenant Org ID</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Loading tenant customer records...
                  </td>
                </tr>
              ) : customers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    No customers found for this organization.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-850 transition-colors" data-testid={`customer-row-${c.id}`}>
                    <td className="px-6 py-4 font-semibold text-white">{c.name}</td>
                    <td className="px-6 py-4 text-slate-300">{c.email}</td>
                    <td className="px-6 py-4 text-slate-400">{c.industry}</td>
                    <td className="px-6 py-4 font-mono font-bold text-emerald-400">
                      ${parseFloat(c.account_balance).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-0.5 rounded text-xs font-semibold ${
                        c.risk_score < 25 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
                      }`}>
                        {c.risk_score} / 100
                      </span>
                    </td>
                    <td className="px-6 py-4 font-mono text-xs text-slate-500">
                      {c.organization_id}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Modal: Add Customer */}
        {modalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
            <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-800 p-6 shadow-2xl">
              <h2 className="text-lg font-bold text-white mb-4">Add Customer to Organization</h2>
              <form onSubmit={handleCreateCustomer} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Company / Customer Name</label>
                  <input
                    type="text"
                    required
                    data-testid="input-customer-name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Contact Email</label>
                  <input
                    type="email"
                    required
                    data-testid="input-customer-email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Industry</label>
                  <input
                    type="text"
                    required
                    data-testid="input-customer-industry"
                    value={formData.industry}
                    onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Account Balance ($)</label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      data-testid="input-customer-balance"
                      value={formData.account_balance}
                      onChange={(e) => setFormData({ ...formData, account_balance: parseFloat(e.target.value) || 0 })}
                      className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Risk Score (0-100)</label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      required
                      data-testid="input-customer-risk"
                      value={formData.risk_score}
                      onChange={(e) => setFormData({ ...formData, risk_score: parseInt(e.target.value) || 0 })}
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
                    data-testid="btn-save-customer"
                    className="px-4 py-2 rounded-xl bg-sky-500 text-xs font-semibold text-white hover:bg-sky-400"
                  >
                    Save Customer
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
