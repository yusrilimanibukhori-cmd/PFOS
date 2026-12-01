'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, CalendarDays, ClipboardCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { applicationStatusLabel } from '@/lib/application-status';
import { FundingDocuments } from '@/components/funding-documents';
import { ApplicationWorkflow } from '@/components/application-workflow';
import { MeetingPanel } from '@/components/meeting-management';

type Application = { id: string; application_number: string; status: string; created_at: string; project_id: string; projects: { project_name: string; country: string; industry: string; funding_requirement: string }[] | null };

export function FundingApplicationDetail({ applicationId }: { applicationId: string }) {
  const [application, setApplication] = useState<Application | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('funding_applications').select('id,application_number,status,created_at,project_id,projects(project_name,country,industry,funding_requirement)').eq('id', applicationId).maybeSingle().then(({ data }) => {
      setApplication(data as Application | null); setLoading(false);
    });
  }, [applicationId]);

  if (loading) return <div className="company-state">Loading funding application…</div>;
  if (!application) return <div className="company-state"><h2>Application not found</h2><p>This application may not exist or may not be available in your account.</p><Link className="button button-navy" href="/applications">View applications <ArrowRight size={15}/></Link></div>;

  return <main className="company-page"><div className="topline"><div className="wrap top-inner"><span>Independent project finance facilitation · Indonesia</span><Link href="/#member">Member workspace <ArrowRight size={13}/></Link></div></div><div className="wrap company-page-wrap project-detail-wrap">
    <Link className="company-back" href="/applications"><ArrowLeft size={14}/> Back to applications</Link>
    <div className="company-heading"><div className="company-title-icon"><ClipboardCheck size={20}/></div><div><div className="eyebrow dark"><span className="eyebrow-line"/> FUNDING APPLICATION</div><h1>{application.application_number}</h1><p>{application.projects?.[0]?.project_name ?? 'Project application'}</p></div></div>
    <div className="project-detail-card"><div className="project-detail-top"><span className={`application-status status-${application.status}`}>{applicationStatusLabel(application.status)}</span><span><CalendarDays size={14}/> Submitted {new Date(application.created_at).toLocaleDateString()}</span></div><div className="project-detail-grid"><div><small>PROJECT</small><b>{application.projects?.[0]?.project_name ?? '—'}</b></div><div><small>COUNTRY</small><b>{application.projects?.[0]?.country ?? '—'}</b></div><div><small>INDUSTRY</small><b>{application.projects?.[0]?.industry ?? '—'}</b></div><div><small>FUNDING REQUIREMENT</small><b>{application.projects?.[0]?.funding_requirement ?? '—'}</b></div></div></div>
    <ApplicationWorkflow applicationId={application.id} currentStatus={application.status}/><MeetingPanel applicationId={application.id}/><FundingDocuments applicationId={application.id}/>
    <p className="company-disclaimer">The application reference confirms receipt only. It does not constitute a funding offer, approval or guarantee. Any capital provider makes independent decisions.</p>
  </div></main>;
}
