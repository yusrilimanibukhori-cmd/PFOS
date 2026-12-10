'use client';

import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/components/language-provider';

type AmendmentState = {
  state: string;
  reason?: string;
  requested_changes?: string;
  project_name?: string;
  project_type?: string;
  country?: string;
  industry?: string;
  funding_requirement?: string;
  funding_purpose?: string | null;
  use_of_funds?: string | null;
  expected_tenor_months?: number | null;
  project_description?: string;
  contact_person?: string;
  position?: string;
  email?: string;
  phone_number?: string;
};

type AmendmentValues = {
  project_name: string;
  project_type: string;
  country: string;
  industry: string;
  funding_requirement: string;
  funding_purpose: string;
  funding_purpose_other: string;
  use_of_funds: string;
  expected_tenor_months: string;
  custom_tenor: string;
  project_description: string;
  contact_person: string;
  position: string;
  email: string;
  phone_number: string;
};

const fundingPurposes = ['Mine Expansion', 'Infrastructure Development', 'Working Capital', 'Equipment Procurement', 'Exploration Activities', 'Processing Plant Development'];
const tenorOptions = ['12', '24', '36', '48', '60', '72', '84'];
const emptyValues: AmendmentValues = {
  project_name: '', project_type: '', country: '', industry: '', funding_requirement: '', funding_purpose: '',
  funding_purpose_other: '', use_of_funds: '', expected_tenor_months: '', custom_tenor: '', project_description: '',
  contact_person: '', position: '', email: '', phone_number: '',
};

async function loadAmendment(applicationId: string): Promise<AmendmentState> {
  const { data, error } = await supabase.rpc('get_application_amendment_state', { p_application_id: applicationId });
  if (error) throw error;
  return data as AmendmentState;
}

export function ApplicantAmendment({ applicationId, submitted }: { applicationId: string; submitted: boolean }) {
  const { t } = useLanguage();
  const [amendment, setAmendment] = useState<AmendmentState | null>(null);
  const [reason, setReason] = useState('');
  const [requestedChanges, setRequestedChanges] = useState('');
  const [values, setValues] = useState<AmendmentValues>(emptyValues);
  const [busy, setBusy] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);

  async function refresh() {
    try {
      const next = await loadAmendment(applicationId);
      setAmendment(next);
      const purpose = next.funding_purpose ?? '';
      const tenor = next.expected_tenor_months?.toString() ?? '';
      setValues({
        project_name: next.project_name ?? '', project_type: next.project_type ?? '', country: next.country ?? '', industry: next.industry ?? '',
        funding_requirement: next.funding_requirement ?? '', funding_purpose: fundingPurposes.includes(purpose) ? purpose : purpose ? 'Other' : '',
        funding_purpose_other: fundingPurposes.includes(purpose) ? '' : purpose,
        use_of_funds: next.use_of_funds ?? '', expected_tenor_months: tenorOptions.includes(tenor) ? tenor : tenor ? 'Other' : '',
        custom_tenor: tenorOptions.includes(tenor) ? '' : tenor, project_description: next.project_description ?? '',
        contact_person: next.contact_person ?? '', position: next.position ?? '', email: next.email ?? '', phone_number: next.phone_number ?? '',
      });
    } catch { toast.error('Unable to load amendment status.'); }
  }
  useEffect(() => { refresh(); }, [applicationId]);

  async function request(event: FormEvent) {
    event.preventDefault(); setBusy(true);
    const { error } = await supabase.rpc('request_application_amendment', { p_application_id: applicationId, p_reason: reason, p_requested_changes: requestedChanges });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success('Amendment request sent for review.'); setRequestOpen(false); setReason(''); setRequestedChanges(''); await refresh();
  }

  async function save(event: FormEvent) {
    event.preventDefault(); setBusy(true);
    const purpose = values.funding_purpose === 'Other' ? values.funding_purpose_other : values.funding_purpose;
    const tenor = values.expected_tenor_months === 'Other' ? values.custom_tenor : values.expected_tenor_months;
    const { error } = await supabase.rpc('save_application_amendment', {
      p_application_id: applicationId,
      p_project_name: values.project_name,
      p_project_type: values.project_type,
      p_country: values.country,
      p_industry: values.industry,
      p_funding_requirement: values.funding_requirement,
      p_funding_purpose: purpose,
      p_use_of_funds: values.use_of_funds,
      p_expected_tenor_months: tenor ? Number(tenor) : null,
      p_project_description: values.project_description,
      p_contact_person: values.contact_person,
      p_position: values.position,
      p_email: values.email,
      p_phone_number: values.phone_number,
    });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success('Application updated and locked again.'); await refresh();
  }

  if (!submitted || !amendment) return null;
  const change = (name: keyof AmendmentValues) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setValues(current => ({ ...current, [name]: event.target.value }));
  return <section className="review-card mb-5">
    <span className="dash-label">APPLICATION AMENDMENT</span>
    {amendment.state === 'approved' ? <>
      <h2 className="mt-2">{t('amendmentApproved')}</h2>
      <form className="company-form mt-4" onSubmit={save}>
        <div className="company-form-grid">
          <label className="company-field">Project Name<input required maxLength={200} value={values.project_name} onChange={change('project_name')} placeholder="Project or opportunity name"/></label>
          <label className="company-field">Project Type<input required value={values.project_type} onChange={change('project_type')} placeholder="e.g. Greenfield, expansion, acquisition"/></label>
          <label className="company-field">Industry<input required value={values.industry} onChange={change('industry')} placeholder="e.g. Energy, infrastructure"/></label>
          <label className="company-field">Country<input required value={values.country} onChange={change('country')} placeholder="Project location country"/></label>
          <label className="company-field">Funding Amount<input required value={values.funding_requirement} onChange={change('funding_requirement')} placeholder="Amount and currency (indicative)"/></label>
          <label className="company-field">Funding Purpose<select required value={values.funding_purpose} onChange={change('funding_purpose')}><option value="" disabled>Select a funding purpose</option>{fundingPurposes.map(purpose => <option key={purpose} value={purpose}>{purpose}</option>)}<option value="Other">Other</option></select></label>
          {values.funding_purpose === 'Other' && <label className="company-field">Other Funding Purpose<input required maxLength={200} value={values.funding_purpose_other} onChange={change('funding_purpose_other')} placeholder="Enter funding purpose"/></label>}
          <label className="company-field">Expected Tenor<select required value={values.expected_tenor_months} onChange={change('expected_tenor_months')}><option value="" disabled>Select a tenor</option>{tenorOptions.map(months => <option key={months} value={months}>{months} Months</option>)}<option value="Other">Other</option></select></label>
          {values.expected_tenor_months === 'Other' && <label className="company-field">Custom Tenor (months)<input required type="number" min={1} step={1} value={values.custom_tenor} onChange={change('custom_tenor')} placeholder="Enter number of months"/></label>}
          <label className="company-field wide">Use of Funds<textarea rows={5} maxLength={4000} value={values.use_of_funds} onChange={change('use_of_funds')} placeholder="Example: Heavy equipment acquisition, hauling road improvement, crushing facility upgrade, working capital, operational support."/></label>
          <label className="company-field wide">Project Description<textarea required rows={6} value={values.project_description} onChange={change('project_description')} placeholder="Provide a summary of the project, current development stage, project objectives, funding requirement, and expected outcomes."/></label>
        </div>
        <div className="company-form-grid mt-6 border-t border-[var(--line)] pt-5">
          <label className="company-field">Contact Person<input required value={values.contact_person} onChange={change('contact_person')} placeholder="Full name"/></label>
          <label className="company-field">Position<input required value={values.position} onChange={change('position')} placeholder="Role or title"/></label>
          <label className="company-field">Contact Email<input required type="email" value={values.email} onChange={change('email')} placeholder="name@company.com"/></label>
          <label className="company-field">Phone Number<input required type="tel" value={values.phone_number} onChange={change('phone_number')} placeholder="Include country code"/></label>
        </div>
        <div className="company-form-foot"><span>Only project and contact details can be amended. Company name and application status remain locked.</span><button className="button button-navy" disabled={busy}>{busy ? 'Saving…' : 'Save changes and resubmit'}</button></div>
      </form>
    </> : amendment.state === 'pending' ? <><h2 className="mt-2">Amendment request under review</h2><p className="mt-2 text-sm"><b>Reason:</b> {amendment.reason}</p><p className="mt-1 text-sm"><b>Requested changes:</b> {amendment.requested_changes}</p></>
      : amendment.state === 'rejected' ? <><h2 className="mt-2">Amendment request rejected</h2><p className="mt-2 text-sm">You may request an amendment again if needed.</p><button className="button button-navy mt-4" onClick={() => setRequestOpen(true)}>Request Amendment</button></>
        : amendment.state === 'completed' ? <><h2 className="mt-2">Application amended and locked</h2><p className="mt-2 text-sm">Your changes have been resubmitted.</p><button className="button button-navy mt-4" onClick={() => setRequestOpen(true)}>Request Amendment</button></>
        : <><h2 className="mt-2">Application is locked</h2><p className="mt-2 text-sm">Request permission to amend your submitted application.</p><button className="button button-navy mt-4" onClick={() => setRequestOpen(true)}>Request Amendment</button></>}
    {requestOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-labelledby="amendment-dialog-title"><form onSubmit={request} className="meeting-form max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl p-4 shadow-2xl sm:p-5"><h2 id="amendment-dialog-title" className="mb-4 font-display text-lg font-semibold text-[var(--navy)]">Request Amendment</h2><div className="meeting-form-grid"><label className="meeting-wide">Amendment Reason<textarea required rows={5} value={reason} onChange={event => setReason(event.target.value)} placeholder="Explain why an amendment is needed"/></label><label className="meeting-wide">Requested Changes<textarea required rows={6} value={requestedChanges} onChange={event => setRequestedChanges(event.target.value)} placeholder="Describe the specific changes requested"/></label></div><div className="meeting-form-actions"><button className="button button-navy" disabled={busy}>{busy ? 'Sending…' : 'Submit request'}</button><button className="meeting-cancel-edit" type="button" onClick={() => setRequestOpen(false)}>Cancel</button></div></form></div>}
  </section>;
}

export function AdminAmendmentReview({ applicationId }: { applicationId: string }) {
  const [amendment, setAmendment] = useState<AmendmentState | null>(null);
  const [busy, setBusy] = useState(false);
  async function refresh() { try { setAmendment(await loadAmendment(applicationId)); } catch { setAmendment(null); } }
  useEffect(() => { refresh(); }, [applicationId]);
  async function decide(decision: 'approved' | 'rejected') {
    setBusy(true);
    const { error } = await supabase.rpc('decide_application_amendment', { p_application_id: applicationId, p_decision: decision });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success(decision === 'approved' ? 'Amendment approved.' : 'Amendment rejected.'); await refresh();
  }
  if (!amendment) return null;
  return <section className="review-card mb-5"><span className="dash-label">AMENDMENT REQUESTS</span>{amendment.state === 'none' ? <p className="mt-2 text-sm">No amendment requests.</p> : <><h2 className="mt-2">{amendment.state === 'pending' ? 'Amendment request' : `Amendment ${amendment.state}`}</h2><p className="mt-3 text-sm"><b>Reason:</b> {amendment.reason}</p><p className="mt-2 whitespace-pre-wrap text-sm"><b>Requested changes:</b> {amendment.requested_changes}</p>{amendment.state === 'pending' && <div className="mt-4 flex gap-3"><button className="button button-navy" disabled={busy} onClick={() => decide('approved')}>Approve Amendment</button><button className="button button-secondary" disabled={busy} onClick={() => decide('rejected')}>Reject Amendment</button></div>}</>}</section>;
}
