'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, CalendarDays, ClipboardList, Inbox, Users } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

type StatusChange = { id: string; application_id: string; status: string; changed_at: string; application_number: string };

export function InternalDashboardOverview() {
  const [totals, setTotals] = useState({ applications: 0, pending: 0, meetings: 0, leads: 0 });
  const [changes, setChanges] = useState<StatusChange[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      const now = new Date().toISOString();
      const [allApplications, pendingApplications, scheduledMeetings, openLeads, historyResult] = await Promise.all([
        supabase.from('funding_applications').select('id', { count: 'exact', head: true }),
        supabase.from('funding_applications').select('id', { count: 'exact', head: true }).not('status', 'in', '(approved,rejected)'),
        supabase.from('application_meetings').select('id', { count: 'exact', head: true }).eq('status', 'scheduled').gte('scheduled_at', now),
        supabase.from('contact_leads').select('id', { count: 'exact', head: true }),
        supabase.from('funding_application_status_history').select('id,application_id,status,changed_at').order('changed_at', { ascending: false }).limit(5),
      ]);
      const history = (historyResult.data ?? []) as Omit<StatusChange, 'application_number'>[];
      let recent: StatusChange[] = [];
      if (history.length) {
        const { data: applications } = await supabase.from('funding_applications').select('id,application_number').in('id', history.map(item => item.application_id));
        const numbers = new Map((applications ?? []).map(application => [application.id, application.application_number]));
        recent = history.map(item => ({ ...item, application_number: numbers.get(item.application_id) ?? 'Application' }));
      }
      if (!active) return;
      setTotals({ applications: allApplications.count ?? 0, pending: pendingApplications.count ?? 0, meetings: scheduledMeetings.count ?? 0, leads: openLeads.count ?? 0 });
      setChanges(recent);
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, []);

  const metrics = [
    { label: 'TOTAL APPLICATIONS', value: totals.applications, icon: ClipboardList },
    { label: 'PENDING REVIEWS', value: totals.pending, icon: Inbox },
    { label: 'MEETINGS SCHEDULED', value: totals.meetings, icon: CalendarDays },
    { label: 'OPEN LEADS', value: totals.leads, icon: Users },
  ];
  return <div className="dashboard-insights internal-insights">
    <div className="dashboard-metric-grid">{metrics.map(metric => { const Icon = metric.icon; return <article className="dashboard-metric-card" key={metric.label}><span className="dashboard-activity-icon"><Icon size={16}/></span><span className="dashboard-metric-label">{metric.label}</span><b>{loading ? '—' : metric.value}</b></article>; })}</div>
    <section className="dashboard-insight-panel"><div className="dashboard-insight-heading"><div><span className="dash-label">RECENT STATUS CHANGES</span><h3>Application workflow activity</h3></div><Link href="/review/applications">Review queue <ArrowRight size={14}/></Link></div>{loading ? <p className="dashboard-insight-empty">Loading status changes…</p> : changes.length ? <div className="dashboard-activity-list">{changes.map(change => <Link className="dashboard-activity-row" href={`/review/applications/${change.application_id}`} key={change.id}><span className="dashboard-activity-icon"><ClipboardList size={15}/></span><span className="dashboard-activity-copy"><b>{change.application_number} · {change.status.replaceAll('_', ' ')}</b><time dateTime={change.changed_at}>{new Date(change.changed_at).toLocaleString()}</time></span><ArrowRight size={14}/></Link>)}</div> : <p className="dashboard-insight-empty">Application status updates will appear here.</p>}</section>
  </div>;
}
