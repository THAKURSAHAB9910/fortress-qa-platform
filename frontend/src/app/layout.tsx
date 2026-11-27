import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/lib/auth-context';

export const metadata: Metadata = {
  title: 'FORTRESS QA — Multi-Tenant Financial Security Platform',
  description: 'Enterprise multi-tenant financial SaaS platform with PostgreSQL Row-Level Security and comprehensive security test automation architecture.',
  authors: [{ name: 'Vishesh', url: 'https://github.com/thakursahab9910' }],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-slate-100 antialiased selection:bg-sky-500 selection:text-white">
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
