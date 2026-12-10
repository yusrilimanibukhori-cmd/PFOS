'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { InternalWorkspaceNav } from '@/components/internal-workspace-nav';
import { InternalWorkspaceGate, WorkspaceFrame } from '@/components/internal-workspace-gate';
import { internalRoleLabels, type InternalRole } from '@/lib/internal-roles';
import { ArrowLeft, ArrowRight, ClipboardCheck, Clock3, ShieldCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { applicationStatusLabel } from '@/lib/application-status';
import { ApplicationWorkflow } from '@/components/application-workflow';
import { MeetingPanel } from '@/components/meeting-management';
import { ReviewerDocuments } from '@/components/reviewer-documents';
import { ReviewerAssignment } from '@/components/reviewer-assignment';
import { InternalDashboardOverview } from '@/components/internal-dashboard-overview';
import { LiveApplicationBusinessSummary } from '@/components/application-business-summary';
import { BusinessRecordTable, type BusinessRow } from '@/components/business-record-table';
import { applicationColumns, loadBusinessApplications } from '@/lib/business-records';
import { AdminAmendmentReview } from '@/components/application-amendment';

const workflowStatuses = ['draft', 'submitted', 'preliminary_review', 'document_verification', 'readiness_assessment', 'management_review', 'meeting_scheduled', 'due_diligence', 'funding_consideration', 'approved', 'rejected', 'on_hold'];
type ReviewApplication = { id: string; application_number: string; status: string; created_at: string; user_id: string; project_id: string };
type Project = { project_name: string; project_type: string; country: string; industry: string; funding_requirement: string; project_description: string; company_profile_id: string };
type Company = { company_name: string; contact_person: string; position: string; email: string; phone_number: string };
type ReviewNote = { id: string; note: string; created_at: string; author_id: string };

export function ReviewQueue({ pendingOnly = false, dashboard = false }: { pendingOnly?: boolean; dashboard?: boolean }) {
  return <InternalWorkspaceGate render={role => <WorkspaceFrame>
    <InternalWorkspaceNav role={role}/>
    <div className="company-heading"><div className="company-title-icon"><ClipboardCheck size={20}/></div><div><div className="eyebrow dark"><span className="eyebrow-line"/> INTERNAL REVIEW WORKSPACE</div><h1>{dashboard ? 'Dashboard' : pendingOnly ? 'Pending reviews' : 'Applications'}</h1><p>Review submitted funding applications and maintain accurate workflow records.</p></div></div>
    {dashboard ? <InternalDashboardOverview/> : <ReviewQueueRecords pendingOnly={pendingOnly}/>}
  </WorkspaceFrame>}/>;
}

function ReviewQueueRecords({ pendingOnly }: { pendingOnly: boolean }) {
  const [applications, setApplications] = useState<BusinessRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    loadBusinessApplications().then(rows => { if (active) setApplications(rows.map(row => ({ ...row, href: '/review/applications/' + row.key }))); }).catch(() => { if (active) setFailed(true); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const rows = applications.filter(application => !pendingOnly || !['approved', 'rejected'].includes(application.values.status ?? ''));
  return loading ? <div className="projects-empty">Loading review queue…</div> : failed ? <div className="projects-empty">Unable to load applications. Please refresh and try again.</div> : <BusinessRecordTable rows={rows} columns={applicationColumns} name="applications" initialSort="updated" emptyMessage="No applications in this view."/>;
}

export function ReviewApplication({ applicationId }: { applicationId: string }) {
  return <InternalWorkspaceGate render={role => <ReviewApplicationRecord applicationId={applicationId} role={role}/>}/>;
}

function ReviewApplicationRecord({ applicationId, role }: { applicationId: string; role: InternalRole }) {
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
    const { data, error } = await supabase.from('funding_applications').update({ status }).eq('id', application.id).select('id').maybeSingle();
    if (error || !data) setNotice('Unable to update application status.');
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
  if (!application) return <WorkspaceFrame><div className="company-state"><h2>Application not found</h2><p>This application may not be available in the review queue.</p><Link className="button button-navy" href="/review/applications">Return to review queue <ArrowRight size={15}/></Link></div></WorkspaceFrame>;

  return <ReviewApplicationContent role={role} application={application} project={project} company={company} notes={notes} noteText={noteText} setNoteText={setNoteText} status={status} setStatus={setStatus} busy={busy} notice={notice} saveStatus={saveStatus} addNote={addNote} applicationId={applicationId}/>;
}

type ReviewApplicationContentProps = { role: InternalRole; application: ReviewApplication; project: Project | null; company: Company | null; notes: ReviewNote[]; noteText: string; setNoteText: (value: string) => void; status: string; setStatus: (value: string) => void; busy: boolean; notice: string; saveStatus: () => void; addNote: (event: FormEvent<HTMLFormElement>, authorId: string) => void; applicationId: string };

function ReviewApplicationContent({ role, application, project, company, notes, noteText, setNoteText, status, setStatus, busy, notice, saveStatus, addNote, applicationId }: ReviewApplicationContentProps) {
  const [reviewerId, setReviewerId] = useState('');
  useEffect(() => { supabase.auth.getUser().then(({ data }) => setReviewerId(data.user?.id ?? '')); }, []);
  return <WorkspaceFrame>
    <InternalWorkspaceNav role={role}/>
    <Link className="company-back" href="/review/applications"><ArrowLeft size={14}/> Back to review queue</Link>
    <div className="company-heading"><div className="company-title-icon"><ClipboardCheck size={20}/></div><div><div className="eyebrow dark"><span className="eyebrow-line"/> APPLICATION REVIEW · {internalRoleLabels[role].toUpperCase()}</div><h1>{application.application_number}</h1><p>{project?.project_name ?? 'Project details unavailable'} · Received {new Date(application.created_at).toLocaleDateString()}</p></div></div>
    <LiveApplicationBusinessSummary applicationId={applicationId} status={application.status} showFunding/>
    {role === 'super_admin' && <AdminAmendmentReview applicationId={applicationId}/>}
    <div className="review-status-editor"><label>Application status<select value={status} onChange={event => setStatus(event.target.value)}>{workflowStatuses.map(value => <option key={value} value={value}>{applicationStatusLabel(value)}</option>)}</select></label><button className="button button-navy" onClick={saveStatus} disabled={busy || status === application.status}>{busy ? 'Saving…' : 'Update status'}</button>{notice && <small>{notice}</small>}</div>
    <ReviewerAssignment applicationId={applicationId}/>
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
