'use client';

import Link from 'next/link';
import { ArrowUpRight, ClipboardList, FileText, History, Radio, ShieldCheck, Users } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { TowerPanel } from '@/components/executive-tower-charts';
import { applicationStatusLabel } from '@/lib/application-status';
import type { ExecutiveAnalytics } from '@/lib/executive-control-tower';

const activityTabs = [
  { key: 'applications', label: 'Applications', icon: ClipboardList, href: '/review' },
  { key: 'statuses', label: 'Status changes', icon: History, href: '/review' },
  { key: 'documents', label: 'Documents', icon: FileText, href: '/review' },
  { key: 'leads', label: 'Leads', icon: Users, href: '/review/leads' },
  { key: 'audit', label: 'Audit events', icon: ShieldCheck, href: '/review/audit-logs' },
] as const;

export function ExecutiveTowerActivity({ data }: { data: ExecutiveAnalytics }) {
  return <TowerPanel className="mt-5" title="Activity center" eyebrow="Latest portfolio signals" action={<Radio size={19} className="text-[var(--tower-teal)]"/>}>
    <Tabs defaultValue="applications"><div className="overflow-x-auto pb-2"><TabsList aria-label="Recent activity categories" className="h-auto w-max justify-start gap-1 rounded-2xl bg-[var(--paper)] p-1.5">{activityTabs.map(tab => <TabsTrigger key={tab.key} value={tab.key} className="gap-2 rounded-xl px-3 py-2.5 text-xs text-[var(--muted)] data-[state=active]:bg-white data-[state=active]:text-[var(--tower-teal)] data-[state=active]:shadow-sm focus-visible:ring-teal-600"><tab.icon size={14}/>{tab.label}</TabsTrigger>)}</TabsList></div>
      {activityTabs.map(tab => <TabsContent key={tab.key} value={tab.key} className="mt-3 focus-visible:ring-teal-600"><div className="mb-2 flex items-center justify-between gap-3"><h3 className="text-xs font-semibold text-[var(--navy)]">Recent {tab.label.toLowerCase()}</h3><Link href={tab.href} className="flex items-center gap-1 text-[10px] font-medium text-[var(--tower-teal)]">Open workspace <ArrowUpRight size={12}/></Link></div>{data.activity[tab.key].length ? <div className="divide-y divide-[var(--line)]">{data.activity[tab.key].map(item => <Link key={item.id} href={item.href} className="group flex items-start gap-3 rounded-xl px-2 py-4 transition-colors hover:bg-[var(--paper)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-teal-600 md:items-center"><span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-[var(--tower-teal)]"><tab.icon size={16}/></span><div className="min-w-0 flex-1"><p className="break-words text-xs font-semibold leading-relaxed text-[var(--navy)] group-hover:text-[var(--tower-teal)]">{item.title}</p><p className="mt-1 break-words text-[11px] leading-relaxed text-[var(--muted)]">{item.detail}</p><time dateTime={item.date} className="mt-1.5 block text-[10px] text-[var(--muted)] md:hidden">{new Date(item.date).toLocaleString()}</time></div><div className="hidden shrink-0 text-right md:block">{item.status && <span className={`mb-2 inline-flex rounded-full px-2.5 py-1 text-[10px] font-medium ${item.status === 'approved' ? 'bg-teal-50 text-teal-800' : item.status === 'rejected' ? 'bg-red-50 text-red-800' : 'bg-slate-100 text-slate-700'}`}>{applicationStatusLabel(item.status)}</span>}<time dateTime={item.date} className="block text-[10px] text-[var(--muted)]">{new Date(item.date).toLocaleString()}</time></div><ArrowUpRight size={14} className="shrink-0 text-[var(--muted)] group-hover:text-[var(--tower-teal)]"/></Link>)}</div> : <div className="flex min-h-40 flex-col items-center justify-center gap-3 rounded-2xl bg-[var(--paper)] p-6 text-center"><tab.icon size={25} className="text-[var(--tower-teal)]"/><p className="text-xs text-[var(--muted)]">No recent {tab.label.toLowerCase()} recorded.</p></div>}</TabsContent>)}
    </Tabs>
  </TowerPanel>;
}
