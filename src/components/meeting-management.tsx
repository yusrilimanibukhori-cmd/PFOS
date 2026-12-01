'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, CalendarDays, Clock3, MapPin, Plus, Video } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { applicationStatusLabel } from '@/lib/application-status';

type Meeting = { id: string; application_id: string; scheduled_at: string; duration_minutes: number; meeting_type: 'virtual' | 'in_person'; location_or_link: string | null; agenda: string; status: 'scheduled' | 'cancelled' };
type MeetingForm = { scheduled_at: string; duration_minutes: string; meeting_type: 'virtual' | 'in_person'; location_or_link: string; agenda: string };
type StaffRole = 'reviewer' | 'finance_manager' | 'administrator';
const emptyForm: MeetingForm = { scheduled_at: '', duration_minutes: '60', meeting_type: 'virtual', location_or_link: '', agenda: '' };

function localDateTime(value: string) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

export function MeetingPanel({ applicationId, canManage = false }: { applicationId: string; canManage?: boolean }) {
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [form, setForm] = useState<MeetingForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  async function loadMeetings() {
    const { data } = await supabase.from('application_meetings').select('id,application_id,scheduled_at,duration_minutes,meeting_type,location_or_link,agenda,status').eq('application_id', applicationId).order('scheduled_at', { ascending: true });
    setMeetings((data ?? []) as Meeting[]);
  }
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      setUserId(data.user?.id ?? null);
      await loadMeetings(); setLoading(false);
    });
  }, [applicationId]);

  function editMeeting(meeting: Meeting) {
    setEditingId(meeting.id); setShowForm(true); setNotice('');
    setForm({ scheduled_at: localDateTime(meeting.scheduled_at), duration_minutes: String(meeting.duration_minutes), meeting_type: meeting.meeting_type, location_or_link: meeting.location_or_link ?? '', agenda: meeting.agenda });
  }

  function resetForm() { setForm(emptyForm); setEditingId(null); setShowForm(false); }

  async function saveMeeting(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!userId) return;
    setBusy(true); setNotice('');
    const details = { scheduled_at: new Date(form.scheduled_at).toISOString(), duration_minutes: Number(form.duration_minutes), meeting_type: form.meeting_type, location_or_link: form.location_or_link.trim() || null, agenda: form.agenda.trim() };
    const result = editingId
      ? await supabase.from('application_meetings').update({ ...details, updated_at: new Date().toISOString() }).eq('id', editingId)
      : await supabase.from('application_meetings').insert({ ...details, application_id: applicationId, created_by: userId });
    if (result.error) setNotice('Unable to save the meeting. Please check the details and try again.');
    else { await loadMeetings(); resetForm(); setNotice(editingId ? 'Meeting updated.' : 'Meeting scheduled.'); }
    setBusy(false);
  }

  async function cancelMeeting(meeting: Meeting) {
    if (!window.confirm('Cancel this scheduled meeting?')) return;
    setBusy(true); setNotice('');
    const { error } = await supabase.from('application_meetings').update({ status: 'cancelled', updated_at: new Date().toISOString() }).eq('id', meeting.id);
    if (error) setNotice('Unable to cancel the meeting.'); else { await loadMeetings(); setNotice('Meeting cancelled.'); }
    setBusy(false);
  }

  return <section className="meeting-section"><div className="meeting-section-heading"><div className="company-title-icon"><CalendarDays size={19}/></div><div><span className="dash-label">MEETING MANAGEMENT</span><h2>Meetings</h2></div>{canManage && <button className="button button-navy meeting-add" onClick={() => { setEditingId(null); setForm(emptyForm); setShowForm(!showForm); }}><Plus size={14}/>{showForm ? 'Close' : 'Schedule meeting'}</button>}</div>
    {notice && <p className="meeting-notice">{notice}</p>}
    {showForm && canManage && <form className="meeting-form" onSubmit={saveMeeting}><div className="meeting-form-grid"><label>Date and time<input required type="datetime-local" value={form.scheduled_at} onChange={event => setForm({ ...form, scheduled_at: event.target.value })}/></label><label>Duration<select value={form.duration_minutes} onChange={event => setForm({ ...form, duration_minutes: event.target.value })}><option value="30">30 minutes</option><option value="45">45 minutes</option><option value="60">60 minutes</option><option value="90">90 minutes</option><option value="120">2 hours</option></select></label><label>Meeting type<select value={form.meeting_type} onChange={event => setForm({ ...form, meeting_type: event.target.value as MeetingForm['meeting_type'] })}><option value="virtual">Virtual</option><option value="in_person">In person</option></select></label><label>Location or meeting link<input value={form.location_or_link} onChange={event => setForm({ ...form, location_or_link: event.target.value })} placeholder="Meeting URL or venue"/></label><label className="meeting-wide">Agenda<textarea required rows={3} value={form.agenda} onChange={event => setForm({ ...form, agenda: event.target.value })} placeholder="Topics for discussion"/></label></div><div className="meeting-form-actions"><button className="button button-navy" disabled={busy}>{busy ? 'Saving…' : editingId ? 'Save changes' : 'Schedule meeting'} <ArrowRight size={14}/></button><button className="meeting-cancel-edit" type="button" onClick={resetForm}>Cancel</button></div></form>}
    {loading ? <p className="meeting-empty">Loading meetings…</p> : meetings.length ? <div className="meeting-list">{meetings.map(meeting => <article className={`meeting-item${meeting.status === 'cancelled' ? ' cancelled' : ''}`} key={meeting.id}><div className="meeting-date-icon"><CalendarDays size={17}/></div><div className="meeting-item-main"><b>{new Date(meeting.scheduled_at).toLocaleString()}</b><span>{meeting.meeting_type === 'virtual' ? <Video size={13}/> : <MapPin size={13}/>} {meeting.meeting_type === 'virtual' ? 'Virtual meeting' : 'In-person meeting'} · {meeting.duration_minutes} minutes</span>{meeting.location_or_link && <small>{meeting.location_or_link}</small>}<p>{meeting.agenda}</p></div><div className="meeting-item-actions"><span className={`meeting-status ${meeting.status}`}>{meeting.status}</span>{canManage && meeting.status === 'scheduled' && <><button onClick={() => editMeeting(meeting)}>Edit</button><button onClick={() => cancelMeeting(meeting)} disabled={busy}>Cancel</button></>}</div></article>)}</div> : <p className="meeting-empty">No meetings have been scheduled for this application.</p>}
  </section>;
}

export function ReviewMeetingsPage() {
  const [role, setRole] = useState<StaffRole | null>(null);
  const [rows, setRows] = useState<Array<Meeting & { application_number: string; project_name: string }>>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) { setLoading(false); return; }
      const { data: access } = await supabase.from('internal_user_roles').select('role').eq('user_id', data.user.id).maybeSingle();
      if (!access || !['reviewer','finance_manager','administrator'].includes(access.role)) { setLoading(false); return; }
      setRole(access.role as StaffRole);
      const { data: meetings } = await supabase.from('application_meetings').select('id,application_id,scheduled_at,duration_minutes,meeting_type,location_or_link,agenda,status').order('scheduled_at', { ascending: true });
      const ids = (meetings ?? []).map(meeting => meeting.application_id);
      if (!ids.length) { setRows([]); setLoading(false); return; }
      const { data: apps } = await supabase.from('funding_applications').select('id,application_number,project_id').in('id', ids);
      const projectIds = (apps ?? []).map(app => app.project_id);
      const { data: projects } = projectIds.length ? await supabase.from('projects').select('id,project_name').in('id', projectIds) : { data: [] };
      const mapped = (meetings ?? []).map(meeting => {
        const app = apps?.find(item => item.id === meeting.application_id);
        const project = projects?.find(item => item.id === app?.project_id);
        return { ...meeting, application_number: app?.application_number ?? 'Application', project_name: project?.project_name ?? 'Project' };
      });
      setRows(mapped as Array<Meeting & { application_number: string; project_name: string }>); setLoading(false);
    });
  }, []);
  if (loading) return <div className="company-state">Loading meetings…</div>;
  if (!role) return <main className="company-page"><div className="wrap company-page-wrap"><div className="review-access-denied"><h1>Restricted workspace</h1><p>Meeting management is available only to assigned reviewers, finance managers, and administrators.</p><Link className="button button-navy" href="/">Return to PFOS <ArrowRight size={15}/></Link></div></div></main>;
  return <main className="company-page"><div className="topline"><div className="wrap top-inner"><span>PFOS · INTERNAL REVIEW</span><Link href="/review">Review queue <ArrowRight size={13}/></Link></div></div><div className="wrap company-page-wrap review-page-wrap"><div className="review-nav"><Link href="/review">Review queue</Link><Link href="/review/pending">Pending reviews</Link><Link className="selected" href="/review/meetings">Meetings</Link><Link href="/review/audit-logs">Audit logs</Link></div><div className="company-heading"><div className="company-title-icon"><CalendarDays size={20}/></div><div><div className="eyebrow dark"><span className="eyebrow-line"/> INTERNAL REVIEW WORKSPACE</div><h1>Meeting management</h1><p>Review scheduled meetings and open an application to schedule, edit, or cancel a meeting.</p></div></div>{rows.length ? <div className="applications-list">{rows.map(row => <Link href={`/review/applications/${row.application_id}`} className="application-row review-queue-row" key={row.id}><div><span className="application-number">{row.application_number} · {row.status}</span><b>{row.project_name}</b><small>{new Date(row.scheduled_at).toLocaleString()} · {row.meeting_type === 'virtual' ? 'Virtual' : 'In person'} · {row.duration_minutes} min</small></div><span className={`meeting-status ${row.status}`}>{row.status}</span><ArrowRight size={15}/></Link>)}</div> : <div className="projects-empty"><b>No meetings scheduled</b><p>Meetings scheduled from application review pages will appear here.</p></div>}</div></main>;
}
