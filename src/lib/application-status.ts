const labels: Record<string, string> = {
  draft: 'Draft',
  submitted: 'Submitted',
  preliminary_review: 'Preliminary Review',
  document_verification: 'Document Verification',
  readiness_assessment: 'Readiness Assessment',
  management_review: 'Management Review',
  meeting_scheduled: 'Meeting Scheduled',
  due_diligence: 'Due Diligence',
  funding_consideration: 'Funding Consideration',
  approved: 'Approved',
  rejected: 'Rejected',
  on_hold: 'On Hold',
};

export function applicationStatusLabel(status: string) {
  return labels[status] ?? status;
}
