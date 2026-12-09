import { Badge } from '@/components/ui/badge';

export const recordStatusLabel = (value: string) => value.replaceAll('_', ' ').replace(/\b\w/g, letter => letter.toUpperCase());

const statusTones: Record<string, 'active' | 'attention' | 'positive' | 'negative'> = {
  received: 'active',
  submitted: 'active',
  preliminary_review: 'active',
  document_verification: 'active',
  readiness_assessment: 'active',
  management_review: 'active',
  meeting_scheduled: 'active',
  due_diligence: 'active',
  funding_consideration: 'active',
  under_review: 'active',
  scheduled: 'active',
  registered: 'active',
  company_linked: 'active',
  project_introduced: 'active',
  application_submitted: 'active',
  on_hold: 'attention',
  additional_information: 'attention',
  unread: 'attention',
  approved: 'positive',
  rejected: 'negative',
  cancelled: 'negative',
};

const tones = {
  neutral: 'border-slate-200 bg-slate-50 text-slate-700',
  active: 'border-sky-200 bg-sky-50 text-sky-900',
  attention: 'border-amber-200 bg-amber-50 text-amber-900',
  positive: 'border-teal-200 bg-teal-50 text-teal-900',
  negative: 'border-rose-200 bg-rose-50 text-rose-900',
};

export function RecordStatusBadge({ status }: { status: string }) {
  return <Badge variant="outline" className={`w-fit max-w-full gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold leading-tight ${tones[statusTones[status]] ?? tones.neutral}`}>
    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-current" aria-hidden="true"/>
    {recordStatusLabel(status)}
  </Badge>;
}
