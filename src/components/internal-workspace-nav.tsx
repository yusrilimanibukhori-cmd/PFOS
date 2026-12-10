'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { InternalRole } from '@/lib/internal-roles';
import { LanguageSelector } from '@/components/language-selector';
import { useLanguage } from '@/components/language-provider';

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
  const { t } = useLanguage();
  const links = role === 'super_admin' ? [...operationalLinks, ...adminLinks] : operationalLinks;
  const labels: Record<string, string> = { Dashboard: t('dashboard'), Applications: t('applications'), Companies: t('companies'), Projects: t('projects'), 'Capital Introducers': t('navIntroducer'), Documents: t('documents'), Meetings: t('meetings'), Leads: t('leads'), Notifications: t('notifications'), 'Control Tower': t('controlTower'), Users: t('users'), Roles: t('roles'), 'Audit Logs': t('auditLogs'), Settings: t('settings') };
  return <nav className="workspace-navigation internal-workspace-navigation" aria-label={t('internalWorkspace')}>
    <span className="workspace-navigation-title">{t('internalWorkspace')}</span><LanguageSelector/>
    <div className="review-nav">{links.map(([href, label]) => {
      const selected = pathname === href || (href === '/review/applications' && (pathname.startsWith(`${href}/`) || pathname === '/review/pending'));
      return <Link key={href} className={selected ? 'selected' : ''} aria-current={selected ? 'page' : undefined} href={href}>{labels[label] ?? label}</Link>;
    })}</div>
  </nav>;
}
