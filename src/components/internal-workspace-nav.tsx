'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

type StaffRole = 'reviewer' | 'finance_manager' | 'administrator';

const links = [
  { href: '/review/control-tower', label: 'Control Tower', matches: (path: string) => path === '/review/control-tower' },
  { href: '/review', label: 'Review Queue', matches: (path: string) => path === '/review' || path.startsWith('/review/applications/') },
  { href: '/review/pending', label: 'Pending Reviews', matches: (path: string) => path === '/review/pending' },
  { href: '/review/meetings', label: 'Meetings', matches: (path: string) => path === '/review/meetings' },
  { href: '/review/leads', label: 'Leads', matches: (path: string) => path === '/review/leads' },
  { href: '/review/audit-logs', label: 'Audit Logs', matches: (path: string) => path === '/review/audit-logs' },
  { href: '/review/users', label: 'Users', matches: (path: string) => path === '/review/users' },
  { href: '/review/demo-data', label: 'Demo Data', matches: (path: string) => path === '/review/demo-data' },
  { href: '/review/diagnostics', label: 'Access Diagnostics', matches: (path: string) => path === '/review/diagnostics' },
];

export function InternalWorkspaceNav({ role }: { role: StaffRole }) {
  const pathname = usePathname();
  return <nav className="workspace-navigation internal-workspace-navigation" aria-label="Internal Workspace">
    <span className="workspace-navigation-title">Internal Workspace</span>
    <div className="review-nav">{links.filter(item => !['/review/control-tower', '/review/users', '/review/demo-data'].includes(item.href) || role === 'administrator').map(item => <Link key={item.href} className={item.matches(pathname) ? 'selected' : ''} href={item.href}>{item.label}</Link>)}</div>
  </nav>;
}
