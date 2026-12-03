'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { InternalWorkspaceNav } from '@/components/internal-workspace-nav';
import { ArrowRight, ClipboardList, Mail, Phone, Search, ShieldCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BusinessRecordTable } from '@/components/business-record-table';
import { IntakeConversionDialog } from '@/components/intake-conversion-dialog';
import type { ContactIntake, ProjectIntake } from '@/lib/intake-conversion';

type InternalRole = 'reviewer' | 'finance_manager' | 'administrator';
const allowedRoles: InternalRole[] = ['reviewer', 'finance_manager', 'administrator'];

export function ContactLeadsPage() {
  const [role, setRole] = useState<InternalRole | null>(null);
  const [leads, setLeads] = useState<ContactIntake[]>([]);
  const [projects, setProjects] = useState<ProjectIntake[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) { if (active) setLoading(false); return; }
      const { data: access } = await supabase.from('internal_user_roles').select('role').eq('user_id', auth.user.id).maybeSingle();
      if (!access || !allowedRoles.includes(access.role as InternalRole)) { if (active) setLoading(false); return; }
      if (!active) return;
      setRole(access.role as InternalRole);
      const [contacts, intakeProjects] = await Promise.all([
        supabase.from('contact_leads').select('id,name,email,organization,phone,message,submitted_at').order('submitted_at', { ascending: false }).limit(500),
        supabase.from('project_submissions').select('id,user_id,project_name,sector,location,funding_amount,project_summary,status,created_at').order('created_at', { ascending: false }).limit(500),
      ]);
      if (!active) return;
      if (contacts.error || intakeProjects.error) setFailed(true);
      else { setLeads((contacts.data ?? []) as ContactIntake[]); setProjects((intakeProjects.data ?? []) as ProjectIntake[]); }
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, []);

  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase();
    if (!value) return leads;
    return leads.filter(lead => `${lead.name} ${lead.email} ${lead.organization ?? ''} ${lead.phone ?? ''} ${lead.message}`.toLowerCase().includes(value));
  }, [leads, query]);
  const filteredProjects = useMemo(() => {
    const value = query.trim().toLowerCase();
    return projects.filter(project => `${project.project_name} ${project.sector} ${project.location} ${project.project_summary}`.toLowerCase().includes(value));
  }, [projects, query]);

  if (loading) return <div className="company-state">Loading homepage intake…</div>;
  if (!role) return <main className="company-page"><div className="wrap company-page-wrap"><div className="review-access-denied"><ShieldCheck size={22}/><h1>Restricted workspace</h1><p>Contact and project intake are available only to assigned Internal Reviewers, Finance Managers, and Administrators.</p><Link className="button button-navy" href="/">Return to PFOS <ArrowRight size={15}/></Link></div></div></main>;

  return <main className="company-page"><div className="topline"><div className="wrap top-inner"><span>PFOS · INTERNAL REVIEW</span><Link href="/review">Review queue <ArrowRight size={13}/></Link></div></div><div className="wrap company-page-wrap review-page-wrap">
    <InternalWorkspaceNav role={role}/>
    <div className="company-heading"><div className="company-title-icon"><ClipboardList size={20}/></div><div><div className="eyebrow dark"><span className="eyebrow-line"/> INTERNAL REVIEW WORKSPACE</div><h1>Contact leads</h1><p>Review Contact Us enquiries and homepage project submissions, then convert qualified intake into the application workflow.</p></div></div>
    <div className="review-queue-tools"><span>{leads.length} contact enquiries · {projects.length} project submissions</span><label><Search size={14}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search homepage intake"/></label></div>
    {failed ? <div className="projects-empty"><b>Unable to load homepage intake</b><p>Please refresh the page and try again.</p></div> : <Tabs defaultValue="contacts">
      <TabsList className="mb-5 h-auto gap-1 rounded-xl border border-[var(--line)] bg-white p-1"><TabsTrigger value="contacts" className="rounded-lg px-4 py-2 text-[var(--muted)] data-[state=active]:bg-[var(--paper)] data-[state=active]:text-[var(--navy)]">Contact enquiries</TabsTrigger><TabsTrigger value="projects" className="rounded-lg px-4 py-2 text-[var(--muted)] data-[state=active]:bg-[var(--paper)] data-[state=active]:text-[var(--navy)]">Project submissions</TabsTrigger></TabsList>
      <TabsContent value="contacts">{filtered.length ? <div className="contact-lead-list">{filtered.map(lead => <article className="contact-lead-card" key={lead.id}><div className="contact-lead-top"><div><span className="dash-label">CONTACT ENQUIRY</span><h2>{lead.name}</h2></div><time dateTime={lead.submitted_at}>{new Date(lead.submitted_at).toLocaleString()}</time></div><div className="contact-lead-details"><span><Mail size={14}/><a href={`mailto:${encodeURIComponent(lead.email)}`}>{lead.email}</a></span>{lead.organization && <span>{lead.organization}</span>}{lead.phone && <span><Phone size={14}/><a href={`tel:${encodeURIComponent(lead.phone)}`}>{lead.phone}</a></span>}</div><p className="contact-lead-message">{lead.message}</p><IntakeConversionDialog source={{ type: 'contact', record: lead }}/></article>)}</div> : <div className="projects-empty"><b>{leads.length ? 'No matching leads' : 'No contact leads yet'}</b><p>{leads.length ? 'Try a different search term.' : 'New Contact Us submissions will appear here.'}</p></div>}</TabsContent>
      <TabsContent value="projects"><BusinessRecordTable name="project submissions" initialSort="created" columns={[
        { key: 'project', label: 'Project Name' }, { key: 'industry', label: 'Industry', filter: true }, { key: 'location', label: 'Location', filter: true },
        { key: 'funding', label: 'Funding Requirement', kind: 'money' }, { key: 'status', label: 'Status', kind: 'status', filter: true }, { key: 'created', label: 'Submitted', kind: 'date' },
      ]} rows={filteredProjects.map(project => ({ key: project.id, values: { project: project.project_name, industry: project.sector, location: project.location, funding: project.funding_amount, status: project.status, created: project.created_at }, actions: <IntakeConversionDialog source={{ type: 'project', record: project }} onConverted={() => setProjects(current => current.map(row => row.id === project.id ? { ...row, status: 'under_review' } : row))}/> }))} emptyMessage="No homepage project submissions in this view."/></TabsContent>
    </Tabs>}
  </div></main>;
}
