'use client';

import { useState } from 'react';
import { ArrowDown, ArrowUp, Search } from 'lucide-react';
import type { DemoRecord } from '@/lib/demo-data';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

type SortField = 'status' | 'company' | 'industry' | 'funding' | 'updated';
const statusStyles: Record<string, string> = {
  submitted: 'border-blue-200 bg-blue-50 text-blue-800',
  preliminary_review: 'border-sky-200 bg-sky-50 text-sky-800',
  document_verification: 'border-cyan-200 bg-cyan-50 text-cyan-800',
  readiness_assessment: 'border-teal-200 bg-teal-50 text-teal-800',
  management_review: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  meeting_scheduled: 'border-violet-200 bg-violet-50 text-violet-800',
  due_diligence: 'border-purple-200 bg-purple-50 text-purple-800',
  funding_consideration: 'border-fuchsia-200 bg-fuchsia-50 text-fuchsia-800',
  approved: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  rejected: 'border-red-200 bg-red-50 text-red-800',
  on_hold: 'border-amber-200 bg-amber-50 text-amber-900',
};
const statusOrder = Object.keys(statusStyles);
const statusLabel = (value: string) => value.replaceAll('_', ' ').replace(/\b\w/g, letter => letter.toUpperCase());

export function DemoStatusBadge({ status }: { status: string }) {
  return <Badge variant="outline" className={`whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-medium ${statusStyles[status] ?? 'border-slate-200 bg-slate-50 text-slate-800'}`}>{statusLabel(status)}</Badge>;
}

function FilterSelect({ value, onChange, name, options }: { value: string; onChange: (value: string) => void; name: string; options: { value: string; label: string }[] }) {
  return <Select value={value} onValueChange={onChange}><SelectTrigger aria-label={name} className="h-10 rounded-xl border-[var(--line)] bg-white text-xs text-[var(--ink)]"><SelectValue/></SelectTrigger><SelectContent className="max-h-72 rounded-xl border-[var(--line)] bg-white text-[var(--ink)]"><SelectItem value="all">All {name.toLowerCase()}</SelectItem>{options.map(option => <SelectItem className="rounded-lg text-xs focus:bg-amber-50 focus:text-[var(--ink)]" key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent></Select>;
}

export function DemoApplicationsTable({ records }: { records: DemoRecord[] }) {
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [companyFilter, setCompanyFilter] = useState('all');
  const [industryFilter, setIndustryFilter] = useState('all');
  const [sort, setSort] = useState<SortField>('updated');
  const [direction, setDirection] = useState<'asc' | 'desc'>('desc');
  const companies = new Map(records.filter(row => row.entity_type === 'companies').map(row => [row.record_data.record_key, row.record_data]));
  const projects = new Map(records.filter(row => row.entity_type === 'projects').map(row => [row.record_data.record_key, row.record_data]));
  const introducers = new Map(records.filter(row => row.entity_type === 'capital_introducers').map(row => [row.record_data.record_key, row.record_data]));
  const applications = records.filter(row => row.entity_type === 'applications').map(({ record_data: app }) => {
    const company = companies.get(app.company_key);
    const project = projects.get(app.project_key);
    const introducer = introducers.get(app.introducer_key);
    const funding = project?.funding_requirement ?? app.funding_requirement;
    const updated = app.updated_at ?? app.created_at;
    const amount = funding ? Number(funding.replace(/[^\d.]/g, '')) : null;
    return { key: app.record_key, number: app.application_number, company: company?.company_name ?? app.company ?? 'Company unavailable', project: project?.project_name ?? app.project ?? 'Project unavailable', introducer: introducer?.name ?? app.capital_introducer ?? 'Not assigned', industry: company?.industry ?? 'Industry unavailable', funding, amount: amount !== null && Number.isFinite(amount) ? amount : null, status: app.status, updated, updatedTime: updated ? Date.parse(updated) : NaN, usesCreationDate: !app.updated_at };
  });
  const companyOptions = [...new Set(applications.map(app => app.company))].sort().map(value => ({ value, label: value }));
  const industryOptions = [...new Set(applications.map(app => app.industry))].sort().map(value => ({ value, label: value }));
  const statusOptions = statusOrder.filter(status => applications.some(app => app.status === status)).map(value => ({ value, label: statusLabel(value) }));
  const search = query.trim().toLowerCase();
  const filtered = applications.filter(app => (statusFilter === 'all' || app.status === statusFilter) && (companyFilter === 'all' || app.company === companyFilter) && (industryFilter === 'all' || app.industry === industryFilter) && [app.number, app.company, app.project, app.introducer, app.industry, app.funding, statusLabel(app.status)].join(' ').toLowerCase().includes(search));
  const rows = [...filtered].sort((a, b) => {
    let result = 0;
    if (sort === 'funding') {
      if (a.amount === null || b.amount === null) return a.amount === b.amount ? a.number.localeCompare(b.number) : a.amount === null ? 1 : -1;
      result = a.amount - b.amount;
    } else if (sort === 'updated') {
      const aValid = Number.isFinite(a.updatedTime), bValid = Number.isFinite(b.updatedTime);
      if (!aValid || !bValid) return aValid === bValid ? a.number.localeCompare(b.number) : aValid ? -1 : 1;
      result = a.updatedTime - b.updatedTime;
    } else if (sort === 'status') result = statusOrder.indexOf(a.status) - statusOrder.indexOf(b.status);
    else result = a[sort].localeCompare(b[sort]);
    return (direction === 'asc' ? result : -result) || a.number.localeCompare(b.number, undefined, { numeric: true });
  });

  function changeSort(field: SortField) {
    if (sort === field) setDirection(direction === 'asc' ? 'desc' : 'asc');
    else { setSort(field); setDirection(field === 'funding' || field === 'updated' ? 'desc' : 'asc'); }
  }
  function sortHeading(field: SortField, label: string) {
    return <button className="flex items-center gap-1 whitespace-nowrap py-2 text-xs font-semibold text-[var(--ink)]" onClick={() => changeSort(field)}>{label}{sort === field && (direction === 'asc' ? <ArrowUp size={13}/> : <ArrowDown size={13}/>)}</button>;
  }
  const activeFilters = !!query || statusFilter !== 'all' || companyFilter !== 'all' || industryFilter !== 'all';
  return <section className="mb-6 overflow-hidden rounded-2xl border border-[var(--line)] bg-white">
    <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] p-4"><div><h3 className="font-semibold text-[var(--navy)]">Applications</h3><p className="mt-1 text-xs text-[var(--muted)]">Company, project, and introducer details at a glance.</p></div><Badge variant="outline" className="rounded-full border-amber-200 bg-amber-100 px-3 py-1 text-[10px] text-amber-900">DEMO DATA</Badge></div>
    <div className="space-y-3 border-b border-[var(--line)] bg-[var(--paper)] p-4">
      <div className="relative"><Search className="absolute left-3 top-3 text-[var(--muted)]" size={16}/><Input aria-label="Search applications" className="h-10 rounded-xl border-[var(--line)] bg-white pl-9 text-sm text-[var(--ink)] placeholder:text-[var(--muted)]" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search application, company, project, introducer, or industry…"/></div>
      <div className="grid gap-2 sm:grid-cols-3"><FilterSelect name="Statuses" value={statusFilter} onChange={setStatusFilter} options={statusOptions}/><FilterSelect name="Companies" value={companyFilter} onChange={setCompanyFilter} options={companyOptions}/><FilterSelect name="Industries" value={industryFilter} onChange={setIndustryFilter} options={industryOptions}/></div>
      <div className="flex flex-wrap items-center gap-2"><span className="text-xs text-[var(--muted)]">Sort by</span><Select value={sort} onValueChange={value => setSort(value as SortField)}><SelectTrigger aria-label="Sort applications by" className="h-9 w-40 rounded-xl border-[var(--line)] bg-white text-xs text-[var(--ink)]"><SelectValue/></SelectTrigger><SelectContent className="rounded-xl bg-white text-[var(--ink)]">{[['status', 'Status'], ['company', 'Company'], ['industry', 'Industry'], ['funding', 'Funding Amount'], ['updated', 'Last Updated']].map(([value, label]) => <SelectItem className="text-xs focus:bg-amber-50 focus:text-[var(--ink)]" value={value} key={value}>{label}</SelectItem>)}</SelectContent></Select><Button variant="outline" className="h-9 rounded-xl border-[var(--line)] bg-white text-xs text-[var(--ink)] hover:bg-amber-50" onClick={() => setDirection(direction === 'asc' ? 'desc' : 'asc')}>{direction === 'asc' ? <ArrowUp size={14}/> : <ArrowDown size={14}/>} {direction === 'asc' ? 'Ascending' : 'Descending'}</Button><span role="status" className="text-xs text-[var(--muted)]">{rows.length} of {applications.length} applications</span>{activeFilters && <Button variant="ghost" className="h-9 rounded-xl text-xs text-[var(--navy)] hover:bg-amber-100" onClick={() => { setQuery(''); setStatusFilter('all'); setCompanyFilter('all'); setIndustryFilter('all'); }}>Clear filters</Button>}</div>
    </div>
    <Table className="text-xs"><TableHeader className="bg-[var(--paper)]"><TableRow><TableHead className="whitespace-nowrap text-[var(--ink)]">Application Number</TableHead><TableHead aria-sort={sort === 'company' ? direction === 'asc' ? 'ascending' : 'descending' : 'none'}>{sortHeading('company', 'Company Name')}</TableHead><TableHead className="whitespace-nowrap text-[var(--ink)]">Project Name</TableHead><TableHead className="whitespace-nowrap text-[var(--ink)]">Capital Introducer Name</TableHead><TableHead aria-sort={sort === 'industry' ? direction === 'asc' ? 'ascending' : 'descending' : 'none'}>{sortHeading('industry', 'Industry')}</TableHead><TableHead aria-sort={sort === 'funding' ? direction === 'asc' ? 'ascending' : 'descending' : 'none'}>{sortHeading('funding', 'Funding Amount')}</TableHead><TableHead aria-sort={sort === 'status' ? direction === 'asc' ? 'ascending' : 'descending' : 'none'}>{sortHeading('status', 'Current Status')}</TableHead><TableHead aria-sort={sort === 'updated' ? direction === 'asc' ? 'ascending' : 'descending' : 'none'}>{sortHeading('updated', 'Last Updated')}</TableHead></TableRow></TableHeader><TableBody>{rows.length ? rows.map(app => <TableRow key={app.key} className="hover:bg-amber-50/50"><TableCell className="min-w-36 font-semibold text-[var(--navy)]">{app.number}</TableCell><TableCell className="min-w-44 text-[var(--ink)]">{app.company}</TableCell><TableCell className="min-w-44 text-[var(--ink)]">{app.project}</TableCell><TableCell className="min-w-32 text-[var(--ink)]">{app.introducer}</TableCell><TableCell className="min-w-32 text-[var(--ink)]">{app.industry}</TableCell><TableCell className="whitespace-nowrap font-medium tabular-nums text-[var(--ink)]">{app.funding ?? 'Not recorded'}</TableCell><TableCell><DemoStatusBadge status={app.status}/></TableCell><TableCell className="min-w-40 text-[var(--muted)]" title={app.usesCreationDate ? 'No update timestamp stored; showing the creation date.' : undefined}>{Number.isFinite(app.updatedTime) ? <time dateTime={app.updated}>{new Date(app.updatedTime).toLocaleString()}</time> : 'Not recorded'}</TableCell></TableRow>) : <TableRow><TableCell colSpan={8} className="py-10 text-center text-[var(--muted)]">{applications.length ? 'No applications match your search and filters.' : 'No applications to display.'}</TableCell></TableRow>}</TableBody></Table>
    {applications.some(app => app.usesCreationDate) && <p className="border-t border-[var(--line)] px-4 py-3 text-[11px] leading-relaxed text-[var(--muted)]">Last Updated uses the existing update timestamp when available. These demo records otherwise show their creation date; no new timestamp is stored. Search, filters, and sorting affect this view only.</p>}
  </section>;
}
