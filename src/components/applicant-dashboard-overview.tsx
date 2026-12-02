'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarDays, Clock3 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

const applicationStatuses = ['draft', 'submitted', 'preliminary_review', 'document_verification', 'readiness_assessment', 'management_review', 'meeting_scheduled', 'due_diligence', 'funding_consideration', 'approved', 'rejected', 'on_hold'];
type Application = { id: string; status: string; application_number: string };
type Activity = { id: string; application_id: string | null; title: string; message: string; created_at: string };
type Meeting = { id: string; application_id: string; scheduled_at: string; meeting_type: string; location_or_link: string | null; funding_applications: { application_number: string }[] | null };

export function ApplicantDashboardOverview({ userId }: { userId: string }) {
  const [applications, setApplications] = useState<Application[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      const [{ data: applicationRows = [] }, { data: activityRows = [] }] = await Promise.all([
        supabase.from('funding_applications').select('id,status,application_number').eq('user_id', userId).order('updated_at', { ascending: false }),
        supabase.from('user_notifications').select('id,application_id,title,message,created_at').eq('user_id', userId).order('created_at', { ascending: false }).limit(5),
      ]);
      const apps = applicationRows as Application[];
      let upcoming: Meeting[] = [];
      if (apps.length) {
        const { data = [] } = await supabase.from('application_meetings').select('id,application_id,scheduled_at,meeting_type,location_or_link,funding_applications(application_number)').in('application_id', apps.map(app => app.id)).eq('status', 'scheduled').gte('scheduled_at', new Date().toISOString()).order('scheduled_at', { ascending: true }).limit(5);
        upcoming = data as Meeting[];
      }
      if (!active) return;
      setApplications(apps);
      setActivities(activityRows as Activity[]);
      setMeetings(upcoming);
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, [userId]);

  const statusCounts = applicationStatuses.map(status => ({ status, count: applications.filter(app => app.status === status).length }));
  return <div className="dashboard-insights applicant-insights">
    <section className="dashboard-insight-panel">
      <div className="dashboard-insight-heading"><div><span className="dash-label">APPLICATIONS BY STATUS</span><h3>Application progress</h3></div><Link href="/applications">View applications <ArrowRight size={14}/></Link></div>
      {loading ? <p className="dashboard-insight-empty">Loading application progress…</p> : applications.length ? <div className="dashboard-status-list">{statusCounts.filter(item => item.count).map(item => <div key={item.status}><span>{item.status.replaceAll('_', ' ')}</span><b>{item.count}</b></div>)}</div> : <p className="dashboard-insight-empty">Your application statuses will appear here after you apply.</p>}
    </section>
    <section className="dashboard-insight-panel">
      <div className="dashboard-insight-heading"><div><span className="dash-label">UPCOMING</span><h3>Meetings</h3></div><CalendarDays size={17}/></div>
      {loading ? <p className="dashboard-insight-empty">Loading scheduled meetings…</p> : meetings.length ? <div className="dashboard-activity-list">{meetings.map(meeting => <Link className="dashboard-activity-row" href={`/applications/${meeting.application_id}`} key={meeting.id}><span className="dashboard-activity-icon"><CalendarDays size={15}/></span><span className="dashboard-activity-copy"><b>{meeting.funding_applications?.[0]?.application_number ?? 'Application meeting'}</b><small>{new Date(meeting.scheduled_at).toLocaleString()} · {meeting.meeting_type.replace('_', ' ')}</small></span><ArrowRight size={14}/></Link>)}</div> : <p className="dashboard-insight-empty">No upcoming meetings are scheduled.</p>}
    </section>
    <section className="dashboard-insight-panel dashboard-activities-panel">
      <div className="dashboard-insight-heading"><div><span className="dash-label">RECENT ACTIVITY</span><h3>Latest updates</h3></div><Link href="/notifications">All activity <ArrowRight size={14}/></Link></div>
      {loading ? <p className="dashboard-insight-empty">Loading recent activity…</p> : activities.length ? <div className="dashboard-activity-list">{activities.map(activity => <Link className="dashboard-activity-row" href={activity.application_id ? `/applications/${activity.application_id}` : '/notifications'} key={activity.id}><span className="dashboard-activity-icon"><Clock3 size={15}/></span><span className="dashboard-activity-copy"><b>{activity.title}</b><small>{activity.message}</small><time dateTime={activity.created_at}>{new Date(activity.created_at).toLocaleString()}</time></span><ArrowRight size={14}/></Link>)}</div> : <p className="dashboard-insight-empty">Application and meeting updates will appear here.</p>}
    </section>
  </div>;
}
