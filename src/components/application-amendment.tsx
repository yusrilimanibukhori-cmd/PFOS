'use client';

import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

type AmendmentState = { state: string; reason?: string; requested_changes?: string; funding_requirement?: string; funding_purpose?: string | null; use_of_funds?: string | null; expected_tenor_months?: number | null; project_description?: string };

async function loadAmendment(applicationId: string): Promise<AmendmentState> {
  const { data, error } = await supabase.rpc('get_application_amendment_state', { p_application_id: applicationId });
  if (error) throw error;
  return data as AmendmentState;
}

export function ApplicantAmendment({ applicationId, submitted }: { applicationId: string; submitted: boolean }) {
  const [amendment, setAmendment] = useState<AmendmentState | null>(null);
  const [reason, setReason] = useState('');
  const [requestedChanges, setRequestedChanges] = useState('');
  const [values, setValues] = useState({ funding_requirement: '', funding_purpose: '', use_of_funds: '', expected_tenor_months: '', project_description: '' });
  const [busy, setBusy] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);

  async function refresh() {
    try {
      const next = await loadAmendment(applicationId);
      setAmendment(next);
      setValues({ funding_requirement: next.funding_requirement ?? '', funding_purpose: next.funding_purpose ?? '', use_of_funds: next.use_of_funds ?? '', expected_tenor_months: next.expected_tenor_months?.toString() ?? '', project_description: next.project_description ?? '' });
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
    const { error } = await supabase.rpc('save_application_amendment', { p_application_id: applicationId, p_funding_requirement: values.funding_requirement, p_funding_purpose: values.funding_purpose, p_use_of_funds: values.use_of_funds, p_expected_tenor_months: values.expected_tenor_months ? Number(values.expected_tenor_months) : null, p_project_description: values.project_description });
    setBusy(false);
    if (error) { toast.error(error.message); return; }
    toast.success('Application updated and locked again.'); await refresh();
  }

  if (!submitted || !amendment) return null;
  const change = (name: keyof typeof values) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValues(current => ({ ...current, [name]: event.target.value }));
  return <section className="review-card mb-5">
    <span className="dash-label">APPLICATION AMENDMENT</span>
    {amendment.state === 'approved' ? <>
      <h2 className="mt-2">Amendment approved · one-time edit</h2>
      <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={save}>
        <label>Funding Amount<input required value={values.funding_requirement} onChange={change('funding_requirement')}/></label>
        <label>Funding Purpose<input maxLength={200} value={values.funding_purpose} onChange={change('funding_purpose')}/></label>
        <label className="sm:col-span-2">Use of Funds<textarea rows={3} maxLength={4000} value={values.use_of_funds} onChange={change('use_of_funds')}/></label>
        <label>Expected Tenor (months)<input type="number" min={1} value={values.expected_tenor_months} onChange={change('expected_tenor_months')}/></label>
        <label className="sm:col-span-2">Project Description<textarea required rows={5} value={values.project_description} onChange={change('project_description')}/></label>
        <button className="button button-navy sm:col-span-2" disabled={busy}>{busy ? 'Saving…' : 'Save changes and resubmit'}</button>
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
