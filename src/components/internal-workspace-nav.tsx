'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { InternalRole } from '@/lib/internal-roles';

const operationalLinks = [
  ['/review', 'Dashboard'],
  ['/review/applications', 'Applications'],
  ['/review/companies', 'Companies'],
  ['/review/projects', 'Projects'],
  ['/review/capital-introducers', 'Capital Introducers'],
  ['/review/documents', 'Documents'],
  ['/review/meetings', 'Meetings'],
  ['/review/leads', 'Leads'],
  ['/review/notifications', 'Notifications'],
];

const adminLinks = [
  ['/review/control-tower', 'Control Tower'],
  ['/review/users', 'Users'],
  ['/review/roles', 'Roles'],
  ['/review/audit-logs', 'Audit Logs'],
  ['/review/demo-data', 'Demo Data'],
  ['/review/settings', 'Settings'],
];

export function InternalWorkspaceNav({ role }: { role: InternalRole }) {
  const pathname = usePathname();
  const links = role === 'super_admin' ? [...operationalLinks, ...adminLinks] : operationalLinks;
  return <nav className="workspace-navigation internal-workspace-navigation" aria-label="Internal Workspace">
    <span className="workspace-navigation-title">Internal Workspace</span>
    <div className="review-nav">{links.map(([href, label]) => {
      const selected = pathname === href || (href === '/review/applications' && (pathname.startsWith(`${href}/`) || pathname === '/review/pending'));
      return <Link key={href} className={selected ? 'selected' : ''} aria-current={selected ? 'page' : undefined} href={href}>{label}</Link>;
    })}</div>
  </nav>;
}
