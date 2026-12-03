'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ClipboardList } from 'lucide-react';
import { applicationColumns, loadBusinessApplications } from '@/lib/business-records';
import { BusinessRecordTable, type BusinessRow } from '@/components/business-record-table';

export function FundingApplicationsList() {
  const [applications, setApplications] = useState<BusinessRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let active = true;
    loadBusinessApplications().then(rows => { if (active) setApplications(rows.map(row => ({ ...row, href: `/applications/${row.key}` }))); }).catch(() => { if (active) setFailed(true); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  return <main className="company-page"><div className="topline"><div className="wrap top-inner"><span>Independent project finance facilitation · Indonesia</span><Link href="/#member">Member workspace <ArrowRight size={13}/></Link></div></div><div className="wrap company-page-wrap">
    <Link className="company-back" href="/#member"><ArrowLeft size={14}/> Back to dashboard</Link>
    <div className="company-heading"><div className="company-title-icon"><ClipboardList size={20}/></div><div><div className="eyebrow dark"><span className="eyebrow-line"/> APPLICATION WORKSPACE</div><h1>Funding applications</h1><p>Review company, project, funding, and workflow details for your applications.</p></div></div>
    {loading ? <div className="projects-empty">Loading applications…</div> : failed ? <div className="projects-empty">Unable to load applications. Please refresh and try again.</div> : <BusinessRecordTable rows={applications} columns={applicationColumns} name="applications" initialSort="updated" emptyMessage="No applications yet. Open a project to submit a funding application."/>}
    {!loading && !applications.length && <Link className="company-card-link mt-4" href="/projects">View projects <ArrowRight size={15}/></Link>}
  </div></main>;
}
