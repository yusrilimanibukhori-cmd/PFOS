'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ClipboardCheck } from 'lucide-react';
import { loadBusinessApplications } from '@/lib/business-records';
import type { BusinessRow } from '@/components/business-record-table';
import { ApplicationBusinessSummary } from '@/components/application-business-summary';
import { FundingDocuments } from '@/components/funding-documents';
import { ApplicationWorkflow } from '@/components/application-workflow';
import { MeetingPanel } from '@/components/meeting-management';
import { ApplicantAmendment } from '@/components/application-amendment';

export function FundingApplicationDetail({ applicationId }: { applicationId: string }) {
  const [application, setApplication] = useState<BusinessRow | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    loadBusinessApplications(applicationId).then(rows => { if (active) setApplication(rows[0] ?? null); }).catch(() => { if (active) setApplication(null); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [applicationId]);
  if (loading) return <div className="company-state">Loading funding application…</div>;
  if (!application) return <div className="company-state"><h2>Application not found</h2><p>This application may not exist or may not be available in your account.</p><Link className="button button-navy" href="/applications">View applications <ArrowRight size={15}/></Link></div>;
  return <main className="company-page"><div className="topline"><div className="wrap top-inner"><span>Independent project finance facilitation · Indonesia</span><Link href="/#member">Member workspace <ArrowRight size={13}/></Link></div></div><div className="wrap company-page-wrap project-detail-wrap">
    <Link className="company-back" href="/applications"><ArrowLeft size={14}/> Back to applications</Link>
    <div className="company-heading"><div className="company-title-icon"><ClipboardCheck size={20}/></div><div><div className="eyebrow dark"><span className="eyebrow-line"/> FUNDING APPLICATION</div><h1>{application.values.number}</h1><p>{application.values.project ?? 'Project information not available'}</p></div></div>
    <ApplicationBusinessSummary row={application} showFunding/>
    <ApplicantAmendment applicationId={application.key} submitted={application.values.status !== 'draft'}/>
    <ApplicationWorkflow applicationId={application.key} currentStatus={application.values.status ?? ''}/><MeetingPanel applicationId={application.key}/><FundingDocuments applicationId={application.key}/>
    <p className="company-disclaimer">The application reference confirms receipt only. It does not constitute a funding offer, approval or guarantee. Any capital provider makes independent decisions.</p>
  </div></main>;
}
