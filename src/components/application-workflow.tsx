'use client';

import { useEffect, useState } from 'react';
import { Clock3, Workflow } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { RecordStatusBadge } from '@/components/record-status-badge';

const statuses = [
  ['draft', 'Draft'],
  ['submitted', 'Submitted'],
  ['preliminary_review', 'Preliminary Review'],
  ['document_verification', 'Document Verification'],
  ['readiness_assessment', 'Readiness Assessment'],
  ['management_review', 'Management Review'],
  ['meeting_scheduled', 'Meeting Scheduled'],
  ['due_diligence', 'Due Diligence'],
  ['funding_consideration', 'Funding Consideration'],
  ['approved', 'Approved'],
  ['rejected', 'Rejected'],
  ['on_hold', 'On Hold'],
] as const;

type HistoryEntry = { id: string; status: string; changed_at: string };

export function ApplicationWorkflow({ applicationId, currentStatus }: { applicationId: string; currentStatus: string }) {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    supabase.from('funding_application_status_history').select('id,status,changed_at').eq('application_id', applicationId).order('changed_at', { ascending: true }).then(({ data }) => {
      setHistory(data ?? []); setLoading(false);
    });
  }, [applicationId]);

  const activeIndex = statuses.findIndex(([value]) => value === currentStatus);
  const currentLabel = statuses.find(([value]) => value === currentStatus)?.[1] ?? currentStatus;
  return <section className="mt-5 rounded-[24px] border border-[var(--line)] bg-white p-4 min-[681px]:p-6">
    <div className="mb-5 flex flex-wrap items-center gap-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-800"><Workflow size={18} aria-hidden="true"/></span>
      <div className="min-w-0 flex-1"><span className="dash-label">APPLICATION PROGRESS</span><h2 className="mt-1 font-[var(--font-display)] text-xl font-semibold leading-tight text-[var(--navy)]">Workflow tracking</h2></div>
      <RecordStatusBadge status={currentStatus}/>
    </div>
    <ol role="list" className="grid grid-cols-2 gap-2 min-[681px]:grid-cols-4 min-[681px]:gap-3" aria-label={`Current application status: ${currentLabel}`}>
      {statuses.map(([value, label], index) => {
        const isCurrent = value === currentStatus;
        const isClosedOutcome = ['approved', 'rejected', 'on_hold'].includes(currentStatus);
        const isComplete = isClosedOutcome ? index < 9 : index < activeIndex;
        return <li key={value} aria-current={isCurrent ? 'step' : undefined} className={`flex min-h-16 min-w-0 items-center gap-2 rounded-xl border p-2 min-[681px]:p-3 ${isCurrent ? 'border-[var(--gold)] bg-[var(--navy)] text-white' : isComplete ? 'border-teal-100 bg-teal-50/60 text-teal-900' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>
          <span aria-hidden="true" className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[10px] font-semibold tabular-nums ${isCurrent ? 'bg-[var(--gold-light)] text-[var(--navy)]' : isComplete ? 'bg-teal-100 text-teal-900' : 'border border-slate-200 bg-white text-slate-600'}`}>{isComplete ? '✓' : index + 1}</span>
          <span className="min-w-0 break-words text-[11px] font-semibold leading-snug">
            {isCurrent && <span className="mb-0.5 block text-[9px] uppercase tracking-wider text-[var(--gold-light)]">Current</span>}
            {isComplete && <span className="sr-only">Completed: </span>}{label}
          </span>
        </li>;
      })}
    </ol>
    <div className="mt-5 rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-[var(--navy)]"><Clock3 className="text-teal-800" size={15} aria-hidden="true"/> Status history</div>
      {loading ? <p className="mt-3 text-xs text-slate-600">Loading status history…</p> : history.length ? <ol role="list" className="mt-2 divide-y divide-[var(--line)]">{history.map(entry => <li key={entry.id} className="grid grid-cols-[8px_minmax(0,1fr)] items-center gap-x-2 gap-y-1 py-2.5 min-[681px]:grid-cols-[8px_minmax(0,1fr)_auto]">
        <span className="h-1.5 w-1.5 rounded-full bg-teal-700" aria-hidden="true"/><span className="text-xs font-semibold text-[var(--navy)]">{statuses.find(([value]) => value === entry.status)?.[1] ?? entry.status}</span><time className="col-start-2 text-[11px] text-slate-600 tabular-nums min-[681px]:col-start-auto min-[681px]:text-right" dateTime={entry.changed_at}>{new Date(entry.changed_at).toLocaleString()}</time>
      </li>)}</ol> : <p className="mt-3 text-xs text-slate-600">No status history is available yet.</p>}
    </div>
    <p className="mt-3 text-xs leading-relaxed text-slate-600">Status updates are recorded as they are made by the application review team.</p>
  </section>;
}
