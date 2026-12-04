'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, Clock3, UserRound, Users } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';

type AssignmentHistoryRow = {
  reviewer_id: string;
  reviewer_name: string;
  reviewer_email: string;
  assigned_by: string;
  assigned_by_name: string;
  assigned_by_email: string;
  assigned_at: string;
};
type ReviewerOption = { user_id: string; full_name: string | null; email: string };

export function ReviewerAssignment({ applicationId }: { applicationId: string }) {
  const [history, setHistory] = useState<AssignmentHistoryRow[]>([]);
  const [reviewers, setReviewers] = useState<ReviewerOption[]>([]);
  const [selectedReviewer, setSelectedReviewer] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  async function loadAssignment() {
    const { data } = await supabase.rpc('get_application_assignment_history', { p_application_id: applicationId });
    const rows = (data ?? []) as AssignmentHistoryRow[];
    setHistory(rows);
    setSelectedReviewer(rows[0]?.reviewer_id ?? '');
  }

  useEffect(() => {
    let active = true;
    async function load() {
      const [{ data: assignmentRows }, reviewerResult] = await Promise.all([
        supabase.rpc('get_application_assignment_history', { p_application_id: applicationId }),
        supabase.rpc('list_assignable_reviewers'),
      ]);
      if (!active) return;
      const rows = (assignmentRows ?? []) as AssignmentHistoryRow[];
      setHistory(rows);
      setSelectedReviewer(rows[0]?.reviewer_id ?? '');
      setReviewers((reviewerResult.data ?? []) as ReviewerOption[]);
      setLoading(false);
    }
    load();
    return () => { active = false; };
  }, [applicationId]);

  async function assignReviewer() {
    if (!selectedReviewer || selectedReviewer === history[0]?.reviewer_id) return;
    setSaving(true);
    setNotice('');
    const { error } = await supabase.rpc('assign_application_reviewer', {
      p_application_id: applicationId,
      p_reviewer_id: selectedReviewer,
    });
    if (error) setNotice('Unable to assign this manager. Please try again.');
    else {
      setNotice('Manager assignment updated.');
      await loadAssignment();
    }
    setSaving(false);
  }

  const current = history[0];

  return <section className="review-card reviewer-assignment">
    <div className="review-notes-heading"><div><span className="dash-label">APPLICATION OWNERSHIP</span><h2>Manager assignment</h2></div><span><Users size={14}/> Internal</span></div>
    {loading ? <p className="review-muted">Loading assignment…</p> : <>
      <div className="assignment-current">
        <div className="assignment-current-icon"><UserRound size={17}/></div>
        <div><span className="assignment-caption">ASSIGNED MANAGER</span><b>{current?.reviewer_name ?? 'Unassigned'}</b>{current?.reviewer_email && <small>{current.reviewer_email}</small>}</div>
        {current && <time><Clock3 size={12}/>{new Date(current.assigned_at).toLocaleString()}</time>}
      </div>
      <div className="assignment-controls">
        <label htmlFor="reviewer-select">Assign to manager</label>
        <div><select id="reviewer-select" value={selectedReviewer} onChange={event => setSelectedReviewer(event.target.value)}>
          <option value="">Select a manager</option>
          {reviewers.map(reviewer => <option key={reviewer.user_id} value={reviewer.user_id}>{reviewer.full_name || reviewer.email}</option>)}
        </select>
        <button className="button button-navy" type="button" onClick={assignReviewer} disabled={saving || !selectedReviewer || selectedReviewer === current?.reviewer_id}>{saving ? 'Saving…' : 'Save assignment'} <ArrowRight size={14}/></button></div>
      </div>
      {notice && <p className="assignment-notice" role="status">{notice}</p>}
      <div className="assignment-history"><span className="dash-label">ASSIGNMENT HISTORY</span>
        {history.length ? <ol>{history.map((item, index) => <li key={`${item.reviewer_id}-${item.assigned_at}-${index}`}><div><b>{item.reviewer_name}</b><small>Assigned by {item.assigned_by_name}</small></div><time>{new Date(item.assigned_at).toLocaleString()}</time></li>)}</ol> : <p className="review-muted">No assignment history yet.</p>}
      </div>
    </>}
  </section>;
}
