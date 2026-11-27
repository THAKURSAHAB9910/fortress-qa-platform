'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { ShieldCheck, Lock, Mail, ArrowRight, AlertCircle, Building2, UserCircle } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('admin@apexcapital.com');
  const [password, setPassword] = useState('ApexPassword123!');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      await login(email, password);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickLogin = (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setError(null);
  };

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100">
      {/* Left side: Branding & Security Architecture */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 bg-gradient-to-br from-slate-900 via-slate-950 to-sky-950 border-r border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500/10 border border-sky-500/30 text-sky-400 shadow-lg shadow-sky-500/10">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              FORTRESS <span className="text-sky-400">QA</span>
            </h1>
            <p className="text-xs text-slate-400">Multi-Tenant Security & Reliability Platform</p>
          </div>
        </div>

        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-sky-500/10 px-3 py-1 text-xs font-semibold text-sky-400 border border-sky-500/20">
            <span className="h-1.5 w-1.5 rounded-full bg-sky-400 animate-pulse" />
            PostgreSQL Row-Level Security (RLS) Active
          </div>
          <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
            Zero Data Leakage Across Financial Tenants.
          </h2>
          <p className="text-slate-400 text-sm leading-relaxed max-w-lg">
            Built as an end-to-end SDET verification platform simulating enterprise financial SaaS multi-tenancy.
            Enforces strict database-level isolation, RBAC hierarchies, and automated attack resilience against IDOR,
            Privilege Escalation, and Cross-Tenant Exfiltration.
          </p>

          <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-800/60">
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
              <p className="text-xs text-slate-400 font-medium">Tenant Isolation</p>
              <p className="text-lg font-bold text-sky-400 mt-1">PostgreSQL RLS</p>
              <p className="text-xs text-slate-500 mt-1">Kernel-level isolation</p>
            </div>
            <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-800">
              <p className="text-xs text-slate-400 font-medium">Test Automation</p>
              <p className="text-lg font-bold text-emerald-400 mt-1">Playwright + Vitest</p>
              <p className="text-xs text-slate-500 mt-1">UI, API & Security Suites</p>
            </div>
          </div>
        </div>

        <div className="text-xs text-slate-500">
          Designed & Built by <span className="text-slate-300 font-semibold">Vishesh</span> • QA Automation Engineer / SDET Portfolio
        </div>
      </div>

      {/* Right side: Login Form & Demo Presets */}
      <div className="flex flex-1 flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8">
            <h2 className="text-2xl font-bold tracking-tight text-white">Sign in to your organization</h2>
            <p className="mt-2 text-sm text-slate-400">
              Select a demo profile below or enter credentials to access your tenant workspace.
            </p>
          </div>

          {error && (
            <div className="mb-6 flex items-start gap-3 rounded-xl bg-red-500/10 border border-red-500/30 p-4 text-sm text-red-300" data-testid="login-error-banner">
              <AlertCircle className="h-5 w-5 flex-shrink-0 text-red-400 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Corporate Email</label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
                  <Mail className="h-4 w-4" />
                </div>
                <input
                  type="email"
                  required
                  data-testid="input-email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-800 pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 transition-colors"
                  placeholder="name@organization.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Password</label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  type="password"
                  required
                  data-testid="input-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-800 pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 transition-colors"
                  placeholder="••••••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              data-testid="btn-login-submit"
              className="w-full mt-2 flex items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-sky-500/25 hover:bg-sky-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:ring-offset-2 focus:ring-offset-slate-950 transition-all disabled:opacity-50"
            >
              {isLoading ? 'Verifying Credentials...' : 'Authenticate & Enter Workspace'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Quick Login Presets for SDET Testing */}
          <div className="mt-8 pt-6 border-t border-slate-800/80">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
              One-Click SDET Test Profiles
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleQuickLogin('admin@apexcapital.com', 'ApexPassword123!')}
                className="flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 hover:border-sky-500/50 hover:bg-slate-850 text-left transition-colors"
                data-testid="quick-login-apex-admin"
              >
                <Building2 className="h-4 w-4 text-sky-400 flex-shrink-0" />
                <div className="truncate">
                  <p className="text-xs font-semibold text-white truncate">Apex Admin</p>
                  <p className="text-[10px] text-slate-400 truncate">Org A • Org Admin</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('admin@beaconglobal.com', 'BeaconPassword123!')}
                className="flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 hover:border-emerald-500/50 hover:bg-slate-850 text-left transition-colors"
                data-testid="quick-login-beacon-admin"
              >
                <Building2 className="h-4 w-4 text-emerald-400 flex-shrink-0" />
                <div className="truncate">
                  <p className="text-xs font-semibold text-white truncate">Beacon Admin</p>
                  <p className="text-[10px] text-slate-400 truncate">Org B • Org Admin</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('auditor@apexcapital.com', 'ApexAuditor123!')}
                className="flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 hover:border-amber-500/50 hover:bg-slate-850 text-left transition-colors"
                data-testid="quick-login-apex-auditor"
              >
                <UserCircle className="h-4 w-4 text-amber-400 flex-shrink-0" />
                <div className="truncate">
                  <p className="text-xs font-semibold text-white truncate">Apex Auditor</p>
                  <p className="text-[10px] text-slate-400 truncate">Org A • Read-Only</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleQuickLogin('superadmin@fortressqa.dev', 'SuperPassword123!')}
                className="flex items-center gap-2.5 p-2.5 rounded-lg bg-slate-900/70 border border-slate-800 hover:border-purple-500/50 hover:bg-slate-850 text-left transition-colors"
                data-testid="quick-login-super-admin"
              >
                <ShieldCheck className="h-4 w-4 text-purple-400 flex-shrink-0" />
                <div className="truncate">
                  <p className="text-xs font-semibold text-white truncate">Super Admin</p>
                  <p className="text-[10px] text-slate-400 truncate">Global • All Tenants</p>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
