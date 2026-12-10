'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CompanyProfileFields, emptyCompanyProfile } from '@/components/company-profile-fields';
import { ApplicationFundingFields } from '@/components/application-funding-fields';
import { emptyApplicationFunding } from '@/lib/application-funding';
import { ProjectOverviewFields, emptyProjectOverview } from '@/components/project-overview-fields';
import { intakeConversionSchema, type IntakeContext, type IntakeConversionValues, type IntakeSource } from '@/lib/intake-conversion';

export function IntakeConversionDialog({ source, onConverted }: { source: IntakeSource; onConverted?: () => void }) {
  const [open, setOpen] = useState(false);
  const [context, setContext] = useState<IntakeContext | null>(null);
  const [loading, setLoading] = useState(false);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');
  const { register, handleSubmit, reset, watch, setValue, formState: { isSubmitting, errors } } = useForm<IntakeConversionValues>({ resolver: zodResolver(intakeConversionSchema), defaultValues: { project: emptyProjectOverview, funding: emptyApplicationFunding } });
  const companyValues = watch('company');

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true); setError(''); setContext(null);
    async function load() {
      const { data, error: loadError } = await supabase.rpc('get_intake_conversion_context', { p_source_type: source.type, p_source_id: source.record.id });
      if (!active) return;
      if (loadError) { setError(loadError.message); setLoading(false); return; }
      const next = data as IntakeContext;
      setContext(next);
      const project = source.type === 'project' ? {
        ...emptyProjectOverview, project_name: source.record.project_name, industry: source.record.sector,
        funding_requirement: source.record.funding_amount, project_description: `${source.record.project_summary}\n\nIntake location: ${source.record.location}`,
      } : { ...emptyProjectOverview, project_description: source.record.message };
      reset({
        project,
        funding: emptyApplicationFunding,
        company: next.company ? undefined : {
          ...emptyCompanyProfile,
          ...(source.type === 'contact' ? { company_name: source.record.organization ?? '', contact_person: source.record.name, email: source.record.email, phone_number: source.record.phone ?? '', company_description: source.record.message } : { contact_person: next.owner_name ?? '', email: next.owner_email ?? '', industry: source.record.sector }),
        },
      });
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [open, revision, source.type, source.record.id, reset]);

  async function convert(values: IntakeConversionValues) {
    setError('');
    const { data, error: conversionError } = await supabase.rpc('convert_pfos_intake', {
      p_source_type: source.type, p_source_id: source.record.id,
      p_company: values.company ?? {}, p_project: { ...values.project, ...values.funding },
    });
    if (conversionError) { setError(conversionError.message); return; }
    setContext(data as IntakeContext);
    onConverted?.();
  }

  const validationMessage = [
    errors.company?.company_name?.message, errors.company?.country?.message, errors.company?.industry?.message,
    errors.company?.website?.message, errors.company?.company_description?.message, errors.company?.legal_entity_type?.message,
    errors.company?.contact_person?.message, errors.company?.position?.message, errors.company?.email?.message, errors.company?.phone_number?.message,
    errors.project?.project_name?.message, errors.project?.project_type?.message, errors.project?.country?.message,
    errors.project?.industry?.message, errors.project?.funding_requirement?.message, errors.project?.project_description?.message,
    errors.funding?.funding_purpose?.message, errors.funding?.expected_tenor_months?.message, errors.funding?.use_of_funds?.message,
  ].find(Boolean);
  return <Dialog open={open} onOpenChange={value => { if (!isSubmitting) setOpen(value); }}>
    <DialogTrigger asChild><Button variant="outline" className="mt-4 h-9 rounded-xl border-[var(--line)] bg-white text-xs text-[var(--navy)] hover:bg-[var(--paper)]">Review / convert <ArrowRight size={14}/></Button></DialogTrigger>
    <DialogContent className="max-h-[90vh] w-[calc(100%_-_2rem)] max-w-3xl overflow-y-auto rounded-2xl border-[var(--line)] bg-[var(--paper)] text-[var(--ink)]">
      <DialogHeader><DialogTitle className="text-xl text-[var(--navy)]">Convert {source.type === 'contact' ? 'contact enquiry' : 'project intake'}</DialogTitle><DialogDescription className="text-[var(--muted)]">Review the existing company and project fields before creating an applicant-owned funding application.</DialogDescription></DialogHeader>
      {loading ? <p className="py-6 text-sm text-[var(--muted)]">Checking ownership and previous conversion…</p> : context?.application_id ? <div className="rounded-xl border border-[var(--line)] bg-white p-5"><p className="text-sm font-semibold text-[var(--navy)]">Converted to {context.application_number}</p><p className="mt-2 text-xs text-[var(--muted)]">This intake already has a linked funding application. No duplicate was created.</p>{context.can_open ? <Link className="company-card-link mt-4 inline-flex" href={`/review/applications/${context.application_id}`}>Open application <ArrowRight size={14}/></Link> : <p className="mt-3 text-xs text-[var(--muted)]">Your account no longer has access to this application.</p>}</div> : context && !context.owner_id ? <div className="rounded-xl border border-[var(--line)] bg-white p-5"><p className="text-sm text-[var(--navy)]">Applicant registration required</p><p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">Ask the contact to register as a Funding Applicant and confirm their email using {source.type === 'contact' ? source.record.email : 'their original account'}. Conversion cannot assign ownership to an unrelated account.</p><Button variant="outline" onClick={() => setRevision(value => value + 1)} className="mt-4 rounded-xl border-[var(--line)] bg-white text-[var(--navy)] hover:bg-[var(--paper)]"><RefreshCw size={14}/> Check registration again</Button></div> : context ? <form onSubmit={handleSubmit(convert)} className="company-form">
        <div className="mb-5 rounded-xl border border-[var(--line)] bg-white p-4 text-sm"><b className="text-[var(--navy)]">Applicant owner</b><p className="mt-1 text-[var(--muted)]">{context.owner_name || context.owner_email} {context.owner_name && context.owner_email ? `· ${context.owner_email}` : ''}</p></div>
        <h3 className="mb-3 text-base font-semibold text-[var(--navy)]">Company profile</h3>
        {context.company ? <p className="mb-6 rounded-xl bg-white p-4 text-sm text-[var(--muted)]">Use existing company: <b className="text-[var(--navy)]">{context.company.company_name}</b>. Its details and referral attribution will not be overwritten.</p> : <div className="company-form-grid mb-6"><CompanyProfileFields values={companyValues ?? emptyCompanyProfile} onChange={(name, value) => setValue(`company.${name}`, value, { shouldValidate: true })}/></div>}
        <h3 className="mb-3 text-base font-semibold text-[var(--navy)]">Project</h3>
        <div className="company-form-grid"><ProjectOverviewFields register={name => register(`project.${name}`)} watch={name => watch(`project.${name}`) ?? ''} setValue={(name, value) => setValue(`project.${name}`, value, { shouldValidate: true, shouldDirty: true })} showStatus={false}/></div>
        <div className="mt-6"><ApplicationFundingFields register={name => register(`funding.${name}`)}/></div>
        {validationMessage && <p role="alert" className="mt-3 text-sm text-red-800">{String(validationMessage)}</p>}
        <div className="company-form-foot"><span>Creates a submitted project and funding application in the existing review workflow.</span><button className="button button-navy" disabled={isSubmitting}>{isSubmitting ? 'Converting…' : 'Create funding application'} <ArrowRight size={14}/></button></div>
      </form> : null}
      {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}{!context && <button className="ml-3 underline" onClick={() => setRevision(value => value + 1)}>Retry</button>}</div>}
    </DialogContent>
  </Dialog>;
}
