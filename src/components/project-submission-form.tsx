'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, FilePlus2, ShieldCheck } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

export function ProjectSubmissionForm() {
  const [userId, setUserId] = useState<string | null>(null);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) { setLoading(false); return; }
      setUserId(data.user.id);
      const { data: company } = await supabase.from('company_profiles').select('id').eq('user_id', data.user.id).maybeSingle();
      if (company) setCompanyId(company.id);
      setLoading(false);
    });
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!userId || !companyId) return;
    setBusy(true); setNotice('');
    const form = new FormData(event.currentTarget);
    const { data, error } = await supabase.from('projects').insert({
      user_id: userId, company_profile_id: companyId,
      project_name: form.get('project_name'), project_type: form.get('project_type'),
      country: form.get('country'), industry: form.get('industry'),
      funding_requirement: form.get('funding_requirement'), project_description: form.get('project_description'), project_status: form.get('project_status'),
    }).select('id').single();
    if (error) { setNotice(error.message); setBusy(false); return; }
    window.location.href = `/projects/${data.id}`;
  }

  if (loading) return <div className="company-state">Loading project workspace…</div>;
  if (!userId) return <div className="company-state"><h2>Sign in to continue</h2><p>Project submissions are available to registered PFOS members.</p><Link className="button button-navy" href="/#member">Go to member access <ArrowRight size={15}/></Link></div>;
  if (!companyId) return <div className="company-state"><h2>Company profile required</h2><p>Create a company profile before submitting a project.</p><Link className="button button-navy" href="/company-profile">Create company profile <ArrowRight size={15}/></Link></div>;

  return <main className="company-page"><div className="topline"><div className="wrap top-inner"><span>Independent project finance facilitation · Indonesia</span><Link href="/#member">Member workspace <ArrowRight size={13}/></Link></div></div><div className="wrap company-page-wrap">
    <Link className="company-back" href="/projects"><ArrowLeft size={14}/> Back to projects</Link>
    <div className="company-heading"><div className="company-title-icon"><FilePlus2 size={20}/></div><div><div className="eyebrow dark"><span className="eyebrow-line"/> PROJECT SUBMISSION</div><h1>Project overview</h1><p>Provide an initial overview of the project. Do not include confidential or commercially sensitive information.</p></div></div>
    <form className="company-form" onSubmit={submit}><div className="company-form-grid">
      <label className="company-field">Project Name<input name="project_name" required placeholder="Project or opportunity name"/></label>
      <label className="company-field">Project Type<input name="project_type" required placeholder="e.g. Greenfield, expansion, acquisition"/></label>
      <label className="company-field">Country<input name="country" required placeholder="Project location country"/></label>
      <label className="company-field">Industry<input name="industry" required placeholder="e.g. Energy, infrastructure"/></label>
      <label className="company-field">Funding Requirement<input name="funding_requirement" required placeholder="Amount and currency (indicative)"/></label>
      <label className="company-field">Project Status<select name="project_status" defaultValue="draft"><option value="draft">Draft</option><option value="submitted">Submitted</option><option value="under_review">Under review</option><option value="additional_information">Additional information</option><option value="closed">Closed</option></select></label>
      <label className="company-field wide">Project Description<textarea name="project_description" required rows={5} placeholder="Outline the project scope, current stage and intended use of funds"/></label>
    </div><div className="company-form-foot"><span><ShieldCheck size={15}/> Submitting does not constitute a financing application or guarantee.</span><button className="button button-navy" disabled={busy}>{busy ? 'Submitting…' : 'Submit project'} <ArrowRight size={15}/></button></div>{notice && <small className="notice-text">{notice}</small>}</form>
  </div></main>;
}
