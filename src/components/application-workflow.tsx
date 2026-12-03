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
  return <section className="workflow-section">
    <div className="workflow-heading"><div className="workflow-heading-icon"><Workflow size={18}/></div><div><span className="dash-label">APPLICATION PROGRESS</span><h2>Workflow tracking</h2></div><RecordStatusBadge status={currentStatus}/></div>
    <div className="workflow-steps" aria-label={`Current application status: ${currentLabel}`}>
      {statuses.map(([value, label], index) => {
        const isCurrent = value === currentStatus;
        const isClosedOutcome = ['approved', 'rejected', 'on_hold'].includes(currentStatus);
        const isComplete = isClosedOutcome ? index < 9 : index < activeIndex;
        return <div className={`workflow-step${isCurrent ? ' current' : ''}${isComplete ? ' complete' : ''}`} key={value} aria-current={isCurrent ? 'step' : undefined}>
          <span className="workflow-dot">{isComplete ? '✓' : index + 1}</span><span className="workflow-step-label">{label}</span>
        </div>;
      })}
    </div>
    <div className="workflow-history"><div className="workflow-history-title"><Clock3 size={15}/><b>Status history</b></div>
      {loading ? <p className="workflow-empty">Loading status history…</p> : history.length ? <ol>{history.map(entry => <li key={entry.id}><span className="history-marker"/><span className="history-status">{statuses.find(([value]) => value === entry.status)?.[1] ?? entry.status}</span><time dateTime={entry.changed_at}>{new Date(entry.changed_at).toLocaleString()}</time></li>)}</ol> : <p className="workflow-empty">No status history is available yet.</p>}
    </div>
    <p className="workflow-note">Status updates are recorded as they are made by the application review team.</p>
  </section>;
}
