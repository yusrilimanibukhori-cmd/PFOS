'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, usePathname } from 'next/navigation';
import { ArrowLeft, ArrowRight, Building2, BriefcaseBusiness, ClipboardList, Copy, Files, Handshake, LayoutDashboard, ShieldCheck, Pencil, Trash2, X } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { DashboardMetricCard } from '@/components/dashboard-metric-card';
import { IntroducerDashboardAnalytics } from '@/components/introducer-dashboard-analytics';
import { IntroducerDocumentRegister } from '@/components/introducer-document-register';
import { LiveApplicationBusinessSummary } from '@/components/application-business-summary';
import { BusinessRecordTable } from '@/components/business-record-table';
import { applicationColumns, companyColumns, projectColumns } from '@/lib/business-records';
import { RecordStatusBadge } from '@/components/record-status-badge';

type Section = 'dashboard' | 'companies' | 'projects' | 'applications' | 'referrals' | 'documents';
type Referral = { id: string; referral_code: string; company_name: string; country: string; industry: string; website: string | null; company_description: string; legal_entity_type: string; contact_person: string; position: string; email: string; phone_number: string; claimed_company_profile_id: string | null; referral_status: string; created_at: string; updated_at: string };
type Company = { id: string; company_name: string; industry: string; country: string; contact_person: string };
type Project = { id: string; company_profile_id: string; project_name: string; industry: string; country: string; funding_requirement: string; project_status: string; created_at: string };
type Application = { id: string; project_id: string; application_number: string; status: string; created_at: string; updated_at: string };
type WorkspaceData = { referrals: Referral[]; companies: Company[]; projects: Project[]; applications: Application[]; introducerName?: string };

const blankReferral = { company_name: '', country: '', industry: '', website: '', company_description: '', legal_entity_type: '', contact_person: '', position: '', email: '', phone_number: '' };
const sections: { id: Section; label: string; href: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', href: '/introducer', icon: LayoutDashboard },
  { id: 'referrals', label: 'Referrals', href: '/introducer/referrals', icon: Handshake },
  { id: 'companies', label: 'Companies', href: '/introducer/companies', icon: Building2 },
  { id: 'projects', label: 'Projects', href: '/introducer/projects', icon: BriefcaseBusiness },
  { id: 'applications', label: 'Applications', href: '/introducer/applications', icon: ClipboardList },
  { id: 'documents', label: 'Documents', href: '/introducer/documents', icon: Files },
];

async function loadWorkspace(userId: string): Promise<WorkspaceData> {
  const [{ data: referrals = [] }, { data: introducer }] = await Promise.all([
    supabase.from('company_referrals').select('*').eq('introduced_by', userId).order('created_at', { ascending: false }),
    supabase.from('profiles').select('full_name').eq('id', userId).maybeSingle(),
  ]);
  const companyIds = (referrals as Referral[]).map(referral => referral.claimed_company_profile_id).filter((id): id is string => Boolean(id));
  if (!companyIds.length) return { referrals: referrals as Referral[], companies: [], projects: [], applications: [] };
  const [{ data: companies = [] }, { data: projects = [] }] = await Promise.all([
    supabase.from('company_profiles').select('id,company_name,industry,country,contact_person').in('id', companyIds),
    supabase.from('projects').select('id,company_profile_id,project_name,industry,country,funding_requirement,project_status,created_at').in('company_profile_id', companyIds).order('created_at', { ascending: false }),
  ]);
  const projectIds = (projects as Project[]).map(project => project.id);
  let applications: Application[] = [];
  if (projectIds.length) {
    const { data = [] } = await supabase.from('funding_applications').select('id,project_id,application_number,status,created_at,updated_at').in('project_id', projectIds).order('created_at', { ascending: false });
    applications = data as Application[];
  }
  return { referrals: referrals as Referral[], companies: companies as Company[], projects: projects as Project[], applications, introducerName: introducer?.full_name ?? undefined };
}

function statusLabel(status: string) {
  return status.replaceAll('_', ' ');
}

function IntroducerWorkspaceNavigation() {
  const pathname = usePathname();
  const activeSection = sections.find(item => item.href === pathname || (item.href !== '/introducer' && pathname.startsWith(`${item.href}/`)))?.id ?? 'dashboard';
  return <nav className="introducer-nav" aria-label="Capital Introducer Workspace">{sections.map(item => { const Icon = item.icon; return <Link key={item.id} href={item.href} className={activeSection === item.id ? 'selected' : ''}><Icon size={15}/>{item.label}</Link>; })}</nav>;
}

export function IntroducerWorkspace({ section }: { section: Section }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [access, setAccess] = useState<'checking' | 'allowed' | 'denied'>('checking');
  useEffect(() => {
    let alive = true;
    supabase.auth.getUser().then(async ({ data }) => {
      if (!alive) return;
      if (!data.user) { setAccess('denied'); return; }
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).maybeSingle();
      if (!alive) return;
      setUserId(data.user.id);
      setAccess(profile?.role === 'capital_introducer' ? 'allowed' : 'denied');
    });
    return () => { alive = false; };
  }, []);

  if (access === 'checking') return <main className="company-state">Loading your introducer workspace…</main>;
  if (access === 'denied') return <main className="company-state"><ShieldCheck size={26}/><h2>Introducer access required</h2><p>Sign in with a Capital Introducer account to access this workspace.</p><Link className="button button-navy" href="/">Return to PFOS <ArrowRight size={15}/></Link></main>;
  return <WorkspaceContent section={section} userId={userId!}/>;
}

function WorkspaceContent({ section, userId }: { section: Section; userId: string }) {
  const [data, setData] = useState<WorkspaceData>({ referrals: [], companies: [], projects: [], applications: [] });
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    if (section === 'documents') return;
    loadWorkspace(userId).then(result => { if (alive) { setData(result); setLoading(false); } });
    return () => { alive = false; };
  }, [section, userId]);
  const title = sections.find(item => item.id === section)?.label ?? 'Dashboard';
  return <main className="company-page introducer-page"><div className="topline"><div className="wrap top-inner"><span>Independent project finance facilitation · Indonesia</span><Link href="/#member">Member workspace <ArrowRight size={13}/></Link></div></div><div className="wrap introducer-wrap">
    <Link className="company-back" href="/#member"><ArrowLeft size={14}/> Back to member dashboard</Link>
    <div className="introducer-heading"><div><div className="eyebrow dark"><span className="eyebrow-line"/> CAPITAL INTRODUCER WORKSPACE</div><h1>{title}</h1><p>Track only the companies and opportunities attributed to your introductions.</p></div><span className="introducer-readonly"><ShieldCheck size={14}/> View-only applicant records</span></div>
    <IntroducerWorkspaceNavigation/>
    {section === 'documents' ? <IntroducerDocumentRegister/> : loading ? <div className="introducer-empty">Loading workspace records…</div> : <WorkspaceView section={section} data={data} userId={userId}/>}
    <p className="introducer-disclaimer">PFOS is an independent facilitation platform, not a bank, lender or funding provider. Application decisions remain with the applicant and authorised reviewers.</p>
  </div></main>;
}

function WorkspaceView({ section, data, userId }: { section: Section; data: WorkspaceData; userId: string }) {
  if (section === 'companies') return <CompaniesView data={data} userId={userId}/>;
  if (section === 'projects') return <ProjectsView data={data}/>;
  if (section === 'applications') return <ApplicationsView data={data}/>;
  if (section === 'referrals') return <ReferralsView data={data}/>;
  return <><DashboardView data={data}/><IntroducerDashboardAnalytics referrals={data.referrals} applications={data.applications}/></>;
}

function DashboardView({ data }: { data: WorkspaceData }) {
  const cards = [{ label: 'TOTAL REFERRALS', value: data.referrals.length, icon: Building2 }, { label: 'ACTIVE REFERRALS', value: data.referrals.filter(referral => referral.referral_status !== 'application_submitted').length, icon: Handshake }, { label: 'LINKED PROJECTS', value: data.projects.length, icon: BriefcaseBusiness }, { label: 'APPLICATIONS', value: data.applications.length, icon: ClipboardList }];
  return <><div className="dashboard-metric-grid mb-4">{cards.map((card, index) => <DashboardMetricCard key={card.label} label={card.label} value={card.value} icon={card.icon} index={index}/>)}</div><section className="introducer-panel"><div className="introducer-panel-head"><div><span className="dash-label">LATEST ACTIVITY</span><h2>Referral tracking</h2></div><Link href="/introducer/referrals">View all <ArrowRight size={14}/></Link></div>{data.referrals.length ? data.referrals.slice(0, 5).map(referral => <ReferralRow key={referral.id} referral={referral}/>) : <EmptyState title="No referrals registered yet" copy="Register a company referral to create a secure referral code and begin tracking." link="/introducer/companies" action="Register a company"/>}</section><div className="introducer-shortcuts">{sections.slice(1).map(item => <Link href={item.href} key={item.id}><span>{item.label}</span><ArrowRight size={15}/></Link>)}</div></>;
}

function CompaniesView({ data, userId }: { data: WorkspaceData; userId: string }) {
  const [values, setValues] = useState(blankReferral);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [copied, setCopied] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setNotice('');
    if (editingId) {
      const { data, error } = await supabase.rpc('update_company_referral', { p_referral_id: editingId, p_company_name: values.company_name, p_country: values.country, p_industry: values.industry, p_website: values.website, p_company_description: values.company_description, p_legal_entity_type: values.legal_entity_type, p_contact_person: values.contact_person, p_position: values.position, p_email: values.email, p_phone_number: values.phone_number });
      if (error || !data) { setNotice('Unable to update this referral. It may no longer be yours to manage.'); setBusy(false); return; }
    } else {
      const { error } = await supabase.from('company_referrals').insert({ ...values, introduced_by: userId });
      if (error) { setNotice(error.message); setBusy(false); return; }
    }
    setValues(blankReferral); setEditingId(null); window.location.reload();
  }
  function editReferral(referral: Referral) {
    setEditingId(referral.id); setNotice('');
    setValues({ company_name: referral.company_name, country: referral.country, industry: referral.industry, website: referral.website ?? '', company_description: referral.company_description, legal_entity_type: referral.legal_entity_type, contact_person: referral.contact_person, position: referral.position, email: referral.email, phone_number: referral.phone_number });
  }
  async function deleteReferral(referral: Referral) {
    if (!window.confirm(`Delete the unlinked referral for ${referral.company_name}?`)) return;
    setDeletingId(referral.id); setNotice('');
    const { data, error } = await supabase.rpc('delete_company_referral', { p_referral_id: referral.id });
    if (error || !data) { setNotice('Only your unlinked referrals can be deleted. Linked company referrals are retained.'); setDeletingId(null); return; }
    if (editingId === referral.id) { setEditingId(null); setValues(blankReferral); }
    window.location.reload();
  }
  async function copyCode(referral: Referral) {
    await navigator.clipboard.writeText(referral.referral_code);
    setCopied(referral.id); window.setTimeout(() => setCopied(''), 1800);
  }
  const fields: { key: keyof typeof blankReferral; label: string; type?: string; required?: boolean; wide?: boolean; placeholder: string }[] = [
    { key: 'company_name', label: 'Company name', required: true, placeholder: 'Registered or operating name' }, { key: 'country', label: 'Country', required: true, placeholder: 'Country of registration or operation' }, { key: 'industry', label: 'Industry', required: true, placeholder: 'e.g. Renewable energy, infrastructure' }, { key: 'website', label: 'Website', type: 'url', placeholder: 'https://example.com' }, { key: 'legal_entity_type', label: 'Legal entity type', required: true, placeholder: 'e.g. Limited liability company' }, { key: 'contact_person', label: 'Contact person', required: true, placeholder: 'Full name' }, { key: 'position', label: 'Position', required: true, placeholder: 'Role or title' }, { key: 'email', label: 'Email', type: 'email', required: true, placeholder: 'name@company.com' }, { key: 'phone_number', label: 'Phone number', type: 'tel', required: true, placeholder: 'Include country code' }, { key: 'company_description', label: 'Company description', required: true, wide: true, placeholder: 'Briefly describe the organisation and its activities' },
  ];
  return <>
    <section className="introducer-panel">
      <div className="introducer-panel-head"><div><span className="dash-label">{editingId ? 'REFERRAL DETAILS' : 'NEW INTRODUCTION'}</span><h2>{editingId ? 'Edit company referral' : 'Register a company referral'}</h2></div></div>
      <p className="introducer-help">Enter company and primary contact details. Share the referral code with the applicant so they can connect their own profile to this introduction.</p>
      <form className="introducer-form" onSubmit={submit}>
        <div className="introducer-form-grid">{fields.map(field => <label key={field.key} className={field.wide ? 'wide' : ''}>{field.label}<input type={field.type ?? 'text'} required={field.required} value={values[field.key]} placeholder={field.placeholder} onChange={event => setValues({ ...values, [field.key]: event.target.value })}/></label>)}</div>
        <div className="introducer-form-actions"><button className="button button-navy" disabled={busy}>{busy ? 'Saving…' : editingId ? 'Save referral changes' : 'Register referral'} <ArrowRight size={15}/></button>{editingId && <button type="button" className="referral-edit-cancel" onClick={() => { setEditingId(null); setValues(blankReferral); setNotice(''); }}><X size={14}/> Cancel edit</button>}</div>
        {notice && <small className="notice-text">{notice}</small>}
      </form>
    </section>
    <section className="introducer-panel">
      <div className="introducer-panel-head"><div><span className="dash-label">YOUR INTRODUCTIONS</span><h2>Introduced companies</h2></div><span className="introducer-count">{data.referrals.length} referrals</span></div>
      <BusinessRecordTable name="companies" columns={[...companyColumns, { key: 'status', label: 'Referral Status', kind: 'status', filter: true }]} rows={data.referrals.map(referral => {
        const company = data.companies.find(company => company.id === referral.claimed_company_profile_id);
        return { key: referral.id, href: '/introducer/referrals/' + referral.id, values: { company: company?.company_name ?? referral.company_name, industry: company?.industry ?? referral.industry, country: company?.country ?? referral.country, contact: company?.contact_person ?? referral.contact_person, status: referral.referral_status }, actions: <div className="introducer-row-end"><button type="button" className="referral-code-button" onClick={() => copyCode(referral)}><Copy size={13}/>{copied === referral.id ? 'Copied' : referral.referral_code}</button><button type="button" className="referral-code-button" onClick={() => editReferral(referral)} aria-label="Edit referral" title="Edit referral"><Pencil size={13}/></button>{referral.claimed_company_profile_id === null && referral.referral_status === 'registered' && <button type="button" className="referral-code-button referral-delete-button" onClick={() => deleteReferral(referral)} disabled={deletingId === referral.id} aria-label="Delete referral" title="Delete unlinked referral"><Trash2 size={13}/></button>}</div> };
      })} emptyMessage="Add a company referral above to generate a referral code for the applicant."/>
    </section>
  </>;
}

function ProjectsView({ data }: { data: WorkspaceData }) {
  const companies = new Map(data.companies.map(company => [company.id, company.company_name]));
  return <section className="introducer-panel"><div className="introducer-panel-head"><div><span className="dash-label">VIEW ONLY</span><h2>Introduced projects</h2></div><span className="introducer-count">{data.projects.length} projects</span></div><BusinessRecordTable name="projects" columns={projectColumns} rows={data.projects.map(project => ({ key: project.id, values: { project: project.project_name, company: companies.get(project.company_profile_id), industry: project.industry, country: project.country, funding: project.funding_requirement, status: project.project_status } }))} emptyMessage="Projects appear after an applicant links their company with your referral."/></section>;
}

function ApplicationsView({ data }: { data: WorkspaceData }) {
  const projects = new Map(data.projects.map(project => [project.id, project]));
  const companies = new Map(data.companies.map(company => [company.id, company.company_name]));
  return <section className="introducer-panel"><div className="introducer-panel-head"><div><span className="dash-label">PROGRESS MONITORING · VIEW ONLY</span><h2>Introduced applications</h2></div><span className="introducer-count">{data.applications.length} applications</span></div><p className="introducer-help mb-4">Applications remain owned and managed by their applicants.</p><BusinessRecordTable name="applications" columns={applicationColumns} initialSort="updated" rows={data.applications.map(application => { const project = projects.get(application.project_id); return { key: application.id, href: '/introducer/applications/' + application.id, values: { number: application.application_number, company: project ? companies.get(project.company_profile_id) : undefined, project: project?.project_name, introducer: data.introducerName ?? 'Name not available', industry: project?.industry, funding: project?.funding_requirement, status: application.status, updated: application.updated_at ?? application.created_at } }; })} emptyMessage="Referred application progress will appear after an applicant submits."/></section>;
}

function ReferralsView({ data }: { data: WorkspaceData }) {
  return <section className="introducer-panel"><div className="introducer-panel-head"><div><span className="dash-label">REFERRAL PIPELINE</span><h2>Referral tracking</h2></div><span className="introducer-count">{data.referrals.length} referrals</span></div><BusinessRecordTable name="referrals" columns={[...companyColumns, { key: 'status', label: 'Referral Status', kind: 'status', filter: true }, { key: 'updated', label: 'Last Updated', kind: 'date' }]} initialSort="updated" rows={data.referrals.map(referral => ({ key: referral.id, href: '/introducer/referrals/' + referral.id, values: { company: referral.company_name, industry: referral.industry, country: referral.country, contact: referral.contact_person, status: referral.referral_status, updated: referral.updated_at } }))} emptyMessage="Register your first company referral to follow its progress."/></section>;
}

function ReferralRow({ referral }: { referral: Referral }) {
  return <Link className="referral-row" href={`/introducer/referrals/${referral.id}`}><div><b>{referral.company_name}</b><small>{referral.referral_code} · {referral.industry} · {referral.country}</small><small>Last updated {new Date(referral.updated_at).toLocaleDateString()}</small></div><StatusPill status={referral.referral_status}/><ArrowRight size={15}/></Link>;
}

function StatusPill({ status }: { status: string }) {
  return <RecordStatusBadge status={status}/>;
}

function EmptyState({ title, copy, link, action }: { title: string; copy: string; link?: string; action?: string }) {
  return <div className="introducer-empty"><b>{title}</b><p>{copy}</p>{link && action && <Link className="button button-navy" href={link}>{action} <ArrowRight size={14}/></Link>}</div>;
}

export function IntroducerReferralDetail() {
  const params = useParams<{ id: string }>();
  const [referral, setReferral] = useState<Referral | null>(null);
  const [data, setData] = useState<WorkspaceData>({ referrals: [], companies: [], projects: [], applications: [] });
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    supabase.auth.getUser().then(async ({ data: auth }) => {
      if (!auth.user) { if (alive) setLoading(false); return; }
      const [workspace, result] = await Promise.all([
        loadWorkspace(auth.user.id),
        supabase.from('company_referrals').select('*').eq('id', params.id).maybeSingle(),
      ]);
      if (!alive) return;
      setData(workspace); setReferral(result.data as Referral | null); setLoading(false);
    });
    return () => { alive = false; };
  }, [params.id]);
  if (loading) return <div className="company-state">Loading referral details…</div>;
  if (!referral) return <div className="company-state"><h2>Referral not found</h2><Link className="button button-navy" href="/introducer/referrals">Back to referral tracking <ArrowRight size={14}/></Link></div>;
  const companyId = referral.claimed_company_profile_id;
  const projects = data.projects.filter(project => project.company_profile_id === companyId);
  const projectIds = new Set(projects.map(project => project.id));
  const applications = data.applications.filter(application => projectIds.has(application.project_id));
  return <div className="introducer-panel referral-detail"><Link className="company-back" href="/introducer/referrals"><ArrowLeft size={14}/> Back to referral tracking</Link><div className="introducer-panel-head"><div><span className="dash-label">REFERRAL STATUS</span><h2>{referral.company_name}</h2></div><StatusPill status={referral.referral_status}/></div><div className="referral-detail-grid"><div><small>REFERRAL CODE</small><b>{referral.referral_code}</b></div><div><small>INDUSTRY</small><b>{referral.industry}</b></div><div><small>COUNTRY</small><b>{referral.country}</b></div><div><small>REGISTERED</small><b>{new Date(referral.created_at).toLocaleDateString()}</b></div><div><small>PRIMARY CONTACT</small><b>{referral.contact_person} · {referral.position}</b></div><div><small>CONTACT EMAIL</small><b>{referral.email}</b></div></div><div className="referral-progress"><div className="dash-label">PROGRESS</div><div className="referral-progress-steps">{['registered','company_linked','project_introduced','application_submitted'].map((status, index) => { const current = ['registered','company_linked','project_introduced','application_submitted'].indexOf(referral.referral_status); return <div className={index <= current ? 'complete' : ''} key={status}><span>{index + 1}</span>{statusLabel(status)}</div>; })}</div></div><div className="referral-detail-lists"><div><h3>Introduced projects <span>{projects.length}</span></h3><BusinessRecordTable name="projects" columns={projectColumns} rows={projects.map(project => ({ key: project.id, values: { project: project.project_name, company: data.companies.find(company => company.id === project.company_profile_id)?.company_name ?? referral.company_name, industry: project.industry, country: project.country, funding: project.funding_requirement, status: project.project_status } }))}/></div><div><h3>Introduced applications <span>{applications.length}</span></h3><BusinessRecordTable name="applications" columns={applicationColumns} initialSort="updated" rows={applications.map(application => { const project = projects.find(project => project.id === application.project_id); return { key: application.id, href: '/introducer/applications/' + application.id, values: { number: application.application_number, company: referral.company_name, project: project?.project_name, introducer: data.introducerName ?? 'Name not available', industry: project?.industry, funding: project?.funding_requirement, status: application.status, updated: application.updated_at ?? application.created_at } }; })}/></div></div></div>;
}

export function IntroducerApplicationDetail() {
  const params = useParams<{ id: string }>();
  const [application, setApplication] = useState<Application | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [companyName, setCompanyName] = useState('');
  const [history, setHistory] = useState<{ status: string; changed_at: string }[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    async function load() {
      const [appResult, historyResult] = await Promise.all([
        supabase.from('funding_applications').select('id,project_id,application_number,status,created_at,updated_at').eq('id', params.id).maybeSingle(),
        supabase.from('funding_application_status_history').select('status,changed_at').eq('application_id', params.id).order('changed_at', { ascending: false }),
      ]);
      if (!alive) return;
      const app = appResult.data as Application | null;
      setApplication(app); setHistory((historyResult.data ?? []) as { status: string; changed_at: string }[]);
      if (app) {
        const { data: projectData } = await supabase.from('projects').select('id,company_profile_id,project_name,industry,country,funding_requirement,project_status,created_at').eq('id', app.project_id).maybeSingle();
        if (projectData && alive) {
          setProject(projectData as Project);
          const { data: companyData } = await supabase.from('company_profiles').select('company_name').eq('id', projectData.company_profile_id).maybeSingle();
          if (companyData && alive) setCompanyName(companyData.company_name);
        }
      }
      if (alive) setLoading(false);
    }
    load(); return () => { alive = false; };
  }, [params.id]);
  if (loading) return <div className="company-state">Loading application progress…</div>;
  if (!application || !project) return <div className="company-state"><h2>Application not found</h2><p>This application is not available in your introduced records.</p><Link className="button button-navy" href="/introducer/applications">Back to applications <ArrowRight size={14}/></Link></div>;
  return <div className="introducer-panel referral-detail"><Link className="company-back" href="/introducer/applications"><ArrowLeft size={14}/> Back to introduced applications</Link><div className="introducer-panel-head"><div><span className="dash-label">APPLICATION PROGRESS · VIEW ONLY</span><h2>{application.application_number}</h2><p>{project.project_name} · {companyName}</p></div><StatusPill status={application.status}/></div><LiveApplicationBusinessSummary applicationId={application.id} status={application.status}/><div className="referral-detail-grid"><div><small>APPLICATION STATUS</small><b>{statusLabel(application.status)}</b></div><div><small>PROJECT STATUS</small><b>{statusLabel(project.project_status)}</b></div><div><small>SUBMITTED</small><b>{new Date(application.created_at).toLocaleDateString()}</b></div><div><small>COMPANY</small><b>{companyName}</b></div></div><div className="referral-progress"><div className="dash-label">APPLICATION WORKFLOW</div><div className="introducer-history">{history.length ? history.map((event, index) => <div key={`${event.changed_at}-${index}`}><span/><div><b>{statusLabel(event.status)}</b><small>{new Date(event.changed_at).toLocaleString()}</small></div></div>) : <p className="introducer-help">No progress updates have been recorded yet.</p>}</div></div><p className="introducer-help">This is a read-only status view. Application records, submissions and decisions remain under the applicant’s ownership and authorised reviewer controls.</p></div>;
}

export function IntroducerDetailGate({ children }: { children: React.ReactNode }) {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) { setAllowed(false); return; }
      const { data: profile } = await supabase.from('profiles').select('role').eq('id', data.user.id).maybeSingle();
      setAllowed(profile?.role === 'capital_introducer');
    });
  }, []);
  if (allowed === null) return <main className="company-state">Loading introducer workspace…</main>;
  return allowed ? <main className="company-page introducer-page"><div className="topline"><div className="wrap top-inner"><span>Independent project finance facilitation · Indonesia</span><Link href="/introducer">Capital Introducer Workspace <ArrowRight size={13}/></Link></div></div><div className="wrap introducer-wrap"><IntroducerWorkspaceNavigation/>{children}</div></main> : <main className="company-state"><h2>Introducer access required</h2><p>Sign in with a Capital Introducer account to access this record.</p><Link className="button button-navy" href="/">Return to PFOS <ArrowRight size={14}/></Link></main>;
}

export function IntroducerReferralDetailPage() {
  return <IntroducerDetailGate><IntroducerReferralDetail/></IntroducerDetailGate>;
}

export function IntroducerApplicationDetailPage() {
  return <IntroducerDetailGate><IntroducerApplicationDetail/></IntroducerDetailGate>;
}
