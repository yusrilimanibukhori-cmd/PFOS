'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ClipboardCheck, Clock3, Search, ShieldCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { applicationStatusLabel } from '@/lib/application-status';
import { ApplicationWorkflow } from '@/components/application-workflow';
import { MeetingPanel } from '@/components/meeting-management';
import { ReviewerDocuments } from '@/components/reviewer-documents';
import { ReviewerAssignment } from '@/components/reviewer-assignment';
import { InternalDashboardOverview } from '@/components/internal-dashboard-overview';

const workflowStatuses = ['draft', 'submitted', 'preliminary_review', 'document_verification', 'readiness_assessment', 'management_review', 'meeting_scheduled', 'due_diligence', 'funding_consideration', 'approved', 'rejected', 'on_hold'];
type StaffRole = 'reviewer' | 'finance_manager' | 'administrator';
type ApplicationRow = { id: string; application_number: string; status: string; created_at: string; user_id: string; project_id: string; projects: { project_name: string; industry: string; country: string }[] | null };
type ReviewApplication = { id: string; application_number: string; status: string; created_at: string; user_id: string; project_id: string };
type Project = { project_name: string; project_type: string; country: string; industry: string; funding_requirement: string; project_description: string; company_profile_id: string };
type Company = { company_name: string; contact_person: string; position: string; email: string; phone_number: string };
type ReviewNote = { id: string; note: string; created_at: string; author_id: string };

function WorkspaceFrame({ children }: { children: React.ReactNode }) {
  return <main className="company-page"><div className="topline"><div className="wrap top-inner"><span>PFOS · INTERNAL REVIEW</span><Link href="/#member">Member workspace <ArrowRight size={13}/></Link></div></div><div className="wrap company-page-wrap review-page-wrap">{children}</div></main>;
}

function ReviewerGate({ render }: { render: (role: StaffRole) => React.ReactNode }) {
  const [role, setRole] = useState<StaffRole | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (data.user) {
        const { data: internal } = await supabase.from('internal_user_roles').select('role').eq('user_id', data.user.id).maybeSingle();
        if (internal && ['reviewer', 'finance_manager', 'administrator'].includes(internal.role)) setRole(internal.role as StaffRole);
      }
      setLoading(false);
    });
  }, []);
  if (loading) return <WorkspaceFrame><div className="company-state">Checking workspace access…</div></WorkspaceFrame>;
  if (!role) return <WorkspaceFrame><div className="review-access-denied"><ShieldCheck size={22}/><h1>Restricted workspace</h1><p>This area is available only to assigned reviewers, finance managers, and administrators.</p><Link className="button button-navy" href="/">Return to PFOS <ArrowRight size={15}/></Link></div></WorkspaceFrame>;
  return <>{render(role)}</>;
}

export function ReviewQueue({ pendingOnly = false }: { pendingOnly?: boolean }) {
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  useEffect(() => {
    supabase.from('funding_applications').select('id,application_number,status,created_at,user_id,project_id,projects(project_name,industry,country)').order('created_at', { ascending: true }).then(({ data }) => {
      setApplications((data ?? []) as ApplicationRow[]); setLoading(false);
    });
  }, []);
  return <ReviewerGate render={role => <WorkspaceFrame>
    <div className="review-nav"><Link className={!pendingOnly ? 'selected' : ''} href="/review">Review queue</Link><Link className={pendingOnly ? 'selected' : ''} href="/review/pending">Pending reviews</Link><Link href="/review/meetings">Meetings</Link><Link href="/review/audit-logs">Audit logs</Link><Link href="/review/leads">Contact leads</Link>{role === 'administrator' && <Link href="/review/users">User administration</Link>}</div>
    <div className="company-heading"><div className="company-title-icon"><ClipboardCheck size={20}/></div><div><div className="eyebrow dark"><span className="eyebrow-line"/> INTERNAL REVIEW WORKSPACE</div><h1>{pendingOnly ? 'Pending reviews' : 'Review queue'}</h1><p>Review submitted funding applications and maintain accurate workflow records.</p></div></div>
    {!pendingOnly && <InternalDashboardOverview/>}
    <div className="review-queue-tools"><span>{pendingOnly ? 'Applications awaiting a final decision' : 'All funding applications'}</span><label><Search size={14}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search application or project"/></label></div>
    {loading ? <div className="projects-empty">Loading review queue…</div> : (() => {
      const rows = applications.filter(application => (!pendingOnly || !['approved', 'rejected'].includes(application.status)) && `${application.application_number} ${application.projects?.[0]?.project_name ?? ''}`.toLowerCase().includes(query.toLowerCase()));
      return rows.length ? <div className="applications-list">{rows.map(application => <Link className="application-row review-queue-row" href={`/review/applications/${application.id}`} key={application.id}><div><span className="application-number">{application.application_number}</span><b>{application.projects?.[0]?.project_name ?? 'Project application'}</b><small>{application.projects?.[0]?.industry ?? 'Industry not provided'} · {application.projects?.[0]?.country ?? 'Country not provided'} · Received {new Date(application.created_at).toLocaleDateString()}</small></div><span className={`application-status status-${application.status}`}>{applicationStatusLabel(application.status)}</span><ArrowRight size={15}/></Link>)}</div> : <div className="projects-empty"><b>No applications in this view</b><p>New applications will appear here as they are submitted.</p></div>;
    })()}
  </WorkspaceFrame>} />;
}

export function ReviewApplication({ applicationId }: { applicationId: string }) {
  const [application, setApplication] = useState<ReviewApplication | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [notes, setNotes] = useState<ReviewNote[]>([]);
  const [noteText, setNoteText] = useState('');
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);

  async function loadReview() {
    const { data: app } = await supabase.from('funding_applications').select('id,application_number,status,created_at,user_id,project_id').eq('id', applicationId).maybeSingle();
    if (app) {
      setApplication(app); setStatus(app.status);
      const [{ data: projectData }, { data: noteRows }] = await Promise.all([
        supabase.from('projects').select('project_name,project_type,country,industry,funding_requirement,project_description,company_profile_id').eq('id', app.project_id).maybeSingle(),
        supabase.from('funding_application_internal_notes').select('id,note,created_at,author_id').eq('application_id', applicationId).order('created_at', { ascending: false }),
      ]);
      setProject(projectData);
      setNotes(noteRows ?? []);
      if (projectData?.company_profile_id) {
        const [{ data: companyData }] = await Promise.all([
          supabase.from('company_profiles').select('company_name,contact_person,position,email,phone_number').eq('id', projectData.company_profile_id).maybeSingle(),
        ]);
        setCompany(companyData);
      }
    }
    setLoading(false);
  }

  useEffect(() => { loadReview(); }, [applicationId]);

  async function saveStatus() {
    if (!application || status === application.status) return;
    setBusy(true); setNotice('');
    const { error } = await supabase.from('funding_applications').update({ status }).eq('id', application.id);
    if (error) setNotice('Unable to update application status.');
    else { setNotice('Application status updated.'); await loadReview(); }
    setBusy(false);
  }

  async function addNote(event: FormEvent<HTMLFormElement>, authorId: string) {
    event.preventDefault(); if (!noteText.trim() || !application) return;
    setBusy(true); setNotice('');
    const { error } = await supabase.from('funding_application_internal_notes').insert({ application_id: application.id, author_id: authorId, note: noteText.trim() });
    if (error) setNotice('Unable to save internal note.');
    else { setNoteText(''); setNotice('Internal note added.'); await loadReview(); }
    setBusy(false);
  }

  if (loading) return <WorkspaceFrame><div className="company-state">Loading application review…</div></WorkspaceFrame>;
  if (!application) return <WorkspaceFrame><div className="company-state"><h2>Application not found</h2><p>This application may not be available in the review queue.</p><Link className="button button-navy" href="/review">Return to review queue <ArrowRight size={15}/></Link></div></WorkspaceFrame>;

  return <ReviewerGate render={role => <ReviewApplicationContent role={role} application={application} project={project} company={company} notes={notes} noteText={noteText} setNoteText={setNoteText} status={status} setStatus={setStatus} busy={busy} notice={notice} saveStatus={saveStatus} addNote={addNote} applicationId={applicationId} />} />;
}

type ReviewApplicationContentProps = { role: StaffRole; application: ReviewApplication; project: Project | null; company: Company | null; notes: ReviewNote[]; noteText: string; setNoteText: (value: string) => void; status: string; setStatus: (value: string) => void; busy: boolean; notice: string; saveStatus: () => void; addNote: (event: FormEvent<HTMLFormElement>, authorId: string) => void; applicationId: string };

function ReviewApplicationContent({ role, application, project, company, notes, noteText, setNoteText, status, setStatus, busy, notice, saveStatus, addNote, applicationId }: ReviewApplicationContentProps) {
  const [reviewerId, setReviewerId] = useState('');
  useEffect(() => { supabase.auth.getUser().then(({ data }) => setReviewerId(data.user?.id ?? '')); }, []);
  return <WorkspaceFrame>
    <Link className="company-back" href="/review"><ArrowLeft size={14}/> Back to review queue</Link>
    <div className="company-heading"><div className="company-title-icon"><ClipboardCheck size={20}/></div><div><div className="eyebrow dark"><span className="eyebrow-line"/> APPLICATION REVIEW · {role.replace('_', ' ').toUpperCase()}</div><h1>{application.application_number}</h1><p>{project?.project_name ?? 'Project details unavailable'} · Received {new Date(application.created_at).toLocaleDateString()}</p></div></div>
    <div className="review-status-editor"><label>Application status<select value={status} onChange={event => setStatus(event.target.value)}>{workflowStatuses.map(value => <option key={value} value={value}>{applicationStatusLabel(value)}</option>)}</select></label><button className="button button-navy" onClick={saveStatus} disabled={busy || status === application.status}>{busy ? 'Saving…' : 'Update status'}</button>{notice && <small>{notice}</small>}</div>
    <ReviewerAssignment applicationId={applicationId} role={role}/>
    <ApplicationWorkflow applicationId={applicationId} currentStatus={application.status}/><MeetingPanel applicationId={applicationId} canManage/>
    <div className="review-detail-grid">
      <section className="review-card"><span className="dash-label">PROJECT INFORMATION</span><h2>{project?.project_name ?? 'Project information'}</h2>{project && <dl><div><dt>Type</dt><dd>{project.project_type}</dd></div><div><dt>Country</dt><dd>{project.country}</dd></div><div><dt>Industry</dt><dd>{project.industry}</dd></div><div><dt>Funding requirement</dt><dd>{project.funding_requirement}</dd></div><div className="review-description"><dt>Description</dt><dd>{project.project_description}</dd></div></dl>}</section>
      <section className="review-card"><span className="dash-label">APPLICANT COMPANY</span><h2>{company?.company_name ?? 'Company information'}</h2>{company ? <dl><div><dt>Contact person</dt><dd>{company.contact_person} · {company.position}</dd></div><div><dt>Email</dt><dd><a href={`mailto:${company.email}`}>{company.email}</a></dd></div><div><dt>Phone</dt><dd>{company.phone_number}</dd></div></dl> : <p className="review-muted">Company profile not available.</p>}</section>
    </div>
    <ReviewerDocuments applicationId={applicationId}/>
    <section className="review-card internal-notes"><div className="review-notes-heading"><div><span className="dash-label">PRIVATE TO INTERNAL STAFF</span><h2>Internal notes</h2></div><span><ShieldCheck size={14}/> Not visible to applicants</span></div>
      <form onSubmit={event => addNote(event, reviewerId)}><label htmlFor="review-note">Add a review note</label><textarea id="review-note" rows={4} value={noteText} onChange={event => setNoteText(event.target.value)} placeholder="Record observations or follow-up actions for the internal team" required/><button className="button button-navy" type="submit" disabled={busy || !reviewerId}>Add note <ArrowRight size={15}/></button></form>
      {notes.length ? <div className="review-notes-list">{notes.map(note => <article key={note.id}><p>{note.note}</p><small><Clock3 size={12}/> {new Date(note.created_at).toLocaleString()}</small></article>)}</div> : <p className="review-muted">No internal notes have been added.</p>}
    </section>
  </WorkspaceFrame>;
}
