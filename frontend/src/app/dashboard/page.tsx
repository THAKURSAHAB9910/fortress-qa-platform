'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Sidebar } from '@/components/Sidebar';
import { apiFetch } from '@/lib/api';
import {
  TrendingUp,
  Users,
  ShieldCheck,
  CreditCard,
  ArrowUpRight,
  Download,
  PlusCircle,
  FileText
} from 'lucide-react';
import Link from 'next/link';

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading, tenantOverride } = useAuth();
  const [stats, setStats] = useState({
    customersCount: 0,
    totalBalance: 0,
    financialCount: 0,
    totalVolume: 0,
  });
  const [recentTransactions, setRecentTransactions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!loading && !user) {
      router.push('/login');
      return;
    }

    if (user) {
      fetchDashboardData();
    }
  }, [user, loading, tenantOverride]);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    try {
      const [custData, finData] = await Promise.all([
        apiFetch<{ customers: any[] }>('/customers', { tenantOverride: tenantOverride || undefined }),
        apiFetch<{ records: any[] }>('/financial-records', { tenantOverride: tenantOverride || undefined }),
      ]);

      const customers = custData.customers || [];
      const records = finData.records || [];

      const totalBalance = customers.reduce((sum, c) => sum + parseFloat(c.account_balance || '0'), 0);
      const totalVolume = records.reduce((sum, r) => sum + parseFloat(r.amount || '0'), 0);

      setStats({
        customersCount: customers.length,
        totalBalance,
        financialCount: records.length,
        totalVolume,
      });

      setRecentTransactions(records.slice(0, 5));
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  if (loading || !user) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-950">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-sky-500 border-t-transparent" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-950">
      <Sidebar />

      <main className="flex-1 p-8 overflow-y-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between pb-6 border-b border-slate-800 gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-3">
              Executive Dashboard
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-400 border border-emerald-500/20">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                RLS Enforced
              </span>
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Active Organization: <span className="font-semibold text-slate-200" data-testid="dashboard-org-name">{user.organizationName}</span>
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/reports"
              className="flex items-center gap-2 rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
            >
              <FileText className="h-4 w-4" />
              <span>Generate Report</span>
            </Link>
            <Link
              href="/financial"
              className="flex items-center gap-2 rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white shadow-lg shadow-sky-500/20 hover:bg-sky-400 transition-colors"
            >
              <PlusCircle className="h-4 w-4" />
              <span>New Transaction</span>
            </Link>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-6">
          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Volume</span>
              <div className="p-2 rounded-xl bg-sky-500/10 text-sky-400">
                <TrendingUp className="h-4 w-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-white mt-3" data-testid="kpi-total-volume">
              ${stats.totalVolume.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p className="text-xs text-slate-500 mt-1">Sum of recorded transactions</p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Managed Balance</span>
              <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
                <CreditCard className="h-4 w-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-white mt-3" data-testid="kpi-total-balance">
              ${stats.totalBalance.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p className="text-xs text-slate-500 mt-1">Total customer portfolio assets</p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Customers</span>
              <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
                <Users className="h-4 w-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-white mt-3" data-testid="kpi-customer-count">
              {stats.customersCount}
            </p>
            <p className="text-xs text-slate-500 mt-1">Tenant isolated accounts</p>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700 transition-all">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Security Engine</span>
              <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
                <ShieldCheck className="h-4 w-4" />
              </div>
            </div>
            <p className="text-2xl font-extrabold text-white mt-3">PostgreSQL RLS</p>
            <p className="text-xs text-emerald-400 mt-1 flex items-center gap-1 font-medium">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> 100% Zero Leakage
            </p>
          </div>
        </div>

        {/* Recent Transactions & Tenant Information */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
          {/* Transactions List */}
          <div className="lg:col-span-2 p-6 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <h2 className="text-base font-bold text-white">Recent Financial Transactions</h2>
              <Link href="/financial" className="text-xs text-sky-400 hover:underline flex items-center gap-1">
                View all <ArrowUpRight className="h-3 w-3" />
              </Link>
            </div>

            <div className="divide-y divide-slate-800/80 mt-2">
              {recentTransactions.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">No transactions recorded for this organization.</p>
              ) : (
                recentTransactions.map((tx) => (
                  <div key={tx.id} className="py-3.5 flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-white">{tx.reference_no}</span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                          {tx.type}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">{tx.customer_name || 'Direct Transaction'}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-white">
                        ${parseFloat(tx.amount).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </p>
                      <span className="text-[10px] text-emerald-400 font-semibold">{tx.status}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Tenant Security Blueprint */}
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between">
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-sky-400" />
                Isolation Blueprint
              </h2>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                Every query initiated from this session attaches a local session parameter:
              </p>
              <div className="mt-3 p-3 rounded-xl bg-slate-950 font-mono text-xs text-sky-300 border border-slate-800">
                SET LOCAL app.current_tenant_id = &apos;{user.organizationId || 'super_admin'}&apos;;
              </div>
              <p className="text-xs text-slate-400 mt-3 leading-relaxed">
                Even if an attacker tampers with IDs or parameters in the URL, PostgreSQL drops access at the query execution plan level!
              </p>
            </div>

            <div className="pt-4 border-t border-slate-800">
              <Link
                href="/security-lab"
                className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
              >
                Launch Vulnerability Lab
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
