'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ClipboardList } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { applicationStatusLabel } from '@/lib/application-status';

type Application = { id: string; application_number: string; status: string; created_at: string; project_id: string; projects: { project_name: string }[] | null };

export function FundingApplicationsList() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('funding_applications').select('id,application_number,status,created_at,project_id,projects(project_name)').order('created_at', { ascending: false }).then(({ data }) => {
      setApplications((data ?? []) as Application[]); setLoading(false);
    });
  }, []);

  return <main className="company-page"><div className="topline"><div className="wrap top-inner"><span>Independent project finance facilitation · Indonesia</span><Link href="/#member">Member workspace <ArrowRight size={13}/></Link></div></div><div className="wrap company-page-wrap">
    <Link className="company-back" href="/#member"><ArrowLeft size={14}/> Back to dashboard</Link>
    <div className="company-heading"><div className="company-title-icon"><ClipboardList size={20}/></div><div><div className="eyebrow dark"><span className="eyebrow-line"/> APPLICATION WORKSPACE</div><h1>Funding applications</h1><p>Review application references and current statuses for your projects.</p></div></div>
    {loading ? <div className="projects-empty">Loading applications…</div> : applications.length ? <div className="applications-list">{applications.map(application => <Link className="application-row" href={`/applications/${application.id}`} key={application.id}><div><span className="application-number">{application.application_number}</span><b>{application.projects?.[0]?.project_name ?? 'Project application'}</b><small>Submitted {new Date(application.created_at).toLocaleDateString()}</small></div><span className={`application-status status-${application.status}`}>{applicationStatusLabel(application.status)}</span><ArrowRight size={15}/></Link>)}</div> : <div className="projects-empty"><b>No applications yet</b><p>Open a project and submit a funding application to receive its PFOS reference number.</p><Link className="button button-navy" href="/projects">View projects <ArrowRight size={15}/></Link></div>}
  </div></main>;
}
