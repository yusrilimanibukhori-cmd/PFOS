'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Clock3 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

type Referral = { id: string; company_name: string; referral_status: string; created_at: string; updated_at: string };
type Application = { id: string; application_number: string; status: string; created_at: string };
type StatusChange = { id: string; application_id: string; status: string; changed_at: string };
const statuses = ['draft', 'submitted', 'preliminary_review', 'document_verification', 'readiness_assessment', 'management_review', 'meeting_scheduled', 'due_diligence', 'funding_consideration', 'approved', 'rejected', 'on_hold'];

export function IntroducerDashboardAnalytics({ referrals, applications }: { referrals: Referral[]; applications: Application[] }) {
  const [changes, setChanges] = useState<StatusChange[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    async function load() {
      if (!applications.length) { setChanges([]); setLoading(false); return; }
      const { data } = await supabase.from('funding_application_status_history').select('id,application_id,status,changed_at').in('application_id', applications.map(application => application.id)).order('changed_at', { ascending: false }).limit(10);
      if (active) { setChanges((data ?? []) as StatusChange[]); setLoading(false); }
    }
    load();
    return () => { active = false; };
  }, [applications]);

  const statusCounts = statuses.map(status => ({ status, count: applications.filter(application => application.status === status).length }));
  const activities = useMemo(() => {
    const applicationMap = new Map(applications.map(application => [application.id, application]));
    const referralEvents = referrals.map(referral => ({ key: `referral-${referral.id}`, title: `${referral.company_name} · ${referral.updated_at === referral.created_at ? 'Referral registered' : referral.referral_status.replaceAll('_', ' ')}`, date: referral.updated_at, href: `/introducer/referrals/${referral.id}` }));
    const applicationEvents = changes.flatMap(change => {
      const application = applicationMap.get(change.application_id);
      return application ? [{ key: change.id, title: `${application.application_number} · ${change.status.replaceAll('_', ' ')}`, date: change.changed_at, href: `/introducer/applications/${application.id}` }] : [];
    });
    return [...referralEvents, ...applicationEvents].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()).slice(0, 6);
  }, [applications, changes, referrals]);

  return <div className="dashboard-insights introducer-insights">
    <section className="dashboard-insight-panel"><div className="dashboard-insight-heading"><div><span className="dash-label">APPLICATIONS BY STATUS</span><h3>Progress across introductions</h3></div><Link href="/introducer/applications">View applications <ArrowRight size={14}/></Link></div>{applications.length ? <div className="dashboard-status-list">{statusCounts.filter(item => item.count).map(item => <div key={item.status}><span>{item.status.replaceAll('_', ' ')}</span><b>{item.count}</b></div>)}</div> : <p className="dashboard-insight-empty">Application status will appear when an introduced applicant submits an application.</p>}</section>
    <section className="dashboard-insight-panel"><div className="dashboard-insight-heading"><div><span className="dash-label">RECENT ACTIVITY</span><h3>Referral and application updates</h3></div><Link href="/introducer/referrals">Referral tracking <ArrowRight size={14}/></Link></div>{loading ? <p className="dashboard-insight-empty">Loading recent activity…</p> : activities.length ? <div className="dashboard-activity-list">{activities.map(activity => <Link className="dashboard-activity-row" href={activity.href} key={activity.key}><span className="dashboard-activity-icon"><Clock3 size={15}/></span><span className="dashboard-activity-copy"><b>{activity.title}</b><time dateTime={activity.date}>{new Date(activity.date).toLocaleString()}</time></span><ArrowRight size={14}/></Link>)}</div> : <p className="dashboard-insight-empty">New referral and application activity will appear here.</p>}</section>
  </div>;
}
