'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ClipboardList, Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { supabase } from '@/integrations/supabase/client';
import { RecordStatusBadge } from '@/components/record-status-badge';
import { ApplicationFundingFields } from '@/components/application-funding-fields';
import { applicationFundingSchema, emptyApplicationFunding, type ApplicationFundingValues } from '@/lib/application-funding';

type Application = { id: string; application_number: string; status: string; created_at: string };

export function FundingApplicationPanel({ projectId }: { projectId: string }) {
  const [application, setApplication] = useState<Application | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const { register, handleSubmit, formState: { isSubmitting, errors } } = useForm<ApplicationFundingValues>({ resolver: zodResolver(applicationFundingSchema), defaultValues: emptyApplicationFunding });

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) { setLoading(false); return; }
      setUserId(data.user.id);
      const { data: row } = await supabase.from('funding_applications').select('id,application_number,status,created_at').eq('project_id', projectId).eq('user_id', data.user.id).maybeSingle();
      setApplication(row);
      setLoading(false);
    });
  }, [projectId]);

  async function createApplication(values: ApplicationFundingValues) {
    if (!userId) return;
    setNotice('');
    const { data, error } = await supabase.from('funding_applications').insert({
      project_id: projectId, user_id: userId,
      funding_purpose: values.funding_purpose || null,
      expected_tenor_months: values.expected_tenor_months ? Number(values.expected_tenor_months) : null,
      use_of_funds: values.use_of_funds || null,
    }).select('id,application_number,status,created_at').single();
    if (error) setNotice('Unable to submit the funding application. Please try again.');
    else setApplication(data);
  }

  const message = Object.values(errors)[0]?.message ?? notice;
  return <section className="funding-application-panel">
    <div className="funding-panel-icon"><ClipboardList size={19}/></div>
    <div className="funding-panel-content"><span className="dash-label">FUNDING APPLICATION</span><h2>{application ? application.application_number : 'Application workspace'}</h2><p>{application ? 'Your application has been submitted. Review its current status and reference below.' : 'Submit a funding application for this project to begin a structured review.'}</p></div>
    {loading ? <span className="application-loading">Loading…</span> : application ? <div className="funding-panel-actions"><RecordStatusBadge status={application.status}/><Link className="company-card-link" href={`/applications/${application.id}`}>View application <ArrowRight size={14}/></Link></div> : <form className="company-form col-span-full min-w-0" onSubmit={handleSubmit(createApplication)}>
      <ApplicationFundingFields register={register}/>
      <div className="mt-4 flex justify-end"><button className="button button-navy" disabled={isSubmitting || !userId}>{isSubmitting ? 'Submitting…' : 'Submit application'} <Plus size={15}/></button></div>
      {message && <small role="alert" className="notice-text funding-panel-notice">{message}</small>}
    </form>}
  </section>;
}