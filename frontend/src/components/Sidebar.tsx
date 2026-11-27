'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  FileSpreadsheet,
  UserCog,
  History,
  ShieldAlert,
  Bot,
  LogOut,
  Building,
  ShieldCheck
} from 'lucide-react';
import { AIAssistantModal } from './AIAssistantModal';

export function Sidebar() {
  const pathname = usePathname();
  const { user, logout, tenantOverride, setTenantOverride } = useAuth();
  const [aiModalOpen, setAiModalOpen] = useState(false);

  const navItems = [
    { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
    { label: 'Customers', href: '/customers', icon: Users },
    { label: 'Financials', href: '/financial', icon: CreditCard },
    { label: 'Reports & Export', href: '/reports', icon: FileSpreadsheet },
    { label: 'User Roles', href: '/users', icon: UserCog },
    { label: 'Audit Trail', href: '/audit', icon: History },
    { label: 'Security Lab', href: '/security-lab', icon: ShieldAlert, badge: 'Attacks' },
  ];

  const getRoleBadgeColor = (role?: string) => {
    switch (role) {
      case 'super_admin':
        return 'bg-purple-500/20 text-purple-300 border-purple-500/30';
      case 'org_admin':
        return 'bg-sky-500/20 text-sky-300 border-sky-500/30';
      case 'standard_user':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
      case 'read_only_user':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
      default:
        return 'bg-slate-500/20 text-slate-300 border-slate-500/30';
    }
  };

  return (
    <>
      <aside className="w-64 flex-shrink-0 flex flex-col justify-between bg-slate-900 border-r border-slate-800 h-screen sticky top-0">
        <div>
          {/* Brand */}
          <div className="p-6 border-b border-slate-800">
            <Link href="/dashboard" className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 border border-sky-500/30 text-sky-400">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <span className="text-lg font-bold text-white tracking-tight flex items-center gap-1.5">
                  FORTRESS <span className="text-sky-400 font-extrabold">QA</span>
                </span>
                <span className="text-[10px] text-slate-400 block tracking-wider uppercase font-medium">
                  Multi-Tenant Platform
                </span>
              </div>
            </Link>

            {/* Tenant Badge */}
            <div className="mt-4 p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-2.5" data-testid="tenant-badge">
              <Building className="h-4 w-4 text-sky-400 flex-shrink-0" />
              <div className="truncate flex-1">
                <p className="text-[10px] text-slate-400 uppercase font-semibold">Active Tenant</p>
                <p className="text-xs font-bold text-white truncate" data-testid="active-tenant-name">
                  {tenantOverride
                    ? (tenantOverride === 'a0000000-0000-0000-0000-000000000001' ? 'Apex Capital (Override)' : 'Beacon Global (Override)')
                    : user?.organizationName || 'Global Platform'}
                </p>
              </div>
            </div>

            {/* Super Admin Tenant Switcher */}
            {user?.role === 'super_admin' && (
              <div className="mt-2 flex gap-1">
                <button
                  onClick={() => setTenantOverride('a0000000-0000-0000-0000-000000000001')}
                  className={`flex-1 py-1 px-1.5 text-[10px] font-semibold rounded border transition-colors ${
                    tenantOverride === 'a0000000-0000-0000-0000-000000000001'
                      ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                      : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                  }`}
                >
                  Org A
                </button>
                <button
                  onClick={() => setTenantOverride('b0000000-0000-0000-0000-000000000002')}
                  className={`flex-1 py-1 px-1.5 text-[10px] font-semibold rounded border transition-colors ${
                    tenantOverride === 'b0000000-0000-0000-0000-000000000002'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                      : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                  }`}
                >
                  Org B
                </button>
                <button
                  onClick={() => setTenantOverride(null)}
                  className={`py-1 px-1.5 text-[10px] font-semibold rounded border transition-colors ${
                    !tenantOverride
                      ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                      : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                  }`}
                >
                  Global
                </button>
              </div>
            )}
          </div>

          {/* Navigation */}
          <nav className="p-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-sky-500 text-white shadow-lg shadow-sky-500/20 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="h-4 w-4 flex-shrink-0" />
                    <span>{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className="rounded-md bg-red-500/20 px-1.5 py-0.5 text-[10px] font-bold text-red-300 border border-red-500/30">
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Bottom controls & profile */}
        <div className="p-4 border-t border-slate-800 space-y-3">
          {/* AI Advisor Button */}
          <button
            onClick={() => setAiModalOpen(true)}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-purple-500/10 border border-purple-500/30 px-3 py-2 text-xs font-semibold text-purple-300 hover:bg-purple-500/20 transition-all"
            data-testid="btn-open-ai-assistant"
          >
            <Bot className="h-4 w-4 text-purple-400" />
            <span>AI Financial Advisor</span>
          </button>

          {/* User profile & Logout */}
          <div className="pt-2 flex items-center justify-between">
            <div className="truncate mr-2">
              <p className="text-xs font-bold text-white truncate" data-testid="user-full-name">{user?.fullName}</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-bold border uppercase ${getRoleBadgeColor(user?.role)}`} data-testid="user-role-badge">
                  {user?.role?.replace('_', ' ')}
                </span>
              </div>
            </div>
            <button
              onClick={logout}
              title="Logout"
              data-testid="btn-logout"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <AIAssistantModal isOpen={aiModalOpen} onClose={() => setAiModalOpen(false)} />
    </>
  );
}
