'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ClipboardList, Plus } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { applicationStatusLabel } from '@/lib/application-status';

type Application = { id: string; application_number: string; status: string; created_at: string };

export function FundingApplicationPanel({ projectId }: { projectId: string }) {
  const [application, setApplication] = useState<Application | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) { setLoading(false); return; }
      setUserId(data.user.id);
      const { data: row } = await supabase.from('funding_applications').select('id,application_number,status,created_at').eq('project_id', projectId).eq('user_id', data.user.id).maybeSingle();
      setApplication(row);
      setLoading(false);
    });
  }, [projectId]);

  async function createApplication() {
    if (!userId) return;
    setBusy(true); setNotice('');
    const { data, error } = await supabase.from('funding_applications').insert({ project_id: projectId, user_id: userId }).select('id,application_number,status,created_at').single();
    if (error) setNotice('Unable to submit the funding application. Please try again.');
    else setApplication(data);
    setBusy(false);
  }

  return <section className="funding-application-panel">
    <div className="funding-panel-icon"><ClipboardList size={19}/></div>
    <div className="funding-panel-content"><span className="dash-label">FUNDING APPLICATION</span><h2>{application ? application.application_number : 'Application workspace'}</h2><p>{application ? 'Your application has been submitted. Review its current status and reference below.' : 'Submit a funding application for this project to begin a structured review.'}</p></div>
    {loading ? <span className="application-loading">Loading…</span> : application ? <div className="funding-panel-actions"><span className={`application-status status-${application.status}`}>{applicationStatusLabel(application.status)}</span><Link className="company-card-link" href={`/applications/${application.id}`}>View application <ArrowRight size={14}/></Link></div> : <button className="button button-navy" onClick={createApplication} disabled={busy || !userId}>{busy ? 'Submitting…' : 'Submit application'} <Plus size={15}/></button>}
    {notice && <small className="notice-text funding-panel-notice">{notice}</small>}
  </section>;
}
